// Portafolio colaborativo (tabla red.proyectos). Se lee desde el navegador para que un
// proyecto aparezca en cuanto el gestor lo publica, sin volver a compilar el sitio.

export const AREAS = {
  robotica: "Robótica",
  impresion_3d: "Impresión 3D",
  electronica: "Electrónica",
  programacion: "Programación",
  realidad_virtual: "Realidad virtual",
  diseno: "Diseño",
  ciencias: "Ciencias",
  otra: "Otra",
} as const

export type Area = keyof typeof AREAS

export const NIVELES = {
  primaria: "Primaria",
  secundaria: "Secundaria",
  universidad: "Universidad",
  comunidad: "Comunidad",
  varios: "Varios niveles",
} as const

export type Nivel = keyof typeof NIVELES

export type Revision = "borrador" | "enviado" | "rechazado" | "aprobado"

export type ArchivoProyecto = { nombre: string; url: string }

export type Proyecto = {
  id: string
  aula_id: string
  titulo: string
  resumen: string
  descripcion: string | null
  area: Area
  anio: number | null
  participantes: string | null
  enlace: string | null
  portada_url: string | null
  publicado: boolean
  /** Estado de la revisión del Centro. */
  revision: Revision
  nota_revision: string | null
  enviado_at: string | null
  destacado: boolean
  galeria: string[]
  video_url: string | null
  archivos: ArchivoProyecto[]
  nivel: Nivel | null
  materiales: string[]
  created_at: string
  updated_at: string
  aula?: { nombre: string; slug: string; municipio: { nombre: string } | null } | null
}

export const COLUMNAS_PROYECTO =
  "id, aula_id, titulo, resumen, descripcion, area, anio, participantes, enlace, portada_url, publicado, revision, nota_revision, enviado_at, destacado, galeria, video_url, archivos, nivel, materiales, created_at, updated_at, aula:aulas(nombre, slug, municipio:municipios(nombre))"

/** Dirección de la página pública de un proyecto. */
export const urlProyecto = (id: string) => `/proyecto?id=${id}`

/** ID de YouTube a partir de cualquier enlace (watch, youtu.be, shorts, embed). */
export function idYoutube(url: string | null) {
  if (!url) return null
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/)
  return m ? m[1] : null
}

/** Texto y color del estado de un proyecto para el aula y el Centro. */
export function estadoProyecto(p: Pick<Proyecto, "publicado" | "revision">) {
  if (p.publicado) return { texto: "Publicado", clase: "text-emerald-700 dark:text-emerald-300" }
  if (p.revision === "enviado") return { texto: "En revisión del Centro", clase: "text-sky-700 dark:text-sky-300" }
  if (p.revision === "rechazado") return { texto: "Devuelto con comentarios", clase: "text-red-700 dark:text-red-300" }
  return { texto: "Borrador", clase: "text-amber-700 dark:text-amber-300" }
}
