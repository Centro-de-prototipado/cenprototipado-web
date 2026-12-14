-- La función correo-cotizacion entra con la clave de servicio: necesita leer la solicitud
-- y marcar cuándo se envió el correo. Sin esto no encuentra la solicitud y no envía nada.
grant select, update on red.cotizaciones to service_role;
grant select on red.aulas to service_role;
