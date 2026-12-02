-- Cursos propuestos por las aulas de la Red.
-- El gestor de un aula crea y arma un curso a nombre de su aula y lo envía al Centro.
-- Solo la coordinación del Centro lo publica (o lo devuelve con un comentario).
-- Una vez publicado, el aula ya no lo edita: los cambios los hace el Centro.

alter table aprende.cursos
  add column aula_id uuid references red.aulas (id) on delete set null,
  add column ofrecido_por text,
  add column revision text not null default 'borrador'
    check (revision in ('borrador', 'enviado', 'rechazado', 'aprobado')),
  add column nota_revision text check (char_length(nota_revision) <= 1000),
  add column enviado_at timestamptz;

comment on column aprende.cursos.aula_id is 'Aula que ofrece el curso (null = el Centro)';
comment on column aprende.cursos.ofrecido_por is 'Nombre del aula, copiado al guardar para mostrarlo en las páginas públicas';
comment on column aprende.cursos.revision is 'borrador → enviado (al Centro) → aprobado (publicado) o rechazado (con nota)';

-- Los cursos que ya están publicados quedan como aprobados.
update aprende.cursos set revision = 'aprobado' where publicado;

create index cursos_aula_idx on aprende.cursos (aula_id);
create index cursos_enviados_idx on aprende.cursos (enviado_at) where revision = 'enviado';

-- ¿Puede la persona ver / editar este curso? (security definer: evita recursión en RLS)
create or replace function aprende.gestiona_curso(p_curso uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select red.es_coordinador() or exists (
    select 1 from aprende.cursos c
    where c.id = p_curso and c.aula_id is not null and red.gestiona_aula(c.aula_id)
  );
$$;
create or replace function aprende.edita_curso(p_curso uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select red.es_coordinador() or exists (
    select 1 from aprende.cursos c
    where c.id = p_curso and c.aula_id is not null and not c.publicado and red.gestiona_aula(c.aula_id)
  );
$$;
revoke execute on function aprende.gestiona_curso(uuid), aprende.edita_curso(uuid) from public, anon;
grant execute on function aprende.gestiona_curso(uuid), aprende.edita_curso(uuid) to authenticated;

-- Reglas que la RLS no puede expresar: el aula no publica, no cambia de aula ni escribe la nota del Centro.
create or replace function aprende.control_curso() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.ofrecido_por := (select a.nombre from red.aulas a where a.id = new.aula_id);

  -- Coordinación, o SQL ejecutado desde el panel de Supabase (sin usuario): sin restricciones.
  if (select auth.uid()) is null or red.es_coordinador() then
    if new.publicado and (tg_op = 'INSERT' or not old.publicado) then
      new.revision := 'aprobado';
    elsif not new.publicado and tg_op = 'UPDATE' and old.publicado and new.revision = 'aprobado' then
      new.revision := 'borrador';
    end if;
    return new;
  end if;

  -- Gestor de aula
  if tg_op = 'INSERT' then
    if new.aula_id is null or not red.gestiona_aula(new.aula_id) then
      raise exception 'Solo puedes crear cursos de tu aula' using errcode = '42501';
    end if;
    new.publicado := false;
    new.revision := 'borrador';
    new.nota_revision := null;
    new.enviado_at := null;
    return new;
  end if;

  if old.publicado then
    raise exception 'El curso ya está publicado: pide los cambios al Centro' using errcode = '42501';
  end if;
  new.aula_id := old.aula_id;
  new.ofrecido_por := old.ofrecido_por;
  new.publicado := false;
  new.nota_revision := old.nota_revision;
  if new.revision not in ('borrador', 'enviado') then
    new.revision := old.revision;
  end if;
  if new.revision = 'enviado' and old.revision <> 'enviado' then
    new.enviado_at := now();
  else
    new.enviado_at := old.enviado_at;
  end if;
  return new;
end;
$$;
revoke execute on function aprende.control_curso() from public, anon, authenticated;
create trigger cursos_control before insert or update on aprende.cursos
  for each row execute function aprende.control_curso();

-- Políticas para el gestor del aula (se suman a las de la coordinación).
create policy "Gestor ve los cursos de su aula" on aprende.cursos for select to authenticated
  using (aula_id is not null and red.gestiona_aula(aula_id));
create policy "Gestor crea cursos de su aula" on aprende.cursos for insert to authenticated
  with check (aula_id is not null and red.gestiona_aula(aula_id) and not publicado);
create policy "Gestor edita cursos sin publicar de su aula" on aprende.cursos for update to authenticated
  using (aula_id is not null and red.gestiona_aula(aula_id) and not publicado)
  with check (aula_id is not null and red.gestiona_aula(aula_id));
create policy "Gestor borra cursos sin publicar de su aula" on aprende.cursos for delete to authenticated
  using (aula_id is not null and red.gestiona_aula(aula_id) and not publicado);

create policy "Gestor ve las lecciones de sus cursos" on aprende.lecciones for select to authenticated
  using (aprende.gestiona_curso(curso_id));
create policy "Gestor arma las lecciones de sus cursos" on aprende.lecciones for all to authenticated
  using (aprende.edita_curso(curso_id)) with check (aprende.edita_curso(curso_id));
create policy "Gestor arma la evaluación de sus cursos" on aprende.preguntas for all to authenticated
  using (aprende.edita_curso(curso_id)) with check (aprende.edita_curso(curso_id));

-- Temario visible también para el aula dueña del borrador.
create or replace function aprende.temario(p_curso uuid)
returns table (orden integer, titulo text, tipo text, minutos integer)
language sql stable security definer set search_path = '' as $$
  select l.orden, l.titulo, l.tipo, l.minutos
  from aprende.lecciones l join aprende.cursos c on c.id = l.curso_id
  where l.curso_id = p_curso and (c.publicado or aprende.gestiona_curso(p_curso))
  order by l.orden, l.created_at;
$$;

-- Seguimiento: el aula ve el avance de su curso (el correo solo lo ve el Centro).
create or replace function aprende.seguimiento_curso(p_curso uuid)
returns table (user_id uuid, nombre text, email text, inscrito_at timestamptz, lecciones_hechas integer, lecciones_total integer, mejor_puntaje integer, intentos integer, aprobado boolean, codigo text)
language sql stable security definer set search_path = '' as $$
  select i.user_id, pf.nombre,
    case when red.es_coordinador() then u.email::text end,
    i.created_at,
    (select count(*)::int from aprende.progreso pr join aprende.lecciones l on l.id = pr.leccion_id where l.curso_id = p_curso and pr.user_id = i.user_id),
    (select count(*)::int from aprende.lecciones l where l.curso_id = p_curso),
    (select max(t.puntaje) from aprende.intentos t where t.curso_id = p_curso and t.user_id = i.user_id),
    (select count(*)::int from aprende.intentos t where t.curso_id = p_curso and t.user_id = i.user_id),
    exists (select 1 from aprende.credenciales cr where cr.curso_id = p_curso and cr.user_id = i.user_id),
    (select cr.codigo from aprende.credenciales cr where cr.curso_id = p_curso and cr.user_id = i.user_id)
  from aprende.inscripciones i
  join auth.users u on u.id = i.user_id
  left join public.perfiles pf on pf.id = i.user_id
  where i.curso_id = p_curso and aprende.gestiona_curso(p_curso)
  order by i.created_at;
$$;
