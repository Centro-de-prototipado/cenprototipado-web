// Cotizador de la Red: tipos de servicio, materiales y cálculo del precio estimado.
//
// Las tarifas son VALORES DE REFERENCIA (pesos colombianos) para orientar a quien cotiza.
// El precio final siempre lo confirma el aula. Para ajustarlas, cambia los números aquí.

export type TipoServicio = "impresion3d" | "laser" | "cnc" | "electronica" | "escaneo"

export type Material = {
  id: string
  nombre: string
  /** Impresión 3D: pesos por gramo. Láser y CNC: pesos por cm² de lámina. */
  precio: number
  /** Solo impresión 3D: densidad en g/cm³. */
  densidad?: number
  nota?: string
}

export type ServicioCotizable = {
  tipo: TipoServicio
  nombre: string
  /** Palabras con las que se reconoce en red.servicios (nombre del servicio del aula). */
  clave: RegExp
  descripcion: string
  /** Extensiones de archivo aceptadas. */
  archivos: string
  materiales: Material[]
  /** Pesos por hora de máquina. */
  horaMaquina: number
  /** false: no hay cálculo automático, el aula cotiza a partir de la descripción. */
  calcula: boolean
}

export const SERVICIOS_COTIZABLES: ServicioCotizable[] = [
  {
    tipo: "impresion3d",
    nombre: "Impresión 3D",
    clave: /impresi[oó]n 3d/i,
    descripcion: "Piezas en plástico a partir de un modelo 3D. Sube el archivo STL y calculamos el tamaño y el peso.",
    archivos: ".stl,.obj,.3mf",
    materiales: [
      { id: "pla", nombre: "PLA", precio: 150, densidad: 1.24, nota: "El más común. Rígido, para prototipos y maquetas." },
      { id: "petg", nombre: "PETG", precio: 190, densidad: 1.27, nota: "Más resistente al golpe y al calor." },
      { id: "tpu", nombre: "TPU flexible", precio: 300, densidad: 1.21, nota: "Flexible, tipo caucho. Consulta si el aula lo tiene." },
    ],
    horaMaquina: 2500,
    calcula: true,
  },
  {
    tipo: "laser",
    nombre: "Corte y grabado láser",
    clave: /l[aá]ser/i,
    descripcion: "Corte o grabado sobre láminas delgadas. Sube el dibujo en SVG, DXF o PDF.",
    archivos: ".svg,.dxf,.pdf,.ai,.png,.jpg",
    materiales: [
      { id: "mdf3", nombre: "MDF 3 mm", precio: 3, nota: "Corte y grabado." },
      { id: "carton", nombre: "Cartón paja o cartulina", precio: 1, nota: "Corte y grabado." },
      { id: "balso", nombre: "Madera balso", precio: 6, nota: "Corte y grabado." },
      { id: "cuero", nombre: "Cuero, tela o madera (traes el material)", precio: 0, nota: "Solo grabado." },
    ],
    horaMaquina: 20000,
    calcula: true,
  },
  {
    tipo: "cnc",
    nombre: "Fresado CNC y circuitos impresos",
    clave: /cnc|fresado/i,
    descripcion: "Fresado de piezas planas y placas de circuito. Sube el diseño en DXF, SVG, Gerber o PDF.",
    archivos: ".dxf,.svg,.pdf,.zip,.gbr,.nc,.gcode",
    materiales: [
      { id: "pcb", nombre: "Baquelita para circuito (una cara)", precio: 20 },
      { id: "mdf", nombre: "MDF 3 a 6 mm", precio: 4 },
      { id: "acrilico", nombre: "Acrílico 3 mm", precio: 12 },
      { id: "propio", nombre: "Material propio", precio: 0 },
    ],
    horaMaquina: 15000,
    calcula: true,
  },
  {
    tipo: "electronica",
    nombre: "Prototipado electrónico y soldadura",
    clave: /electr[oó]nic/i,
    descripcion: "Montaje y soldadura de circuitos, asesoría con Arduino y sensores. Cuéntale al aula qué necesitas.",
    archivos: ".pdf,.png,.jpg,.zip,.fzz,.ino",
    materiales: [],
    horaMaquina: 0,
    calcula: false,
  },
  {
    tipo: "escaneo",
    nombre: "Escaneo 3D",
    clave: /escaneo/i,
    descripcion: "Digitalización de objetos para obtener un modelo 3D. Describe el objeto y su tamaño.",
    archivos: ".png,.jpg,.pdf",
    materiales: [],
    horaMaquina: 0,
    calcula: false,
  },
]

