-- Aulas «próximamente», direcciones y correos de las aulas.
-- Fuentes: plan de distribución de mobiliario ODC-17 (direcciones oficiales de las sedes)
-- y datos enviados por el Centro (Neira, La Dorada, Marmato, Pácora). Los contactos de
-- personas de esos documentos están desactualizados y no se cargan.

-- 1) Aulas en instalación: se ven en el mapa y el directorio marcadas como «Próximamente».
alter table red.aulas add column if not exists proximamente boolean not null default false;
comment on column red.aulas.proximamente is 'true si el aula está en instalación (vigencia 2026) y aún no atiende';

-- 2) Direcciones y correos de aulas existentes.
update red.aulas a set direccion = v.direccion, correo = coalesce(v.correo, a.correo)
from (values
  ('neira', 'Centro Cultural, Neira', 'neira.aulasstem@gmail.com'),
  ('la-dorada', 'Carrera 7 con Calle 46, esquina, barrio Las Ferias, La Dorada', 'stemladorada@gmail.com'),
  ('marmato', 'Centro de Desarrollo Comunitario, El Llano, Marmato', 'marmatoaulastem@gmail.com'),
  ('pacora', 'Calle 8 con Carrera 3, al lado de los bomberos, Pácora', 'aulastempacora@gmail.com'),
  ('ie-leonardo-da-vinci', 'Calle 49 # 26-15, barrio Los Cedros, Manizales', null),
  ('ie-instituto-tecnico-francisco-jose-de-caldas', 'Avenida Santander # 35-58, barrio Fundadores, Manizales', null),
  ('ie-marco-fidel-suarez', 'Calle 38 # 20-15, barrio San Antonio, Manizales', null),
  ('ie-estambul', 'Calle 12 # 28-30, barrio Estambul, Manizales', null),
  ('ie-san-pio-x', 'Calle 61 # 32-40, barrio La Enea, Manizales', null),
  ('ie-instituto-malabar', 'Calle 68 # 40-15, barrio Malabar, Manizales', null),
  ('ie-san-sebastian', 'Carrera 1A # 48-25, barrio San Sebastián, Manizales', null)
) as v(slug, direccion, correo)
where a.slug = v.slug;

-- Belalcázar: instalada con la vigencia 2025 (tablero de la Secretaría y plan ODC-17).
update red.aulas set anio_dotacion = 2025 where slug = 'belalcazar';

-- 3) Aulas municipales de la vigencia 2026 (ubicación en el centro del municipio).
insert into red.aulas (slug, nombre, tipo, municipio_codigo, anio_dotacion, descripcion, direccion, proximamente)
select v.slug, 'Aula STEAM ' || m.nombre, 'municipal', m.codigo, 2026,
  'Aula STEAM del municipio de ' || m.nombre || ', en instalación. Hará parte de la Red STEAM de Caldas con equipos de fabricación digital, robótica y electrónica para estudiantes, docentes y comunidad.',
  v.direccion, true
