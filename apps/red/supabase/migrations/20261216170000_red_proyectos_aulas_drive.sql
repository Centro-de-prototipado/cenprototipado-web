-- Proyectos terminados de las aulas STEM (revisados en el Drive «Proyectos STEM - Estampilla Departamental»,
-- dic 2026). Se cargan publicados para ver cómo quedan en la página. Las fotos se agregan después.
-- Si un proyecto ya existe en la misma aula con el mismo título, no se repite.

insert into red.proyectos (aula_id, titulo, resumen, descripcion, area, anio, nivel, enlace, publicado)
select a.id, v.titulo, v.resumen, v.descripcion, v.area, v.anio, v.nivel, v.enlace, true
from (values
  ('aguadas', 'Aguadas 360 VR: recorrido turístico e histórico inmersivo', 'Experiencia de realidad virtual hecha en Unity para las gafas Meta Quest 3S. Desde un mapa interactivo se visitan en fotos 360° sitios del municipio y del corregimiento de Arma, con un texto corto sobre la historia de cada lugar.', 'Experiencia de realidad virtual hecha en Unity para las gafas Meta Quest 3S. Desde un mapa interactivo se visitan en fotos 360° sitios del municipio y del corregimiento de Arma, con un texto corto sobre la historia de cada lugar.

Evidencias: Aplicación instalable (APK) y video de la experiencia.', 'realidad_virtual', 2026, 'secundaria', null),
  ('aguadas', 'Recorrido 360° del Aula STEM+ Aguadas', 'Recorrido virtual en 360° del aula para dar a conocer el espacio y las herramientas con las que cuenta.', 'Recorrido virtual en 360° del aula para dar a conocer el espacio y las herramientas con las que cuenta.

Evidencias: Tour 360° publicado en línea.', 'realidad_virtual', 2026, 'varios', 'https://tour.panoee.net/69ca71cc70914647ee32a0bb'),
  ('la-dorada', 'Del átomo al bit: taller de escaneo e impresión 3D', 'Taller práctico en el que los estudiantes digitalizan objetos con un sensor Kinect, preparan el modelo y lo imprimen en 3D.', 'Taller práctico en el que los estudiantes digitalizan objetos con un sensor Kinect, preparan el modelo y lo imprimen en 3D.

Evidencias: Informe en PDF y registro fotográfico.', 'impresion_3d', 2025, 'secundaria', null),
  ('la-dorada', 'Explorando mi futuro con STEM', 'Taller de autoconocimiento y orientación vocacional. Con estaciones de impresión 3D, realidad virtual y dibujo digital, los estudiantes reconocen sus intereses y posibles rutas de estudio.', 'Taller de autoconocimiento y orientación vocacional. Con estaciones de impresión 3D, realidad virtual y dibujo digital, los estudiantes reconocen sus intereses y posibles rutas de estudio.

Evidencias: Informe en PDF y registro fotográfico.', 'otra', 2025, 'secundaria', null),
  ('la-dorada', 'Tecno Raíces Purnio (Ondas)', 'Los estudiantes de la vereda Purnio diseñan, construyen y programan un robot tipo OTTO que expresa emociones, como apoyo para reconocer y expresar lo que sienten.', 'Los estudiantes de la vereda Purnio diseñan, construyen y programan un robot tipo OTTO que expresa emociones, como apoyo para reconocer y expresar lo que sienten.

Evidencias: Evaluación del proyecto y registro fotográfico.', 'robotica', 2025, 'primaria', null),
  ('la-dorada', 'STEM CAMP 2025', 'Campamento de dos días en la I.E. Purnio con estaciones de robótica, programación, impresión 3D, videojuegos y realidad virtual. Los equipos presentan sus prototipos ante un jurado.', 'Campamento de dos días en la I.E. Purnio con estaciones de robótica, programación, impresión 3D, videojuegos y realidad virtual. Los equipos presentan sus prototipos ante un jurado.

Evidencias: Evaluación del proyecto y registro fotográfico.', 'robotica', 2025, 'varios', null),
  ('marquetalia', 'Interfaz musical con visión por computador', 'Sistema que genera sonidos musicales con los gestos de las manos captados por una cámara, para explorar la música y la tecnología de forma interactiva.', 'Sistema que genera sonidos musicales con los gestos de las manos captados por una cámara, para explorar la música y la tecnología de forma interactiva.

Evidencias: Video demostrativo.', 'programacion', 2026, 'secundaria', null),
  ('neira', 'Curso de robótica en alianza con el SENA', 'Curso de robótica educativa con el SENA: programación por bloques, armado de robots, sensores y seguidor de línea. Terminó con una sesión de cierre y retroalimentación.', 'Curso de robótica educativa con el SENA: programación por bloques, armado de robots, sensores y seguidor de línea. Terminó con una sesión de cierre y retroalimentación.

Evidencias: Registro de sesiones, asistencia y fotos.', 'robotica', 2025, 'secundaria', null),
  ('pacora', 'Efectos físicos del consumo de sustancias psicoactivas', 'Charlas de prevención en cuatro instituciones educativas del municipio, con grupos desde preescolar hasta grado 11.', 'Charlas de prevención en cuatro instituciones educativas del municipio, con grupos desde preescolar hasta grado 11.

Evidencias: Informe en PDF, asistencias y registro fotográfico por colegio y grado.', 'ciencias', 2025, 'varios', null),
  ('pacora', 'Aula STEM en el Foro Ambiental: fomentando el turismo en Pácora', 'Estación tecnológica en el Foro Ambiental con un tour virtual por los sitios turísticos de Pácora usando gafas de realidad virtual.', 'Estación tecnológica en el Foro Ambiental con un tour virtual por los sitios turísticos de Pácora usando gafas de realidad virtual.

Evidencias: Registro fotográfico.', 'realidad_virtual', 2026, 'comunidad', null),
  ('palestina', 'Cafetería escolar con Python', 'Página web hecha en Python por estudiantes de grado 11 para gestionar los pedidos de la cafetería escolar.', 'Página web hecha en Python por estudiantes de grado 11 para gestionar los pedidos de la cafetería escolar.

Evidencias: Código del programa, fotos y video de su funcionamiento.', 'programacion', 2026, 'secundaria', null),
  ('palestina', 'Sistema de riego para cultivos', 'Sistema de riego para la huerta escolar del grado 5 con micro:bit y sensores que miden la humedad del suelo y la temperatura.', 'Sistema de riego para la huerta escolar del grado 5 con micro:bit y sensores que miden la humedad del suelo y la temperatura.

Evidencias: Registro fotográfico y videos.', 'electronica', 2026, 'primaria', null),
  ('palestina', 'Producción audiovisual de Semana Santa', 'Los estudiantes del semillero editan el material grabado en Semana Santa y producen un video final para la comunidad.', 'Los estudiantes del semillero editan el material grabado en Semana Santa y producen un video final para la comunidad.

Evidencias: Video final y registro fotográfico.', 'diseno', 2026, 'secundaria', null),
  ('palestina', 'Diseño e impresión 3D de piezas para Semana Santa', 'El semillero diseña e imprime en 3D piezas para los eventos religiosos del municipio, en articulación con la parroquia.', 'El semillero diseña e imprime en 3D piezas para los eventos religiosos del municipio, en articulación con la parroquia.

Evidencias: Registro fotográfico.', 'impresion_3d', 2026, 'secundaria', null),
  ('palestina', 'Clasificadora de residuos por color', 'Prototipo construido por estudiantes del semillero que identifica el color de los residuos y los separa, hecho principalmente con materiales reciclables.', 'Prototipo construido por estudiantes del semillero que identifica el color de los residuos y los separa, hecho principalmente con materiales reciclables.

Evidencias: Registro fotográfico.', 'robotica', 2026, 'secundaria', null),
  ('palestina', 'Trípode casero para cámara 360°', 'Trípode construido con tubos de PVC para la cámara Insta360 del aula, diseñado y armado por el semillero.', 'Trípode construido con tubos de PVC para la cámara Insta360 del aula, diseñado y armado por el semillero.

Evidencias: Registro fotográfico.', 'diseno', 2026, 'secundaria', null),
  ('palestina', 'Robofútbol', 'Los estudiantes programan el robot mBot2 en mBlock para jugar y competir en robofútbol.', 'Los estudiantes programan el robot mBot2 en mBlock para jugar y competir en robofútbol.

Evidencias: Registro fotográfico.', 'robotica', 2026, 'secundaria', null),
  ('palestina', 'Robot seguidor de línea', 'Robot seguidor de línea diseñado y construido desde cero por el semillero para una competencia de robótica.', 'Robot seguidor de línea diseñado y construido desde cero por el semillero para una competencia de robótica.

Evidencias: Registro fotográfico.', 'robotica', 2026, 'secundaria', null),
  ('palestina', 'Sistema de monitoreo ambiental portátil (WRO, categoría Elementary)', 'Dispositivo compacto y de bajo costo que mide humedad, temperatura y otras condiciones del ambiente.', 'Dispositivo compacto y de bajo costo que mide humedad, temperatura y otras condiciones del ambiente.

Evidencias: Registro fotográfico.', 'electronica', 2026, 'primaria', null),
  ('palestina', 'Robot mBot2 para monitoreo de suelo (WRO, categoría Senior)', 'Sistema robótico basado en mBot2 que recorre el terreno y toma datos del suelo de forma automática.', 'Sistema robótico basado en mBot2 que recorre el terreno y toma datos del suelo de forma automática.

Evidencias: Registro fotográfico.', 'robotica', 2026, 'secundaria', null),
  ('palestina', 'Taller de realidad virtual y robótica mTiny con adultos mayores', 'Talleres de inclusión tecnológica para adultos mayores con gafas de realidad virtual, impresión 3D y el robot mTiny.', 'Talleres de inclusión tecnológica para adultos mayores con gafas de realidad virtual, impresión 3D y el robot mTiny.

Evidencias: Registro fotográfico y video.', 'realidad_virtual', 2026, 'comunidad', null),
  ('victoria', 'Arquitectos del sonido', 'Diseño e impresión 3D de boquillas para clarinete, trombón y tuba. Se probaron varios prototipos hasta lograr afinación y tocar escalas. Fue presentada como experiencia significativa en Caldas.', 'Diseño e impresión 3D de boquillas para clarinete, trombón y tuba. Se probaron varios prototipos hasta lograr afinación y tocar escalas. Fue presentada como experiencia significativa en Caldas.

Evidencias: Videos de las pruebas, registro fotográfico y ficha de experiencia significativa.', 'impresion_3d', 2026, 'secundaria', null),
  ('victoria', 'Cargador solar para celulares', 'Prototipo de cargador con panel solar y batería, diseñado y armado por los estudiantes.', 'Prototipo de cargador con panel solar y batería, diseñado y armado por los estudiantes.

Evidencias: Registro fotográfico.', 'electronica', 2026, 'secundaria', null),
  ('victoria', 'Moldes para chocolate de mesa', 'Diseño e impresión 3D de tres moldes de prueba para chocolate de mesa, a partir de una necesidad de los docentes de agroindustria de la I.E. San Pablo.', 'Diseño e impresión 3D de tres moldes de prueba para chocolate de mesa, a partir de una necesidad de los docentes de agroindustria de la I.E. San Pablo.

Evidencias: Video y registro fotográfico.', 'impresion_3d', 2026, 'secundaria', null),
  ('victoria', 'NutriActivos: emojis de alimentación saludable', 'Los estudiantes diseñan y elaboran emojis en 3D que representan emociones frente a los alimentos, como material para hablar de alimentación saludable.', 'Los estudiantes diseñan y elaboran emojis en 3D que representan emociones frente a los alimentos, como material para hablar de alimentación saludable.

Evidencias: Registro fotográfico.', 'diseno', 2026, 'secundaria', null)
) as v(slug, titulo, resumen, descripcion, area, anio, nivel, enlace)
join red.aulas a on a.slug = v.slug
where not exists (select 1 from red.proyectos p where p.aula_id = a.id and p.titulo = v.titulo);
