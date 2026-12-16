-- Solicitudes de rol: una persona con cuenta pide ser gestora de un aula (o coordinación de la red)
-- y el Centro la aprueba o la rechaza desde /coordinacion. Al aprobarla, el rol queda en red.miembros.
-- Los gestores los aprueba coordinación o administración; la coordinación solo la aprueba administración.

create table red.solicitudes_rol (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  rol text not null check (rol in ('gestor', 'coordinador')),
  aula_id uuid references red.aulas (id) on delete cascade,
  cargo text check (char_length(cargo) <= 120),
  mensaje text check (char_length(mensaje) <= 500),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobada', 'rechazada')),
  nota text check (char_length(nota) <= 300),
  revisado_por uuid references auth.users (id) on delete set null,
  revisado_at timestamptz,
  created_at timestamptz not null default now(),
  constraint solicitudes_aula_segun_rol check ((rol = 'gestor') = (aula_id is not null))
);
create index solicitudes_rol_user_idx on red.solicitudes_rol (user_id);
-- Solo una solicitud pendiente por persona, rol y aula.
create unique index solicitudes_rol_pendiente_unica on red.solicitudes_rol (user_id, rol, aula_id) nulls not distinct
  where estado = 'pendiente';

alter table red.solicitudes_rol enable row level security;
create policy "Cada quien ve sus solicitudes y coordinación todas" on red.solicitudes_rol for select to authenticated
  using (user_id = (select auth.uid()) or red.es_coordinador());
create policy "Cada quien pide un rol para sí" on red.solicitudes_rol for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and estado = 'pendiente' and nota is null and revisado_por is null and revisado_at is null
    and not exists (
      select 1 from red.miembros m
      where m.user_id = (select auth.uid()) and m.rol = solicitudes_rol.rol
        and m.aula_id is not distinct from solicitudes_rol.aula_id
    )
  );
create policy "Cada quien cancela su solicitud pendiente" on red.solicitudes_rol for delete to authenticated
  using (user_id = (select auth.uid()) and estado = 'pendiente');
grant select, insert, delete on red.solicitudes_rol to authenticated;
grant all on red.solicitudes_rol to service_role;

-- Lista para el panel del Centro, con nombre, correo y aula de cada persona.
create or replace function red.listar_solicitudes_rol()
returns table (id bigint, user_id uuid, nombre text, email text, rol text, aula_id uuid, aula_nombre text,
               cargo text, mensaje text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.id, s.user_id, p.nombre, u.email::text, s.rol, s.aula_id, a.nombre, s.cargo, s.mensaje, s.created_at
  from red.solicitudes_rol s
  join auth.users u on u.id = s.user_id
  left join public.perfiles p on p.id = s.user_id
  left join red.aulas a on a.id = s.aula_id
  where s.estado = 'pendiente' and red.es_coordinador()
  order by s.created_at;
$$;
revoke execute on function red.listar_solicitudes_rol() from public, anon;
grant execute on function red.listar_solicitudes_rol() to authenticated;

-- Aprobar (asigna el rol) o rechazar una solicitud.
create or replace function red.resolver_solicitud_rol(p_id bigint, p_aprobar boolean, p_nota text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  s red.solicitudes_rol;
begin
  if not red.es_coordinador() then
    raise exception 'Solo la coordinación de la red puede revisar solicitudes' using errcode = '42501';
  end if;
  select * into s from red.solicitudes_rol where id = p_id and estado = 'pendiente' for update;
  if not found then
    raise exception 'La solicitud ya fue revisada o no existe';
  end if;
  if s.rol <> 'gestor' and not red.es_admin() then
    raise exception 'Solo la administración puede aprobar solicitudes de coordinación' using errcode = '42501';
  end if;
  if p_aprobar then
    insert into red.miembros (user_id, aula_id, rol) values (s.user_id, s.aula_id, s.rol) on conflict do nothing;
  end if;
  update red.solicitudes_rol
  set estado = case when p_aprobar then 'aprobada' else 'rechazada' end,
      nota = nullif(trim(p_nota), ''),
      revisado_por = (select auth.uid()),
      revisado_at = now()
  where id = p_id;
end;
$$;
revoke execute on function red.resolver_solicitud_rol(bigint, boolean, text) from public, anon;
grant execute on function red.resolver_solicitud_rol(bigint, boolean, text) to authenticated;
