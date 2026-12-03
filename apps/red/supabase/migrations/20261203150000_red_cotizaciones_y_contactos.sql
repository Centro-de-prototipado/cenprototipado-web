-- Etapa 5: cotizador y registro de contactos de las aulas.
--
-- red.cotizaciones: solicitudes que una persona (con sesión) envía a un aula desde el
--   cotizador, con su archivo, material, tamaño y el precio estimado. El aula responde
--   con un estado, un mensaje y el precio final.
-- red.contactos: cada clic en «WhatsApp» o «Correo» de un aula (sin datos personales),
--   para el panel de impacto.

create table red.cotizaciones (
  id uuid primary key default gen_random_uuid(),
  aula_id uuid not null references red.aulas (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  servicio text not null check (servicio in ('impresion3d', 'laser', 'cnc', 'electronica', 'escaneo')),
  material text check (char_length(material) <= 80),
  ancho_mm numeric(8, 1) check (ancho_mm > 0),
  alto_mm numeric(8, 1) check (alto_mm > 0),
  fondo_mm numeric(8, 1) check (fondo_mm > 0),
  cantidad int not null default 1 check (cantidad between 1 and 500),
  detalles jsonb not null default '{}'::jsonb,
  archivo_url text check (archivo_url ~ '^https://'),
  archivo_nombre text check (char_length(archivo_nombre) <= 200),
  estimado_min numeric(12, 0) check (estimado_min >= 0),
  estimado_max numeric(12, 0) check (estimado_max >= 0),
  horas_estimadas numeric(8, 1) check (horas_estimadas >= 0),
  mensaje text check (char_length(mensaje) <= 2000),
  nombre text not null check (char_length(nombre) between 2 and 120),
  correo text not null check (char_length(correo) between 5 and 200),
  telefono text check (char_length(telefono) <= 40),
  estado text not null default 'nueva' check (estado in ('nueva', 'en_proceso', 'respondida', 'cerrada')),
  respuesta text check (char_length(respuesta) <= 2000),
  precio_final numeric(12, 0) check (precio_final >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index cotizaciones_aula_idx on red.cotizaciones (aula_id, created_at desc);
create index cotizaciones_user_idx on red.cotizaciones (user_id);
create trigger cotizaciones_touch before update on red.cotizaciones
  for each row execute function red.touch_updated_at();

alter table red.cotizaciones enable row level security;

create policy "Enviar cotización a un aula activa" on red.cotizaciones for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and estado = 'nueva' and respuesta is null and precio_final is null
    and exists (select 1 from red.aulas a where a.id = aula_id and a.activa and not a.proximamente)
  );

create policy "Ver mis cotizaciones o las de mi aula" on red.cotizaciones for select to authenticated
  using (user_id = (select auth.uid()) or red.gestiona_aula(aula_id) or red.es_coordinador());

create policy "El aula responde sus cotizaciones" on red.cotizaciones for update to authenticated
  using (red.gestiona_aula(aula_id) or red.es_coordinador())
  with check (red.gestiona_aula(aula_id) or red.es_coordinador());

grant select, insert on red.cotizaciones to authenticated;
-- El aula solo cambia el estado, la respuesta y el precio final.
grant update (estado, respuesta, precio_final) on red.cotizaciones to authenticated;

create table red.contactos (
  id bigint generated always as identity primary key,
  aula_id uuid not null references red.aulas (id) on delete cascade,
  canal text not null check (canal in ('whatsapp', 'correo')),
  origen text not null default 'aula' check (origen in ('aula', 'catalogo', 'cotizador')),
  created_at timestamptz not null default now()
);
create index contactos_aula_idx on red.contactos (aula_id, created_at desc);

alter table red.contactos enable row level security;

create policy "Registrar un contacto" on red.contactos for insert to anon, authenticated
  with check (exists (select 1 from red.aulas a where a.id = aula_id and a.activa));

create policy "Ver contactos de mi aula" on red.contactos for select to authenticated
  using (red.gestiona_aula(aula_id) or red.es_coordinador());

grant insert on red.contactos to anon, authenticated;
grant select on red.contactos to authenticated;
