// Solicitudes de cotización de la Red: tipos de servicio, materiales y lectura de STL.
//
// El cotizador NO calcula precios: la solicitud llega al aula (o al Centro) y el aula
// responde por correo con el precio, o con la propuesta de convenio si aplica.

export type TipoServicio = "impresion3d" | "laser" | "cnc" | "electronica" | "escaneo"

export type Material = { id: string; nombre: string; nota?: string }

export type ServicioCotizable = {
  tipo: TipoServicio
  nombre: string
  /** Palabras con las que se reconoce en red.servicios (nombre del servicio del aula). */
  clave: RegExp
  descripcion: string
  /** Extensiones de archivo aceptadas. */
  archivos: string
  materiales: Material[]
  /** true: se piden medidas de la pieza (ancho, alto y, en 3D, fondo). */
  medidas: boolean
}

export const SERVICIOS_COTIZABLES: ServicioCotizable[] = [
  {
    tipo: "impresion3d",
    nombre: "Impresión 3D",
    clave: /impresi[oó]n 3d/i,
    descripcion: "Piezas en plástico a partir de un modelo 3D. Si subes un STL, leemos sus medidas.",
    archivos: ".stl,.obj,.3mf",
    materiales: [
      { id: "pla", nombre: "PLA", nota: "El más común. Rígido, para prototipos y maquetas." },
      { id: "petg", nombre: "PETG", nota: "Más resistente al golpe y al calor." },
      { id: "tpu", nombre: "TPU flexible", nota: "Flexible, tipo caucho. Consulta si el aula lo tiene." },
      { id: "nose", nombre: "No sé, que el aula me recomiende" },
    ],
    medidas: true,
  },
  {
    tipo: "laser",
    nombre: "Corte y grabado láser",
    clave: /l[aá]ser/i,
    descripcion: "Corte o grabado sobre láminas delgadas. Sube el dibujo en SVG, DXF o PDF.",
    archivos: ".svg,.dxf,.pdf,.ai,.png,.jpg",
    materiales: [
      { id: "mdf3", nombre: "MDF 3 mm" },
      { id: "carton", nombre: "Cartón paja o cartulina" },
      { id: "balso", nombre: "Madera balso" },
      { id: "propio", nombre: "Material propio (cuero, tela, madera…)", nota: "Algunos materiales solo se pueden grabar." },
      { id: "nose", nombre: "No sé, que el aula me recomiende" },
    ],
    medidas: true,
  },
  {
    tipo: "cnc",
    nombre: "Fresado CNC y circuitos impresos",
    clave: /cnc|fresado/i,
    descripcion: "Fresado de piezas planas y placas de circuito. Sube el diseño en DXF, SVG, Gerber o PDF.",
    archivos: ".dxf,.svg,.pdf,.zip,.gbr,.nc,.gcode",
    materiales: [
      { id: "pcb", nombre: "Baquelita para circuito" },
      { id: "mdf", nombre: "MDF 3 a 6 mm" },
      { id: "acrilico", nombre: "Acrílico 3 mm" },
      { id: "propio", nombre: "Material propio" },
      { id: "nose", nombre: "No sé, que el aula me recomiende" },
    ],
    medidas: true,
  },
  {
    tipo: "electronica",
    nombre: "Prototipado electrónico y soldadura",
    clave: /electr[oó]nic/i,
    descripcion: "Montaje y soldadura de circuitos, asesoría con Arduino y sensores. Cuéntale al aula qué necesitas.",
    archivos: ".pdf,.png,.jpg,.zip,.fzz,.ino",
    materiales: [],
    medidas: false,
  },
  {
    tipo: "escaneo",
    nombre: "Escaneo 3D",
    clave: /escaneo/i,
    descripcion: "Digitalización de objetos para obtener un modelo 3D. Describe el objeto y su tamaño.",
    archivos: ".png,.jpg,.pdf",
    materiales: [],
    medidas: false,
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
  correo: string | null
  servicios: TipoServicio[]
}

const TODOS: TipoServicio[] = SERVICIOS_COTIZABLES.map((s) => s.tipo)

/** Aulas a las que se puede pedir una cotización. El Centro recibe solicitudes de todo. */
export function aulasCotizables(
  aulas: {
    id: string
    slug: string
    nombre: string
    tipo: string
    whatsapp: string | null
    correo: string | null
    municipio: { nombre: string }
    servicios: { nombre: string }[]
  }[]
): AulaCotizable[] {
  return aulas
    .map((a) => ({
      id: a.id,
      slug: a.slug,
      nombre: a.nombre,
      municipio: a.municipio.nombre,
      whatsapp: a.whatsapp,
      correo: a.correo,
      servicios:
        a.tipo === "centro"
          ? TODOS
          : [...new Set(a.servicios.map((s) => tipoDeServicio(s.nombre)).filter((t): t is TipoServicio => t !== null))],
    }))
    .filter((a) => a.servicios.length > 0)
}
