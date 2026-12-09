// Banco de convocatorias: etiquetas de los filtros (mismas claves que red.convocatorias).

export const DIRIGIDO_A = {
  publica: "Entidades públicas",
  privada: "Empresas",
  municipio: "Municipios y gobernaciones",
  colegio: "Colegios y docentes",
  universidad: "Universidades",
  aula: "Aulas STEAM",
  persona: "Personas (jóvenes, investigadores)",
  ong: "Fundaciones y organizaciones",
} as const

export const AREAS_CONVOCATORIA = {
  ciencia: "Ciencia e investigación",
  tecnologia: "Tecnología e innovación",
  educacion: "Educación",
  cultura: "Cultura",
  emprendimiento: "Emprendimiento",
  tic: "TIC y digital",
  ambiente: "Ambiente y energía",
  social: "Social y comunidad",
} as const

export type DirigidoA = keyof typeof DIRIGIDO_A
export type AreaConvocatoria = keyof typeof AREAS_CONVOCATORIA

export type Convocatoria = {
  id: string
  titulo: string
  entidad: string
  descripcion: string | null
  url: string
  dirigido_a: DirigidoA[]
  areas: AreaConvocatoria[]
  apertura: string | null
  cierre: string | null
  monto: number | null
  monto_texto: string | null
  fuente: string
  oculta: boolean
  created_at: string
}

export const COLUMNAS_CONVOCATORIA =
  "id, titulo, entidad, descripcion, url, dirigido_a, areas, apertura, cierre, monto, monto_texto, fuente, oculta, created_at"

export const hoyISO = () => new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10)

export function diasParaCierre(cierre: string | null) {
  if (!cierre) return null
  return Math.round((new Date(`${cierre}T00:00:00`).getTime() - new Date(`${hoyISO()}T00:00:00`).getTime()) / 86400000)
}

export const fechaLarga = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" })

export const URL_RECOLECTOR = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/convocatorias`
