-- Direcciones de las aulas de colegio de Manizales según la página «Aula Manizales» de la DAMA
-- (https://dama.manizales.unal.edu.co/index.php/aula-manizales/), consultada el 16 dic 2026,
-- y ubicaciones en el mapa revisadas con OpenStreetMap.
--
-- Ubicación: las que ya coincidían con el colegio en OpenStreetMap se dejan igual. Las que
-- estaban mal o faltaban se ponen en el cruce de calles de su dirección:
--   Latinoamericano (estaba pegado al Instituto Manizales, pero queda en La Fuente),
--   Malabar, Marco Fidel Suárez, Francisco José de Caldas y San Jorge.
-- Giovanni Montini (vereda Colombia, km 41) queda fuera del recuadro del mapa: aparece en el
-- borde con una flecha y se marca como ubicación aproximada.

update red.aulas a
set direccion = v.direccion
from (values
  ('ie-la-linda', 'Carrera 12 Oeste, vía Manizales'),
  ('ie-marco-fidel-suarez', 'Carrera 10 # 12B-65, Manizales'),
  ('ie-san-sebastian', 'Carrera 48B # 1A-46, Manizales'),
  ('ie-fe-y-alegria-la-paz', 'Calle 48 # 12, Manizales'),
  ('ie-rural-giovanni-montini', 'Vereda Colombia, Kilómetro 41, Manizales'),
  ('ie-rural-maria-goretti', 'Corregimiento Corredor Agroturístico, El Tablazo, Manizales'),
  ('ie-rural-la-trinidad', 'Corregimiento Panorama, Manizales'),
  ('ie-instituto-universitario-de-caldas', 'Carrera 23 # 35-36, Manizales'),
  ('ie-instituto-tecnico-francisco-jose-de-caldas', 'Carrera 23 # 35-58, Manizales'),
  ('ie-mariscal-sucre', 'Carrera 16 # 63-15, Manizales'),
  ('ie-rural-la-cabana', 'Vereda La Cabaña, Manizales'),
  ('ie-la-asuncion', 'Carrera 19A # 52-25, Manizales'),
  ('normal-superior-de-caldas', 'Carrera 23 # 48-98, Manizales'),
  ('ie-san-jorge', 'Carrera 21 # 49-30, Manizales'),
  ('ie-leonardo-da-vinci', 'Calle 47 # 35C-35, Manizales'),
  ('ie-instituto-latinoamericano', 'Carrera 28 # 47-48, Manizales'),
  ('ie-estambul', 'Carrera 42 # 11-05, Manizales'),
  ('ie-liceo-leon-de-greiff', 'Carrera 24 # 16-02, Manizales'),
  ('ie-instituto-manizales', 'Calle 28 # 16-27, Manizales'),
  ('ie-instituto-malabar', 'Calle 67E # 40D-09, Manizales'),
  ('ie-liceo-mixto-sinai', 'Carrera 8 # 53-54, Manizales'),
  ('ie-san-pio-x', 'Calle 105 # 34-21, Manizales')
) as v(slug, direccion)
where a.slug = v.slug;

update red.aulas a
set lat = v.lat, lon = v.lon, ubicacion_aproximada = v.aprox
from (values
  ('ie-instituto-latinoamericano', 5.06228, -75.50209, false),
  ('ie-instituto-malabar', 5.04629, -75.50141, false),
  ('ie-marco-fidel-suarez', 5.07514, -75.52373, false),
  ('ie-instituto-tecnico-francisco-jose-de-caldas', 5.06692, -75.51011, false),
  ('ie-san-jorge', 5.06621, -75.49752, false),
  ('ie-rural-giovanni-montini', 5.16247, -75.66109, true)
) as v(slug, lat, lon, aprox)
where a.slug = v.slug;
