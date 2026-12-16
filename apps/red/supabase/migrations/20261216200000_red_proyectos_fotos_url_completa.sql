-- Las fotos de los proyectos del Drive quedaron con rutas cortas (/media/...). La portada exige un enlace
-- completo (https://...), así que al editar esos proyectos el guardado fallaba. Se pasan a URL completa.

update red.proyectos
set galeria = (
  select coalesce(jsonb_agg(
    case when u #>> '{}' like '/%' then to_jsonb('https://red-steam-caldas.pages.dev' || (u #>> '{}')) else u end
    order by n), '[]'::jsonb)
  from jsonb_array_elements(galeria) with ordinality as g(u, n)
)
where exists (select 1 from jsonb_array_elements_text(galeria) x where x like '/%');
