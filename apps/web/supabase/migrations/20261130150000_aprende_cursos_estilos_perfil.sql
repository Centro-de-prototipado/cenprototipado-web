-- Semana 4: cursos tipo Classroom del Centro, evaluaciones, diseño editable de
-- certificados/insignias y perfil público del estudiante.
-- Proyecto Supabase «Red STEAM». Se puede pegar completo en el SQL Editor.

-- 1) Estilo de la insignia y del certificado (color, ícono, texto, firmante).
alter table aprende.charlas add column estilo jsonb not null default '{}'::jsonb
  check (jsonb_typeof(estilo) = 'object');

-- 2) Cursos.
create table aprende.cursos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  titulo text not null check (char_length(trim(titulo)) between 3 and 160),
  resumen text not null check (char_length(trim(resumen)) between 10 and 300),
  descripcion text check (char_length(descripcion) <= 5000),
  horas numeric(4,1) not null check (horas > 0 and horas <= 200),
  nivel text not null default 'basico' check (nivel in ('basico', 'intermedio', 'avanzado')),
  nota_minima integer not null default 70 check (nota_minima between 0 and 100),
  publicado boolean not null default false,
  estilo jsonb not null default '{}'::jsonb check (jsonb_typeof(estilo) = 'object'),
  creado_por uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger cursos_updated_at before update on aprende.cursos
  for each row execute function red.tocar_updated_at();

create table aprende.lecciones (
  id uuid primary key default gen_random_uuid(),
  curso_id uuid not null references aprende.cursos (id) on delete cascade,
  orden integer not null default 0,
  titulo text not null check (char_length(trim(titulo)) between 2 and 160),
  tipo text not null default 'texto' check (tipo in ('video', 'texto', 'enlace')),
  contenido text check (char_length(contenido) <= 20000),
  url text check (url is null or url ~ '^https?://'),
  minutos integer check (minutos between 1 and 600),
  created_at timestamptz not null default now()
);
create index lecciones_curso_idx on aprende.lecciones (curso_id, orden);

create table aprende.preguntas (
  id uuid primary key default gen_random_uuid(),
  curso_id uuid not null references aprende.cursos (id) on delete cascade,
  orden integer not null default 0,
  enunciado text not null check (char_length(trim(enunciado)) between 3 and 500),
  opciones jsonb not null check (jsonb_typeof(opciones) = 'array' and jsonb_array_length(opciones) between 2 and 6),
  correcta integer not null check (correcta >= 0),
  constraint preguntas_correcta_valida check (correcta < jsonb_array_length(opciones))
);
create index preguntas_curso_idx on aprende.preguntas (curso_id, orden);

create table aprende.inscripciones (
  user_id uuid not null references auth.users (id) on delete cascade,
  curso_id uuid not null references aprende.cursos (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, curso_id)
);

create table aprende.progreso (
  user_id uuid not null references auth.users (id) on delete cascade,
  leccion_id uuid not null references aprende.lecciones (id) on delete cascade,
  completada_at timestamptz not null default now(),
  primary key (user_id, leccion_id)
);

create table aprende.intentos (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  curso_id uuid not null references aprende.cursos (id) on delete cascade,
  puntaje integer not null,
  aprobado boolean not null,
  created_at timestamptz not null default now()
);
create index intentos_user_curso_idx on aprende.intentos (user_id, curso_id);

-- Las credenciales ahora también pueden venir de un curso.
alter table aprende.credenciales add column curso_id uuid references aprende.cursos (id) on delete cascade;
alter table aprende.credenciales drop constraint credenciales_origen;
alter table aprende.credenciales add constraint credenciales_origen check (
  (tipo = 'charla' and charla_id is not null and curso_id is null)
  or (tipo = 'curso' and curso_id is not null and charla_id is null)
);
alter table aprende.credenciales add constraint credenciales_user_curso_unico unique (user_id, curso_id);