from (values
  ('anserma', '17042', 'Casa de la Cultura y Biblioteca Municipal, Carrera 4 con Calle 11, piso 1'),
  ('aranzazu', '17050', 'Punto Vive Digital, Carrera 7 con Calle 62, piso 1 (frente a la bodega Bavaria)'),
  ('filadelfia', '17272', 'Casa de la Cultura (sector Galería), Carrera 4 # 5-68, piso 1'),
  ('la-merced', '17388', 'Coliseo Municipal, Calle 16 # 5-36, piso 1'),
  ('manzanares', '17433', 'Centro Cultural y de la Juventud Néstor Villegas Duque, Carrera 3 # 7-19 (Plaza Bolívar)'),
  ('marulanda', '17446', 'IE Efrén Cardona Chica, sede Rafael Pombo, Calle 8 # 5-45, piso 1'),
  ('norcasia', '17495', 'Centro de Convivencia Ciudadana, Calle 8 # 6-34, piso 1'),
  ('pensilvania', '17541', 'Aula de Música (antigua Normal Superior), Carrera 7 # 3-23, piso 1'),
  ('riosucio', '17614', 'Biblioteca Municipal Otto Morales Benítez, Calle 10 # 5-34 (Plaza de La Candelaria)'),
  ('risaralda', '17616', 'Casa de la Cultura, Calle 10 # 1-38'),
  ('salamina', '17653', 'Centro Cultural y de Emprendimiento (antigua estación de bomberos), Carrera 6 con Calle 4'),
  ('samana', '17662', 'Centro de Convenciones Voces de Esperanza, Calle 9 # 7-75, segundo piso'),
  ('supia', '17777', 'Casa de la Cultura (antiguo Colegio Alfonso López), Carrera 8 # 32-45, piso 1'),
  ('viterbo', '17877', 'Aula Múltiple Municipal, Calle 8 # 8-40, piso 1'),
  ('chinchina', '17174', null)
) as v(slug, codigo, direccion)
join red.municipios m on m.codigo = v.codigo
on conflict (slug) do nothing;

-- 4) Nuevas aulas de colegio en Manizales (sin coordenadas hasta ubicarlas en el mapa).
insert into red.aulas (slug, nombre, tipo, municipio_codigo, institucion, anio_dotacion, descripcion, direccion, proximamente)
select v.slug, v.nombre, 'colegio', '17001', v.institucion, 2026,
  'Aula STEAM de la ' || v.institucion || ' en Manizales, en instalación. Hará parte de la Red STEAM de Caldas.',
  v.direccion, true
from (values
  ('normal-superior-de-caldas', 'Normal Superior de Caldas', 'Escuela Normal Superior de Caldas', 'Calle 67 # 24-05, barrio Guayacanes, Manizales'),
  ('ie-fe-y-alegria-la-paz', 'IE Fe y Alegría La Paz', 'Institución Educativa Fe y Alegría La Paz', 'Calle 48G # 3B-05, barrio El Caribe, Manizales'),
  ('ie-instituto-latinoamericano', 'IE Instituto Latinoamericano', 'Institución Educativa Instituto Latinoamericano', 'Calle 21 # 23-45, barrio San José, Manizales'),
  ('ie-liceo-leon-de-greiff', 'IE Liceo León de Greiff', 'Institución Educativa Liceo León de Greiff', 'Calle 56 # 23-30, barrio Palogrande, Manizales'),
  ('ie-liceo-mixto-sinai', 'IE Liceo Mixto Sinaí', 'Institución Educativa Liceo Mixto Sinaí', 'Carrera 10 # 50-20, barrio Sinaí, Manizales'),
  ('ie-mariscal-sucre', 'IE Mariscal Sucre', 'Institución Educativa Mariscal Sucre', 'Carrera 32 # 65-10, barrio Fátima, Manizales'),
  ('ie-rural-giovanni-montini', 'IE Rural Giovanni Montini', 'Institución Educativa Rural Giovanni Montini', 'Vereda El Kilómetro 41, Manizales'),
  ('ie-rural-la-cabana', 'IE Rural La Cabaña', 'Institución Educativa Rural La Cabaña', 'Vereda La Cabaña, vía Tres Puertas, Manizales'),
  ('ie-rural-san-peregrino', 'IE Rural San Peregrino', 'Institución Educativa Rural San Peregrino', 'Vereda San Peregrino, vía a Chinchiná, Manizales'),
  ('ie-san-jorge', 'IE San Jorge', 'Institución Educativa San Jorge', 'Carrera 21 # 48-15, barrio San Jorge, Manizales'),
  ('ie-siete-de-agosto', 'IE Siete de Agosto', 'Institución Educativa Siete de Agosto', 'Calle 52 # 15-30, barrio Siete de Agosto, Manizales')
) as v(slug, nombre, institucion, direccion)
on conflict (slug) do nothing;
