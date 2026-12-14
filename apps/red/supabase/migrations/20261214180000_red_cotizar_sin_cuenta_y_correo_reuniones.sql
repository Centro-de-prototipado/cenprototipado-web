-- Cotizar sin cuenta y aviso por correo de las solicitudes de reunión.
--
-- 1. Cualquier persona (sin iniciar sesión) puede enviar una solicitud de cotización.
--    Sin cuenta no se adjunta archivo (archivo_url vacío): la subida de archivos sigue
--    pidiendo sesión. El aula responde al correo que la persona escribe.
-- 2. La función correos-red avisa por correo: la cotización al aula y la solicitud de
--    reunión al Centro. Para eso usa la clave de servicio y marca cuándo envió el correo.

-- ── Cotizaciones sin cuenta ────────────────────────────────────────────────────
alter table red.cotizaciones alter column user_id drop not null;

create policy "Cotizar sin cuenta" on red.cotizaciones for insert to anon
  with check (
    user_id is null
    and archivo_url is null and archivo_nombre is null
    and estado = 'nueva' and respuesta is null and precio_final is null
    and notificada_at is null and notificacion_error is null
    and exists (select 1 from red.aulas a where a.id = aula_id and a.activa and not a.proximamente)
  );
grant insert on red.cotizaciones to anon;

-- ── Correo de las solicitudes de reunión ───────────────────────────────────────
alter table red.solicitudes_aula
  add column if not exists notificada_at timestamptz,
  add column if not exists notificacion_error text check (char_length(notificacion_error) <= 300);

-- ── Permisos de la función correos-red (clave de servicio) ─────────────────────
grant usage on schema red to service_role;
grant select, update on red.cotizaciones to service_role;
grant select, update on red.solicitudes_aula to service_role;
grant select on red.aulas to service_role;

-- ── Correo del Centro de Prototipado ───────────────────────────────────────────
update red.aulas set correo = 'cenprototipado_man@unal.edu.co'
where slug = 'centro-de-prototipado' and correo is null;