-- 3) Permisos (RLS).
alter table aprende.cursos enable row level security;
alter table aprende.lecciones enable row level security;
alter table aprende.preguntas enable row level security;
alter table aprende.inscripciones enable row level security;
alter table aprende.progreso enable row level security;
alter table aprende.intentos enable row level security;

create policy "Lectura pública de cursos publicados" on aprende.cursos for select to anon, authenticated using (publicado or red.es_coordinador());
create policy "Coordinación crea cursos" on aprende.cursos for insert to authenticated with check (red.es_coordinador());
create policy "Coordinación edita cursos" on aprende.cursos for update to authenticated using (red.es_coordinador()) with check (red.es_coordinador());
create policy "Coordinación borra cursos" on aprende.cursos for delete to authenticated using (red.es_coordinador());

-- Lecciones: las ve quien está inscrito (curso publicado) y la coordinación.
create policy "Inscritos y coordinación ven las lecciones" on aprende.lecciones for select to authenticated using (
  red.es_coordinador() or exists (
    select 1 from aprende.inscripciones i join aprende.cursos c on c.id = i.curso_id
    where i.curso_id = lecciones.curso_id and i.user_id = (select auth.uid()) and c.publicado
  )
);
create policy "Coordinación gestiona lecciones" on aprende.lecciones for all to authenticated using (red.es_coordinador()) with check (red.es_coordinador());

-- Preguntas: solo la coordinación las lee directo (la respuesta correcta no sale).
create policy "Coordinación gestiona preguntas" on aprende.preguntas for all to authenticated using (red.es_coordinador()) with check (red.es_coordinador());

create policy "Cada quien ve sus inscripciones" on aprende.inscripciones for select to authenticated using (user_id = (select auth.uid()) or red.es_coordinador());
create policy "Cada quien se inscribe en cursos publicados" on aprende.inscripciones for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select 1 from aprende.cursos c where c.id = curso_id and c.publicado)
);
create policy "Cada quien cancela su inscripción" on aprende.inscripciones for delete to authenticated using (user_id = (select auth.uid()));

create policy "Cada quien ve su progreso" on aprende.progreso for select to authenticated using (user_id = (select auth.uid()) or red.es_coordinador());
create policy "Cada quien marca lecciones de sus cursos" on aprende.progreso for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (
    select 1 from aprende.lecciones l join aprende.inscripciones i on i.curso_id = l.curso_id
    where l.id = leccion_id and i.user_id = (select auth.uid())
  )
);
create policy "Cada quien desmarca sus lecciones" on aprende.progreso for delete to authenticated using (user_id = (select auth.uid()));

create policy "Cada quien ve sus intentos" on aprende.intentos for select to authenticated using (user_id = (select auth.uid()) or red.es_coordinador());

grant select on aprende.cursos to anon;
grant select, insert, update, delete on aprende.cursos, aprende.lecciones, aprende.preguntas to authenticated;
grant select, insert, delete on aprende.inscripciones, aprende.progreso to authenticated;
grant select on aprende.intentos to authenticated;
grant all on aprende.cursos, aprende.lecciones, aprende.preguntas, aprende.inscripciones, aprende.progreso, aprende.intentos to service_role;

-- 4) Funciones.

-- Temario público de un curso publicado (sin el contenido de las lecciones).
create or replace function aprende.temario(p_curso uuid)
returns table (orden integer, titulo text, tipo text, minutos integer)
language sql stable security definer set search_path = '' as $$
  select l.orden, l.titulo, l.tipo, l.minutos
  from aprende.lecciones l join aprende.cursos c on c.id = l.curso_id
  where l.curso_id = p_curso and (c.publicado or red.es_coordinador())
  order by l.orden, l.created_at;
$$;
grant execute on function aprende.temario(uuid) to anon, authenticated;

-- Preguntas de la evaluación SIN la respuesta correcta (solo inscritos).
create or replace function aprende.evaluacion(p_curso uuid)
returns table (id uuid, orden integer, enunciado text, opciones jsonb)
language sql stable security definer set search_path = '' as $$
  select p.id, p.orden, p.enunciado, p.opciones
  from aprende.preguntas p
  where p.curso_id = p_curso and exists (
    select 1 from aprende.inscripciones i where i.curso_id = p_curso and i.user_id = (select auth.uid())
  )
  order by p.orden, p.id;
