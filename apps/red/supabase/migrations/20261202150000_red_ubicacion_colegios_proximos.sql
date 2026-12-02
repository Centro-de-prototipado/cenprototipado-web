-- Ubicación en el mapa de Manizales de los colegios en instalación (vigencia 2026).
-- Fuente: OpenStreetMap. Exactas = el colegio está en el mapa; aproximadas = barrio o vereda.
-- IE Rural Giovanni Montini (Kilómetro 41) queda sin punto: está fuera del recuadro del mapa.
update red.aulas a set lat = v.lat, lon = v.lon, ubicacion_aproximada = v.aprox
from (values
  ('normal-superior-de-caldas', 5.06405, -75.49934, false),
  ('ie-fe-y-alegria-la-paz', 5.07518, -75.49507, false),
  ('ie-liceo-leon-de-greiff', 5.06607, -75.52113, false),
  ('ie-liceo-mixto-sinai', 5.07288, -75.48783, false),
  ('ie-mariscal-sucre', 5.06035, -75.48117, false),
  ('ie-siete-de-agosto', 5.06342, -75.51970, false),
  ('ie-instituto-latinoamericano', 5.07203, -75.51488, true), -- barrio San José
  ('ie-san-jorge', 5.06583, -75.49946, true),                 -- barrio San Jorge
  ('ie-rural-la-cabana', 5.09516, -75.58939, true),           -- vereda La Cabaña
  ('ie-rural-san-peregrino', 5.05799, -75.57207, true)        -- vereda San Peregrino
) as v(slug, lat, lon, aprox)
where a.slug = v.slug;
