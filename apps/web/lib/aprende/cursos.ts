import type { Estilo } from "@/lib/aprende/estilo"

// Cursos virtuales del Centro (esquema `aprende`).

export const NIVELES = {
  basico: "Básico",
  intermedio: "Intermedio",
  avanzado: "Avanzado",
} as const

export type Curso = {
  id: string
  slug: string
  titulo: string
  resumen: string
  descripcion: string | null
  horas: number
  nivel: keyof typeof NIVELES
  nota_minima: number
  publicado: boolean
  estilo: Estilo
  /** Aula de la Red que ofrece el curso (null = el Centro). */
  aula_id: string | null
  ofrecido_por: string | null
  revision: "borrador" | "enviado" | "rechazado" | "aprobado"
  nota_revision: string | null
  enviado_at: string | null
  created_at: string
  inscripciones?: { count: number }[]
}

export type Leccion = {
  id: string
  curso_id: string
  orden: number
  titulo: string
  tipo: "video" | "texto" | "enlace"
  contenido: string | null
  url: string | null
  minutos: number | null
}

export type Pregunta = {
  id: string
  curso_id: string
  orden: number
  enunciado: string
  opciones: string[]
  correcta: number
}

/** «Robótica con Arduino» → «robotica-con-arduino». */
export function slugDe(texto: string) {
  return (
    texto
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 70) || "curso"
  )
}

/** ID de YouTube a partir de cualquier enlace (watch, youtu.be, shorts, embed). */
export function idYoutube(url: string | null) {
  if (!url) return null
  const m = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/
  )
  return m ? m[1] : null
}

/** ¿El enlace es un archivo de video (subido a R2 o directo .mp4/.webm/.mov)? */
export function esArchivoVideo(url: string | null) {
  if (!url) return false
  return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url)
}
