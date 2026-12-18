// Cifras del programa Aulas STEAM de Caldas (Estampilla Pro Universidad, Ordenanza 961 de 2023).
// Se actualizan a mano cuando salen informes nuevos. Si dos fuentes no coinciden, manda la más reciente.
//   - Tablero de seguimiento 2024–2026 de la Secretaría de Educación de Caldas (corte 25 nov 2026).
//   - Página Aula Caldas de la DAMA, UNAL Manizales (consultada en agosto de 2026).

export const META_AULAS = 26 // una por municipio de Caldas, sin contar Manizales

export const AULAS_POR_VIGENCIA: {
  vigencia: string
  aulas: number
  estado: "instalada" | "por instalar"
}[] = [
  { vigencia: "2024", aulas: 5, estado: "instalada" },
  { vigencia: "2025", aulas: 6, estado: "instalada" },
  { vigencia: "2026", aulas: 15, estado: "por instalar" },
]

export const AULAS_INSTALADAS = AULAS_POR_VIGENCIA.filter(
  (v) => v.estado === "instalada"
).reduce((s, v) => s + v.aulas, 0)
export const AVANCE_META =
  Math.round((AULAS_INSTALADAS / META_AULAS) * 1000) / 10 // 42,3 %

export type Cifra = {
  valor: number
  sufijo?: string
  texto: string
  detalle?: string
  fuente: "tablero" | "dama"
}

// Totales de las 11 aulas instaladas según el tablero (visitas al 25/11/2026, avances al 24/11/2026).
export const CIFRAS_IMPACTO: Cifra[] = [
  {
    valor: AULAS_INSTALADAS,
    texto: `aulas instaladas de ${META_AULAS}`,
    fuente: "tablero",
  },
  {
    valor: 769,
    texto: "visitas de colegios y grupos",
    detalle: "2025 y 2026",
    fuente: "tablero",
  },
  {
    valor: 13974,
    texto: "asistencias a las aulas",
    detalle: "Una persona puede contar varias veces",
    fuente: "tablero",
  },
  {
    valor: 311,
    texto: "sesiones de trabajo en proyectos",
    fuente: "tablero",
  },
  { valor: 6000, sufijo: "+", texto: "personas beneficiadas", fuente: "dama" },
  {
    valor: 75,
    sufijo: " %",
    texto: "de los líderes ven más motivación estudiantil",
    detalle: "Encuesta a 12 líderes, julio de 2026",
    fuente: "tablero",
  },
]

export const FUENTES = {
  tablero:
    "Tablero de seguimiento Aulas STEAM, Secretaría de Educación de Caldas (corte 25 nov. 2026)",
  dama: "Dirección Académica (DAMA), UNAL Manizales (agosto de 2026)",
} as const
