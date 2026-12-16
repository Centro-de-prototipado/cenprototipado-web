-- Videos de los proyectos de las aulas (bajados del Drive, comprimidos y subidos al bucket R2 red-steam).

update red.proyectos p
set video_url = v.url
from (values
  ('Aguadas 360 VR: recorrido turístico e histórico inmersivo', 'https://pub-721a8c092fe74c0992f7ca298889f884.r2.dev/proyectos/videos/aguadas-360-vr.mp4'),
  ('Interfaz musical con visión por computador', 'https://pub-721a8c092fe74c0992f7ca298889f884.r2.dev/proyectos/videos/marquetalia-musica.mp4'),
  ('Producción audiovisual de Semana Santa', 'https://pub-721a8c092fe74c0992f7ca298889f884.r2.dev/proyectos/videos/palestina-audiovisual.mp4'),
  ('Cafetería escolar con Python', 'https://pub-721a8c092fe74c0992f7ca298889f884.r2.dev/proyectos/videos/palestina-cafeteria.mp4'),
  ('Taller de realidad virtual y robótica mTiny con adultos mayores', 'https://pub-721a8c092fe74c0992f7ca298889f884.r2.dev/proyectos/videos/palestina-rv-adultos.mp4'),
  ('Arquitectos del sonido', 'https://pub-721a8c092fe74c0992f7ca298889f884.r2.dev/proyectos/videos/victoria-arquitectos.mp4'),
  ('Moldes para chocolate de mesa', 'https://pub-721a8c092fe74c0992f7ca298889f884.r2.dev/proyectos/videos/victoria-molde.mp4')
) as v(titulo, url)
where p.titulo = v.titulo;