$$;
revoke execute on function aprende.evaluacion(uuid) from public, anon;
grant execute on function aprende.evaluacion(uuid) to authenticated;

-- Califica la evaluación y, si aprueba con todas las lecciones vistas, emite la credencial.
-- p_respuestas: {"<pregunta_id>": <índice elegido>, ...}
create or replace function aprende.enviar_evaluacion(p_curso uuid, p_respuestas jsonb)
returns table (puntaje integer, aprobado boolean, codigo text, faltan_lecciones integer)
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  c aprende.cursos%rowtype;
  v_total integer;
  v_bien integer;
  v_puntaje integer;
  v_aprobado boolean;
  v_faltan integer;
  v_codigo text;
begin
  if v_user is null then raise exception 'Inicia sesión' using errcode = '42501'; end if;
  select * into c from aprende.cursos where id = p_curso and publicado;
  if not found then raise exception 'El curso no existe o no está publicado'; end if;
  if not exists (select 1 from aprende.inscripciones i where i.curso_id = p_curso and i.user_id = v_user) then
    raise exception 'Primero inscríbete en el curso' using errcode = '42501';
  end if;

  select count(*) into v_faltan from aprende.lecciones l
  where l.curso_id = p_curso and not exists (select 1 from aprende.progreso pr where pr.leccion_id = l.id and pr.user_id = v_user);

  select count(*), count(*) filter (where (p_respuestas ->> p.id::text)::integer = p.correcta)
  into v_total, v_bien from aprende.preguntas p where p.curso_id = p_curso;

  v_puntaje := case when v_total = 0 then 100 else round(100.0 * v_bien / v_total) end;
  v_aprobado := v_puntaje >= c.nota_minima;
  insert into aprende.intentos (user_id, curso_id, puntaje, aprobado) values (v_user, p_curso, v_puntaje, v_aprobado);

  if v_aprobado and v_faltan = 0 then
    select cr.codigo into v_codigo from aprende.credenciales cr where cr.user_id = v_user and cr.curso_id = p_curso;
    if v_codigo is null then
      insert into aprende.credenciales (codigo, user_id, nombre, tipo, curso_id, titulo, horas, fecha)
      select aprende.nuevo_codigo(), v_user, coalesce(nullif(trim(pf.nombre), ''), u.email), 'curso', c.id, c.titulo, c.horas, current_date
      from auth.users u left join public.perfiles pf on pf.id = u.id where u.id = v_user
      returning credenciales.codigo into v_codigo;
    end if;
  end if;

  return query select v_puntaje, v_aprobado, v_codigo, v_faltan;
end;
$$;
revoke execute on function aprende.enviar_evaluacion(uuid, jsonb) from public, anon;
grant execute on function aprende.enviar_evaluacion(uuid, jsonb) to authenticated;

-- Seguimiento de un curso para la coordinación.
create or replace function aprende.seguimiento_curso(p_curso uuid)
returns table (user_id uuid, nombre text, email text, inscrito_at timestamptz, lecciones_hechas integer, lecciones_total integer, mejor_puntaje integer, intentos integer, aprobado boolean, codigo text)
language sql stable security definer set search_path = '' as $$
  select i.user_id, pf.nombre, u.email::text, i.created_at,
    (select count(*)::int from aprende.progreso pr join aprende.lecciones l on l.id = pr.leccion_id where l.curso_id = p_curso and pr.user_id = i.user_id),
    (select count(*)::int from aprende.lecciones l where l.curso_id = p_curso),
    (select max(t.puntaje) from aprende.intentos t where t.curso_id = p_curso and t.user_id = i.user_id),
    (select count(*)::int from aprende.intentos t where t.curso_id = p_curso and t.user_id = i.user_id),
    exists (select 1 from aprende.credenciales cr where cr.curso_id = p_curso and cr.user_id = i.user_id),
    (select cr.codigo from aprende.credenciales cr where cr.curso_id = p_curso and cr.user_id = i.user_id)
  from aprende.inscripciones i
  join auth.users u on u.id = i.user_id
  left join public.perfiles pf on pf.id = i.user_id
  where i.curso_id = p_curso and red.es_coordinador()
  order by i.created_at;
