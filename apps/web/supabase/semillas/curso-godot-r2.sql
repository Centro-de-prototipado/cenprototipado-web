-- Cambia los enlaces de Drive de la lección 1 del curso de Godot por los archivos en R2.
update aprende.lecciones l
set contenido = replace(replace(l.contenido,
  '[Recursos del taller (assets_taller.zip)](https://drive.google.com/file/d/1e-fm_LiEAveNgFdOhv3-d-4Je3wPNrr3/view?usp=sharing)',
  '[Imágenes del juego: cofres, llave, letrero e insignia (assets_taller.zip)](https://pub-721a8c092fe74c0992f7ca298889f884.r2.dev/cursos/godot/assets_taller.zip)'),
  '[Paquete de gráficos top-down (top-down-reflections-2.zip)](https://drive.google.com/file/d/1DZ_8yOYFwnnI6dlTfbPLys0PMo6Xje9d/view?usp=drive_link)',
  '[Proyecto base de Godot con el personaje y el mundo (top-down-reflections-2.zip)](https://pub-721a8c092fe74c0992f7ca298889f884.r2.dev/cursos/godot/top-down-reflections-2.zip)')
from aprende.cursos c
where l.curso_id = c.id and c.slug = 'gamificacion-creativa-godot' and l.orden = 1;
