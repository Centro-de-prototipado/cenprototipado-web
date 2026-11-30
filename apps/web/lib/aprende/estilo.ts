// Estilo de la insignia y el certificado de cada charla o curso (columna `estilo` jsonb).
// Todo es opcional: si falta, se usa el estilo del Centro (cian, ícono de engranaje).

export const COLORES = {
  cian: {
    nombre: "Cian",
    principal: "#06b6d4",
    claro: "#67e8f9",
    fondo: "#082f3a",
    pdf: "#0891b2",
  },
  azul: {
    nombre: "Azul",
    principal: "#3b82f6",
    claro: "#93c5fd",
    fondo: "#0c1e3d",
    pdf: "#1d4ed8",
  },
  violeta: {
    nombre: "Violeta",
    principal: "#8b5cf6",
    claro: "#c4b5fd",
    fondo: "#1e1240",
    pdf: "#6d28d9",
  },
  rosa: {
    nombre: "Rosa",
    principal: "#ec4899",
    claro: "#f9a8d4",
    fondo: "#3a0d26",
    pdf: "#be185d",
  },
  naranja: {
    nombre: "Naranja",
    principal: "#f97316",
    claro: "#fdba74",
    fondo: "#3a1a08",
    pdf: "#c2410c",
  },
  ambar: {
    nombre: "Ámbar",
    principal: "#f59e0b",
    claro: "#fcd34d",
    fondo: "#3a2a06",
    pdf: "#b45309",
  },
  esmeralda: {
    nombre: "Esmeralda",
    principal: "#10b981",
    claro: "#6ee7b7",
    fondo: "#06291f",
    pdf: "#047857",
  },
  rojo: {
    nombre: "Rojo",
    principal: "#ef4444",
    claro: "#fca5a5",
    fondo: "#3a0b0b",
    pdf: "#b91c1c",
  },
} as const

export type Color = keyof typeof COLORES

export const ICONOS = {
  engranaje: "Engranaje",
  cubo: "Impresión 3D",
  robot: "Robótica",
  chip: "Electrónica",
  codigo: "Programación",
  gafas: "Realidad virtual",
  foco: "Ideas",
  cohete: "Emprendimiento",
  pincel: "Diseño",
  atomo: "Ciencia",
  matraz: "Laboratorio",
  libro: "Docencia",
  rayo: "Corte láser",
  regla: "Fabricación",
  personas: "Comunidad",
  birrete: "Formación",
} as const

export type Icono = keyof typeof ICONOS

export type Estilo = {
  color?: Color
  icono?: Icono
  /** Texto corto para la insignia (si el título es largo). */
  titulo_insignia?: string
  /** Quién firma el certificado. */
  firmante?: string
  cargo?: string
  /** Frase adicional que aparece en el certificado. */
  mensaje?: string
}

/** Estilo con valores por defecto aplicados y campos inválidos descartados. */
export function estiloCompleto(e: unknown) {
  const s = (e && typeof e === "object" ? e : {}) as Estilo
  const color: Color = s.color && s.color in COLORES ? s.color : "cian"
  const icono: Icono = s.icono && s.icono in ICONOS ? s.icono : "engranaje"
  const texto = (v: unknown, max: number) =>
    typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined
  return {
    color,
    icono,
    paleta: COLORES[color],
    titulo_insignia: texto(s.titulo_insignia, 48),
    firmante: texto(s.firmante, 80) ?? "Coordinación",
    cargo: texto(s.cargo, 100) ?? "Centro de Prototipado · UNAL Manizales",
    mensaje: texto(s.mensaje, 220),
  }
}