$$;
revoke execute on function aprende.seguimiento_curso(uuid) from public, anon;
grant execute on function aprende.seguimiento_curso(uuid) to authenticated;

-- Corregir el nombre que aparece en un certificado (coordinación).
create or replace function aprende.editar_nombre_credencial(p_codigo text, p_nombre text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not red.es_coordinador() then raise exception 'Solo la coordinación puede editar certificados' using errcode = '42501'; end if;
  if char_length(trim(coalesce(p_nombre, ''))) < 3 then raise exception 'Escribe el nombre completo'; end if;
  update aprende.credenciales set nombre = trim(p_nombre) where codigo = upper(trim(p_codigo));
end;
$$;
revoke execute on function aprende.editar_nombre_credencial(text, text) from public, anon;
grant execute on function aprende.editar_nombre_credencial(text, text) to authenticated;

-- Si cambian título, horas o fecha de la charla o el curso, los certificados se actualizan.
create or replace function aprende.sincronizar_credenciales() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'charlas' then
    update aprende.credenciales set titulo = new.titulo, horas = new.horas, fecha = new.fecha where charla_id = new.id;
  else
    update aprende.credenciales set titulo = new.titulo, horas = new.horas where curso_id = new.id;
  end if;
  return new;
end;
$$;
revoke execute on function aprende.sincronizar_credenciales() from public, anon, authenticated;
create trigger charlas_sincronizar after update of titulo, horas, fecha on aprende.charlas
  for each row execute function aprende.sincronizar_credenciales();
create trigger cursos_sincronizar after update of titulo, horas on aprende.cursos
  for each row execute function aprende.sincronizar_credenciales();

-- Verificación pública: ahora incluye el estilo de la insignia.
drop function aprende.verificar(text);
create function aprende.verificar(p_codigo text)
returns table (codigo text, nombre text, tipo text, titulo text, horas numeric, fecha date, emitida_at timestamptz, revocada boolean, estilo jsonb)
language sql stable security definer set search_path = '' as $$
  select c.codigo, c.nombre, c.tipo, c.titulo, c.horas, c.fecha, c.emitida_at, c.revocada,
    coalesce(ch.estilo, cu.estilo, '{}'::jsonb)
  from aprende.credenciales c
  left join aprende.charlas ch on ch.id = c.charla_id
  left join aprende.cursos cu on cu.id = c.curso_id
  where c.codigo = upper(trim(p_codigo));
$$;
grant execute on function aprende.verificar(text) to anon, authenticated;

-- 5) Perfil público del estudiante (opcional: lo activa cada persona).
alter table public.perfiles add column perfil_publico boolean not null default false;
grant update (perfil_publico) on public.perfiles to authenticated;

create or replace function aprende.perfil_publico(p_user uuid)
returns table (nombre text, codigo text, tipo text, titulo text, horas numeric, fecha date, estilo jsonb)
language sql stable security definer set search_path = '' as $$
  select pf.nombre, c.codigo, c.tipo, c.titulo, c.horas, c.fecha, coalesce(ch.estilo, cu.estilo, '{}'::jsonb)
  from public.perfiles pf
  left join aprende.credenciales c on c.user_id = pf.id and not c.revocada
  left join aprende.charlas ch on ch.id = c.charla_id
  left join aprende.cursos cu on cu.id = c.curso_id
  where pf.id = p_user and pf.perfil_publico
  order by c.fecha desc nulls last;
$$;
grant execute on function aprende.perfil_publico(uuid) to anon, authenticated;
