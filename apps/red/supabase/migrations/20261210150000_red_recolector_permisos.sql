-- El recolector de convocatorias (función de Supabase) entra con la clave de servicio:
-- necesita permiso sobre las tablas del schema red que usa.
grant usage on schema red to service_role;
grant select, insert, update on red.convocatorias to service_role;
grant select, insert, update on red.recolector to service_role;