export const servicioPorTipo = (t: TipoServicio) => SERVICIOS_COTIZABLES.find((s) => s.tipo === t)!

/** Tipo de servicio que corresponde a un servicio registrado por el aula. */
export function tipoDeServicio(nombre: string): TipoServicio | null {
  return SERVICIOS_COTIZABLES.find((s) => s.clave.test(nombre))?.tipo ?? null
}

/** Tamaño de trabajo de las máquinas de la dotación (mm). */
export const AREA_MAXIMA: Record<TipoServicio, { x: number; y: number; z?: number } | null> = {
  impresion3d: { x: 220, y: 220, z: 250 }, // Ender 3 V3 SE
  laser: { x: 300, y: 180 }, // CNC 3018 PRO con láser
  cnc: { x: 300, y: 180 },
  electronica: null,
  escaneo: null,
}

export type Entrada = {
  servicio: TipoServicio
  material: string
  /** mm */
  ancho: number
  alto: number
  fondo: number
  cantidad: number
  /** Impresión 3D: relleno 10–100 (%). */
  relleno: number
  /** Láser y CNC. */
  modo: "corte" | "grabado"
  /** Impresión 3D: volumen real del modelo en cm³ si se leyó del STL. */
  volumenCm3: number | null
}

export type Estimado = {
  min: number
  max: number
  horas: number
  detalle: string[]
  avisos: string[]
}

const redondear = (n: number) => Math.max(1000, Math.round(n / 500) * 500)

export function estimar(e: Entrada): Estimado | null {
  const s = servicioPorTipo(e.servicio)
  if (!s.calcula) return null
  const mat = s.materiales.find((m) => m.id === e.material) ?? s.materiales[0]
  const cant = Math.max(1, Math.floor(e.cantidad) || 1)
  const avisos: string[] = []
  const max = AREA_MAXIMA[e.servicio]
  if (max && (e.ancho > max.x || e.alto > max.y) && (e.alto > max.x || e.ancho > max.y))
    avisos.push(`La pieza supera el área de trabajo de la máquina (${max.x} × ${max.y} mm). Habría que dividirla en partes.`)
  if (max?.z && e.fondo > max.z) avisos.push(`La altura supera los ${max.z} mm que imprime la máquina.`)

  if (e.servicio === "impresion3d") {
    if (!e.ancho || !e.alto || !e.fondo) return null
    // Sin STL: suponemos que la pieza ocupa cerca de un tercio de su caja.
    const volumen = e.volumenCm3 ?? ((e.ancho * e.alto * e.fondo) / 1000) * 0.33
    const relleno = Math.min(100, Math.max(10, e.relleno)) / 100
    // Paredes y capas sólidas (~35 %) más el relleno interior.
    const gramos = volumen * (mat.densidad ?? 1.24) * (0.35 + 0.65 * relleno)
    const horas = Math.max(0.5, gramos / 11) // ~11 g por hora en una Ender 3
    const unidad = gramos * mat.precio + horas * s.horaMaquina
    return {
      min: redondear(unidad * cant * 0.85),
      max: redondear(unidad * cant * 1.25),
      horas: Math.round(horas * cant * 10) / 10,
      detalle: [
        `${Math.round(gramos)} g de ${mat.nombre} por pieza`,
        `${horas.toFixed(1)} h de impresión por pieza`,
        e.volumenCm3 ? `Volumen leído del archivo: ${e.volumenCm3.toFixed(1)} cm³` : "Volumen aproximado (sin archivo STL)",
      ],
      avisos,
    }
  }

  // Láser y CNC: por área de lámina y tiempo de máquina.
  if (!e.ancho || !e.alto) return null
  const areaCm2 = (e.ancho * e.alto) / 100
  const cmPorMin = e.servicio === "laser" ? (e.modo === "grabado" ? 6 : 15) : 4
  const minutos = Math.max(5, areaCm2 / cmPorMin)
  const horas = minutos / 60
  const unidad = areaCm2 * mat.precio + horas * s.horaMaquina
  if (e.servicio === "laser" && mat.id === "cuero" && e.modo === "corte")
    avisos.push("Ese material solo se puede grabar con el láser de las aulas.")
  return {
    min: redondear(unidad * cant * 0.8),
    max: redondear(unidad * cant * 1.3),
    horas: Math.round(horas * cant * 10) / 10,
    detalle: [
      `${Math.round(areaCm2)} cm² de ${mat.nombre} por pieza`,
      `${Math.round(minutos)} min de máquina por pieza`,
    ],
    avisos,
  }
}

