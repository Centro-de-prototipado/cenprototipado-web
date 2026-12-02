-- Agrega los enlaces de descarga de los recursos al curso de Godot ya cargado.
-- Se puede ejecutar más de una vez sin duplicar el texto.

update aprende.lecciones l
set contenido = $md$## Descargar los recursos

Antes de empezar, descarga y descomprime estos dos archivos. Traen las imágenes del taller: el tileset del mundo, el personaje y los objetos del juego.

- [Imágenes del juego: cofres, llave, letrero e insignia (assets_taller.zip)](https://pub-721a8c092fe74c0992f7ca298889f884.r2.dev/cursos/godot/assets_taller.zip)
- [Proyecto base de Godot con el personaje y el mundo (top-down-reflections-2.zip)](https://pub-721a8c092fe74c0992f7ca298889f884.r2.dev/cursos/godot/top-down-reflections-2.zip)

Si no tienes el proyecto **Taller Godot**, crea uno nuevo en Godot y copia dentro las carpetas descomprimidas.

$md$ || l.contenido
from aprende.cursos c
where l.curso_id = c.id
  and c.slug = 'gamificacion-creativa-godot'
  and l.orden = 1
  and l.contenido not like '## Descargar los recursos%';

update aprende.cursos
set descripcion = descripcion || ' Los enlaces de descarga están en la primera lección.'
where slug = 'gamificacion-creativa-godot'
  and descripcion not like '%Los enlaces de descarga%';
