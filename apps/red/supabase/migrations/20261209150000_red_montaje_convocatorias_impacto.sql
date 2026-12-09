-- Etapa 5 (cierre) y Etapa 6 de la Red STEAM:
--   red.solicitudes_aula  · solicitudes de reunión para crear una nueva aula
--   red.convocatorias     · banco de convocatorias (manuales y recogidas de las páginas fuente)
--   red.recolector        · última ejecución del recolector automático
--   red.ingresos          · ingresos que reporta cada aula (privado)
--   red.impacto()         · indicadores por aula para el panel de impacto (público, solo conteos)
--   red.impacto_red()     · totales de la red

-- ── Solicitudes para crear un aula ─────────────────────────────────────────────
create table red.solicitudes_aula (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(trim(nombre)) between 2 and 120),
  cargo text check (char_length(cargo) <= 120),
  entidad text not null check (char_length(trim(entidad)) between 2 and 160),
  tipo_entidad text not null check (tipo_entidad in ('alcaldia', 'colegio', 'universidad', 'empresa', 'fundacion', 'otra')),
  municipio text not null check (char_length(trim(municipio)) between 2 and 80),
  departamento text not null default 'Caldas' check (char_length(departamento) <= 80),
  correo text not null check (correo ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(correo) <= 200),
  telefono text check (char_length(telefono) <= 40),
  objetivo text check (char_length(objetivo) <= 2000),
  disponibilidad text check (char_length(disponibilidad) <= 300),
  estado text not null default 'nueva' check (estado in ('nueva', 'agendada', 'en_proceso', 'cerrada')),
  nota text check (char_length(nota) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index solicitudes_aula_fecha_idx on red.solicitudes_aula (created_at desc);
create trigger solicitudes_aula_touch before update on red.solicitudes_aula
  for each row execute function red.touch_updated_at();

alter table red.solicitudes_aula enable row level security;
create policy "Cualquiera solicita una reunión" on red.solicitudes_aula for insert to anon, authenticated
  with check (estado = 'nueva' and nota is null);
create policy "La coordinación ve las solicitudes" on red.solicitudes_aula for select to authenticated
  using (red.es_coordinador());
create policy "La coordinación actualiza las solicitudes" on red.solicitudes_aula for update to authenticated
  using (red.es_coordinador()) with check (red.es_coordinador());
grant insert on red.solicitudes_aula to anon, authenticated;
grant select on red.solicitudes_aula to authenticated;
grant update (estado, nota) on red.solicitudes_aula to authenticated;

-- ── Banco de convocatorias ─────────────────────────────────────────────────────
create table red.convocatorias (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(trim(titulo)) between 5 and 300),
  entidad text not null check (char_length(trim(entidad)) between 2 and 160),
  descripcion text check (char_length(descripcion) <= 3000),
  url text not null unique check (url ~ '^https?://' and char_length(url) <= 600),
  dirigido_a text[] not null default '{}' check (
    dirigido_a <@ array['publica', 'privada', 'municipio', 'colegio', 'universidad', 'aula', 'persona', 'ong']::text[]
  ),
  areas text[] not null default '{}' check (
    areas <@ array['ciencia', 'tecnologia', 'educacion', 'cultura', 'emprendimiento', 'tic', 'ambiente', 'social']::text[]
  ),
  apertura date,
  cierre date,
  monto numeric(16, 0) check (monto >= 0),
  monto_texto text check (char_length(monto_texto) <= 160),
  fuente text not null default 'manual' check (char_length(fuente) <= 40),
  oculta boolean not null default false,
  creado_por uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index convocatorias_cierre_idx on red.convocatorias (cierre);
create trigger convocatorias_touch before update on red.convocatorias
  for each row execute function red.touch_updated_at();

alter table red.convocatorias enable row level security;
create policy "Lectura pública de convocatorias" on red.convocatorias for select to anon, authenticated
  using (not oculta or red.es_coordinador());
create policy "La coordinación crea convocatorias" on red.convocatorias for insert to authenticated
  with check (red.es_coordinador());
create policy "La coordinación edita convocatorias" on red.convocatorias for update to authenticated
  using (red.es_coordinador()) with check (red.es_coordinador());
create policy "La coordinación borra convocatorias" on red.convocatorias for delete to authenticated
  using (red.es_coordinador());
grant select on red.convocatorias to anon, authenticated;
grant insert, update, delete on red.convocatorias to authenticated;

-- El recolector (función de Supabase con la clave de servicio) guarda aquí cada ejecución.
create table red.recolector (
  fuente text primary key,
  ultima_ejecucion timestamptz not null default now(),
  resultado text check (char_length(resultado) <= 500)
);
alter table red.recolector enable row level security;
create policy "Lectura del recolector" on red.recolector for select to anon, authenticated using (true);
grant select on red.recolector to anon, authenticated;

-- ── Ingresos reportados por las aulas (privado) ─────────────────────────────────
create table red.ingresos (
  id bigint generated always as identity primary key,
  aula_id uuid not null references red.aulas (id) on delete cascade,
  mes date not null check (extract(day from mes) = 1),
  fuente text not null check (fuente in ('servicios', 'cursos', 'convocatoria', 'alcaldia', 'donacion', 'otra')),
  monto numeric(14, 0) not null check (monto > 0),
  descripcion text check (char_length(descripcion) <= 300),
  creado_por uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index ingresos_aula_idx on red.ingresos (aula_id, mes desc);

alter table red.ingresos enable row level security;
create policy "El aula y la coordinación ven los ingresos" on red.ingresos for select to authenticated
  using (red.gestiona_aula(aula_id) or red.es_coordinador());
create policy "El aula reporta sus ingresos" on red.ingresos for insert to authenticated
  with check (red.gestiona_aula(aula_id) or red.es_coordinador());
create policy "El aula borra sus ingresos" on red.ingresos for delete to authenticated
  using (red.gestiona_aula(aula_id) or red.es_coordinador());
grant select, insert, delete on red.ingresos to authenticated;

-- ── Panel de impacto ───────────────────────────────────────────────────────────
-- Solo conteos (sin datos personales). Los certificados de charlas y de cursos sin aula
-- cuentan para el Centro de Prototipado.
create or replace function red.impacto()
returns table (
  aula_id uuid, slug text, nombre text, municipio text, tipo text, proximamente boolean,
  proyectos bigint, cursos bigint, certificados bigint, horas numeric, contactos bigint, cotizaciones bigint
)
language sql stable security definer set search_path = '' as $$
  with cert as (
    select coalesce(c.aula_id, (select a.id from red.aulas a where a.tipo = 'centro' order by a.created_at limit 1)) as aula_id,
           cr.horas
    from aprende.credenciales cr
    left join aprende.cursos c on c.id = cr.curso_id
    where not cr.revocada
  )
  select a.id, a.slug, a.nombre, m.nombre, a.tipo, a.proximamente,
    (select count(*) from red.proyectos p where p.aula_id = a.id and p.publicado),
    (select count(*) from aprende.cursos c where c.aula_id = a.id and c.publicado),
    (select count(*) from cert where cert.aula_id = a.id),
    (select coalesce(sum(cert.horas), 0) from cert where cert.aula_id = a.id),
    (select count(*) from red.contactos k where k.aula_id = a.id),
    (select count(*) from red.cotizaciones q where q.aula_id = a.id)
  from red.aulas a
  join red.municipios m on m.codigo = a.municipio_codigo
  where a.activa
$$;
grant execute on function red.impacto() to anon, authenticated;

create or replace function red.impacto_red()
returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'aulas', (select count(*) from red.aulas where activa and not proximamente and tipo <> 'centro'),
    'aulas_proximas', (select count(*) from red.aulas where activa and proximamente),
    'municipios', (select count(distinct municipio_codigo) from red.aulas where activa and not proximamente),
    'proyectos', (select count(*) from red.proyectos where publicado),
    'cursos', (select count(*) from aprende.cursos where publicado),
    'charlas', (select count(*) from aprende.charlas),
    'certificados', (select count(*) from aprende.credenciales where not revocada),
    'horas', (select coalesce(sum(horas), 0) from aprende.credenciales where not revocada),
    'personas_formadas', (select count(distinct user_id) from aprende.credenciales where not revocada),
    'contactos', (select count(*) from red.contactos),
    'cotizaciones', (select count(*) from red.cotizaciones),
    'solicitudes_aula', (select count(*) from red.solicitudes_aula),
    'convocatorias_abiertas', (select count(*) from red.convocatorias where not oculta and (cierre is null or cierre >= current_date))
  )
$$;
grant execute on function red.impacto_red() to anon, authenticated;

-- Contactos y cotizaciones por mes (últimos 12 meses), para la coordinación y los gestores.
create or replace function red.impacto_mensual(p_aula uuid default null)
returns table (mes date, contactos bigint, cotizaciones bigint, ingresos numeric)
language sql stable security definer set search_path = '' as $$
  with meses as (
    select date_trunc('month', current_date - make_interval(months => g))::date as mes
    from generate_series(0, 11) g
  )
  select m.mes,
    (select count(*) from red.contactos k where date_trunc('month', k.created_at)::date = m.mes and (p_aula is null or k.aula_id = p_aula)),
    (select count(*) from red.cotizaciones q where date_trunc('month', q.created_at)::date = m.mes and (p_aula is null or q.aula_id = p_aula)),
    (select coalesce(sum(i.monto), 0) from red.ingresos i where i.mes = m.mes and (p_aula is null or i.aula_id = p_aula))
  from meses m
  where red.es_coordinador() or (p_aula is not null and red.gestiona_aula(p_aula))
  order by m.mes
$$;
grant execute on function red.impacto_mensual(uuid) to authenticated;

-- ── Recolector automático: una vez al día (6:00 a. m. de Colombia) ────────────
-- Llama a la función «convocatorias» de Supabase, que lee las páginas fuente.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule(
  'red-convocatorias-diario',
  '0 11 * * *',
  $$select net.http_post(
      url := 'https://hlbvnqxobjetnikxozre.supabase.co/functions/v1/convocatorias',
      headers := '{"Content-Type": "application/json"}'::jsonb,
      body := '{}'::jsonb
    )$$
);