export const pesos = (n: number) => `$${Math.round(n).toLocaleString("es-CO")}`

export type MedidasStl = { ancho: number; alto: number; fondo: number; volumenCm3: number }

/** Lee un STL (binario o ASCII) y devuelve su caja (mm) y su volumen (cm³). */
export function leerStl(buffer: ArrayBuffer): MedidasStl | null {
  const vista = new DataView(buffer)
  const triangulos: number[][] = []
  const binario = buffer.byteLength >= 84 && 84 + vista.getUint32(80, true) * 50 === buffer.byteLength
  if (binario) {
    const n = vista.getUint32(80, true)
    for (let i = 0; i < n; i++) {
      const o = 84 + i * 50 + 12
      const t: number[] = []
      for (let k = 0; k < 9; k++) t.push(vista.getFloat32(o + k * 4, true))
      triangulos.push(t)
    }
  } else {
    const texto = new TextDecoder().decode(buffer)
    const v = [...texto.matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)].map((m) => [Number(m[1]), Number(m[2]), Number(m[3])])
    for (let i = 0; i + 2 < v.length; i += 3) triangulos.push([...v[i], ...v[i + 1], ...v[i + 2]])
  }
  if (!triangulos.length) return null
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  let vol = 0
  for (const t of triangulos) {
    for (let k = 0; k < 9; k++) {
      const eje = k % 3
      if (t[k] < min[eje]) min[eje] = t[k]
      if (t[k] > max[eje]) max[eje] = t[k]
    }
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = t
    vol += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6
  }
  const medida = (i: number) => Math.round((max[i] - min[i]) * 10) / 10
  if (![0, 1, 2].every((i) => Number.isFinite(medida(i)))) return null
  return { ancho: medida(0), alto: medida(1), fondo: medida(2), volumenCm3: Math.abs(vol) / 1000 }
}

export type AulaCotizable = {
  id: string
  slug: string
  nombre: string
  municipio: string
  whatsapp: string | null
  servicios: TipoServicio[]
}

/** Convierte las aulas del catálogo al formato del cotizador. */
export function aulasCotizables(
  aulas: { id: string; slug: string; nombre: string; whatsapp: string | null; municipio: { nombre: string }; servicios: { nombre: string }[] }[]
): AulaCotizable[] {
  return aulas
    .map((a) => ({
      id: a.id,
      slug: a.slug,
      nombre: a.nombre,
      municipio: a.municipio.nombre,
      whatsapp: a.whatsapp,
      servicios: [...new Set(a.servicios.map((s) => tipoDeServicio(s.nombre)).filter((t): t is TipoServicio => t !== null))],
    }))
    .filter((a) => a.servicios.length > 0)
}
