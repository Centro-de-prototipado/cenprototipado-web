-- 1. La cuenta del Centro (cenprototipado_man@unal.edu.co) es la administración principal de la red.
--    Si ya tiene cuenta confirmada, el rol queda de una vez; si no, queda como invitación y se
--    aplica cuando confirme su correo.
-- 2. La función correos-red avisa por correo a la administración cada solicitud de rol nueva.

do $$
declare
  v_user uuid;
begin
  select id into v_user from auth.users
  where lower(email) = 'cenprototipado_man@unal.edu.co' and email_confirmed_at is not null;
  if v_user is not null then
    insert into red.miembros (user_id, rol) values (v_user, 'admin') on conflict do nothing;
    raise notice 'Listo: la cuenta del Centro ya es administración de la red.';
  else
    insert into red.invitaciones (email, rol) values ('cenprototipado_man@unal.edu.co', 'admin') on conflict do nothing;
    raise notice 'La cuenta del Centro aún no existe o no ha confirmado el correo: el rol se aplicará al confirmarlo.';
  end if;
end $$;

alter table red.solicitudes_rol
  add column if not exists notificada_at timestamptz,
  add column if not exists notificacion_error text check (char_length(notificacion_error) <= 300);

grant select, update on red.solicitudes_rol to service_role;
grant select on red.miembros to service_role;
grant select on public.perfiles to service_role;
