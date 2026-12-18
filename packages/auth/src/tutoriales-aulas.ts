// Compartido por el sitio del Centro (/aprende/tutoriales) y la Red STEAM (perfil de cada aula).
// Tutoriales en video hechos por las aulas de la Red STEAM de Caldas.
// Son solo videos: no tienen guías ni evaluación, así que no dan insignia ni certificado
// (eso es de los cursos de /aprende/cursos). Los videos están en Cloudflare R2.

const R2 = "https://pub-721a8c092fe74c0992f7ca298889f884.r2.dev/tutoriales"

export type ParteTutorial = {
  titulo: string
  video: string
  poster: string
  duracion: string
}
export type TutorialAula = {
  id: string
  titulo: string
  aula: string
  aulaSlug: string
  descripcion: string
  partes: ParteTutorial[]
}

const parte = (
  clave: string,
  titulo: string,
  duracion: string
): ParteTutorial => ({
  titulo,
  video: `${R2}/${clave}.mp4`,
  poster: `${R2}/${clave}.jpg`,
  duracion,
})

export const TUTORIALES_AULAS: TutorialAula[] = [
  {
    id: "programacion-interaccion",
    titulo: "Programación e interacción en Realidad Virtual",
    aula: "Aula STEAM Aguadas",
    aulaSlug: "aguadas",
    descripcion:
      "C#, Unity, eventos, físicas y mecánicas para experiencias de Realidad Virtual.",
    partes: [parte("aguadas-programacion-interaccion", "Video", "8 min")],
  },
  {
    id: "ia-realidad-virtual",
    titulo: "Inteligencia Artificial + Realidad Virtual",
    aula: "Aula STEAM Marquetalia",
    aulaSlug: "marquetalia",
    descripcion:
      "De la idea al juego de Realidad Virtual en Unity con ayuda de la Inteligencia Artificial.",
    partes: [
      parte("marquetalia-ia-rv-1", "Parte 1", "19 min"),
      parte("marquetalia-ia-rv-2", "Parte 2", "12 min"),
    ],
  },
  {
    id: "openxr-unity",
    titulo: "Integración OpenXR e implementación en Unity",
    aula: "Aula STEAM Palestina",
    aulaSlug: "palestina",
    descripcion:
      "Videoguía para integrar OpenXR y montar un proyecto de Realidad Virtual en Unity.",
    partes: [
      parte("palestina-openxr-1", "Parte 1", "13 min"),
      parte("palestina-openxr-2", "Parte 2", "18 min"),
    ],
  },
  {
    id: "gamificacion",
    titulo: "Gamificación y diseño de juegos educativos",
    aula: "Aula STEAM Victoria",
    aulaSlug: "victoria",
    descripcion: "Cómo usar la gamificación para diseñar juegos que enseñen.",
    partes: [parte("victoria-gamificacion", "Video", "8 min")],
  },
]
