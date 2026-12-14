-- Envío automático por correo de las solicitudes de cotización (función correo-cotizacion).
-- notificada_at: cuándo se envió el correo al aula (evita enviarlo dos veces).
-- notificacion_error: motivo si el envío falló (para revisar y reintentar).
-- Solo la función (service role) escribe estas columnas.

alter table red.cotizaciones
  add column if not exists notificada_at timestamptz,
  add column if not exists notificacion_error text check (char_length(notificacion_error) <= 300);
