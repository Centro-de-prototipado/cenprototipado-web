-- Correos y direcciones de las aulas municipales que faltaban.
-- Fuente: página «Aula Caldas» de la DAMA, UNAL Manizales
-- (https://dama.manizales.unal.edu.co/index.php/aula-caldas/), consultada el 14 dic 2026.
-- No se cargan nombres de coordinadores: los gestores cambian y solo se muestra el contacto del aula.
-- San José, Riosucio y La Merced aparecen sin datos en esa página.

update red.aulas a
set correo = v.correo,
    direccion = coalesce(a.direccion, v.direccion)
from (values
  ('aguadas', 'stemaguadas@gmail.com', 'Carrera 1 # 5-7, centro poblado de Arma, Aguadas'),
  ('belalcazar', 'aulastembelalcazar@gmail.com', 'Casa de la Cultura, Carrera 4 # 11-28, Belalcázar'),
  ('marquetalia', 'stemmarquetalia@gmail.com', 'Centro de Convivencia, Carrera 2 # 2-95, segundo piso, Marquetalia'),
  ('palestina', 'aulastempalestina@gmail.com', 'Carrera 8 con Calle 12, barrio Popular, Palestina'),
  ('victoria', 'aulastemvictoriacds@gmail.com', 'Institución Educativa San Pablo, Carrera 3 # 8-20, Victoria'),
  ('villamaria', 'stemvillamaria@gmail.com', 'Parque Tecnológico, Calle 14 # 2-58, Villamaría')
) as v(slug, correo, direccion)
where a.slug = v.slug;
