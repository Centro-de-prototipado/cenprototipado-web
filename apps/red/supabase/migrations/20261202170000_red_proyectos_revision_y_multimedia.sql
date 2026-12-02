-- Proyectos de la Red (Etapa 5): el aula los envía y el Centro los aprueba.
-- Además: galería de fotos, video, archivos descargables, nivel educativo, materiales
-- y proyectos destacados por el Centro.
--
-- Flujo: borrador → enviado (al Centro) → aprobado (publicado) o rechazado (con nota).
-- Si el aula edita un proyecto ya publicado, vuelve a revisión y se oculta hasta que el
-- Centro lo apruebe de nuevo.

alter table red.proyectos
  add column revision text not null default 'borrador'
    check (revision in ('borrador', 'enviado', 'rechazado', 'aprobado')),
  add column nota_revision text check (char_length(nota_revision) <= 1000),
  add column enviado_at timestamptz,
  add column destacado boolean not null default false,
  add column galeria jsonb not null default '[]'::jsonb
    check (jsonb_typeof(galeria) = 'array' and jsonb_array_length(galeria) <= 12),
  add column video_url text check (video_url ~ '^https?://'),
  add column archivos jsonb not null default '[]'::jsonb
    check (jsonb_typeof(archivos) = 'array' and jsonb_array_length(archivos) <= 10),
  add column nivel text check (nivel in ('primaria', 'secundaria', 'universidad', 'comunidad', 'varios')),
  add column materiales text[] not null default '{}'
    check (cardinality(materiales) <= 15);

comment on column red.proyectos.galeria is 'URLs de fotos (máx. 12), en orden';
comment on column red.proyectos.archivos is 'Archivos descargables: [{"nombre": "...", "url": "https://..."}] (máx. 10)';

-- Lo que ya estaba publicado queda aprobado.
update red.proyectos set revision = 'aprobado' where publicado;

create index proyectos_enviados_idx on red.proyectos (enviado_at) where revision = 'enviado';
create index proyectos_destacados_idx on red.proyectos (updated_at desc) where publicado and destacado;

create or replace function red.control_proyecto() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Coordinación, o SQL ejecutado desde el panel de Supabase (sin usuario).
  if (select auth.uid()) is null or red.es_coordinador() then
    if new.publicado and (tg_op = 'INSERT' or not old.publicado) then
      new.revision := 'aprobado';
    elsif not new.publicado and tg_op = 'UPDATE' and old.publicado and new.revision = 'aprobado' then
      new.revision := 'borrador';
    end if;
    if not new.publicado then
      new.destacado := false;
    end if;
    return new;
  end if;

  -- Gestor del aula: no publica ni destaca, ni escribe la nota del Centro.
  if tg_op = 'INSERT' then
    new.publicado := false;
    new.destacado := false;
    new.nota_revision := null;
    if new.revision <> 'enviado' then
      new.revision := 'borrador';
      new.enviado_at := null;
    else
      new.enviado_at := now();
    end if;
    return new;
  end if;

  new.aula_id := old.aula_id;
  new.destacado := old.destacado;
  new.nota_revision := old.nota_revision;

  if old.publicado then
    -- Ocultarlo: el aula puede retirarlo cuando quiera.
    if not new.publicado and new.revision not in ('enviado') then
      new.revision := 'borrador';
      new.destacado := false;
      return new;
    end if;
    -- Cualquier otro cambio a un proyecto publicado vuelve a revisión.
    new.publicado := false;
    new.destacado := false;
    new.revision := 'enviado';
    new.enviado_at := now();
    return new;
  end if;

  new.publicado := false;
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
revoke execute on function red.control_proyecto() from public, anon, authenticated;
create trigger proyectos_control before insert or update on red.proyectos
  for each row execute function red.control_proyecto();

-- Lista para el panel del Centro: proyectos que esperan revisión, con su aula.
create or replace function red.proyectos_por_revisar()
returns table (id uuid, titulo text, resumen text, area text, aula_nombre text, municipio text, enviado_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.titulo, p.resumen, p.area, a.nombre, m.nombre, p.enviado_at
  from red.proyectos p
  join red.aulas a on a.id = p.aula_id
  join red.municipios m on m.codigo = a.municipio_codigo
  where p.revision = 'enviado' and not p.publicado and red.es_coordinador()
  order by p.enviado_at;
$$;
revoke execute on function red.proyectos_por_revisar() from public, anon;
grant execute on function red.proyectos_por_revisar() to authenticated;
