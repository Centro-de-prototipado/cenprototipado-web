import {
  AtomIcon,
  BookOpenIcon,
  BotIcon,
  BoxIcon,
  CodeIcon,
  CogIcon,
  CpuIcon,
  FlaskConicalIcon,
  GlassesIcon,
  GraduationCapIcon,
  LightbulbIcon,
  PaintbrushIcon,
  RocketIcon,
  RulerIcon,
  UsersIcon,
  ZapIcon,
  type LucideIcon,
} from "lucide-react"
import { estiloCompleto, type Icono } from "@/lib/aprende/estilo"

// Insignia del Centro: hexágono con el color y el ícono de cada charla o curso. El título se
// ajusta solo (tamaño y líneas) para no salirse del marco. SVG puro: sirve en el servidor y
// en el navegador, y se ve igual en tema claro y oscuro.

const ICONO: Record<Icono, LucideIcon> = {
  engranaje: CogIcon,
  cubo: BoxIcon,
  robot: BotIcon,
  chip: CpuIcon,
  codigo: CodeIcon,
  gafas: GlassesIcon,
  foco: LightbulbIcon,
  cohete: RocketIcon,
  pincel: PaintbrushIcon,
  atomo: AtomIcon,
  matraz: FlaskConicalIcon,
  libro: BookOpenIcon,
  rayo: ZapIcon,
  regla: RulerIcon,
  personas: UsersIcon,
  birrete: GraduationCapIcon,
}

const ANCHO_TITULO = 208 // ancho objetivo del título (el marco interior mide unos 250)
const ANCHO_LETRA = 0.6 // ancho medio de una mayúscula en negrita, en «em»
const LIMITE = 228 // tope de seguridad: si una línea podría pasarlo, se comprime

/** Reparte el texto en líneas de hasta `max` caracteres (parte palabras demasiado largas). */
function repartir(texto: string, max: number) {
  const lineas: string[] = []
  let actual = ""
  for (let palabra of texto.split(/\s+/).filter(Boolean)) {
    while (palabra.length > max) {
      if (actual) {
        lineas.push(actual)
        actual = ""
      }
      lineas.push(palabra.slice(0, max - 1) + "-")
      palabra = palabra.slice(max - 1)
    }
    const prueba = actual ? `${actual} ${palabra}` : palabra
    if (prueba.length > max) {
      lineas.push(actual)
      actual = palabra
    } else actual = prueba
  }
  if (actual) lineas.push(actual)
  return lineas
}

/** Elige el tamaño de letra más grande con el que el título cabe en 3 líneas sin partir
 *  palabras; solo si ni con la letra más pequeña se puede, parte la palabra larga. */
function ajustar(texto: string) {
  const masLarga = Math.max(...texto.split(/\s+/).map((p) => p.length))
  for (const tam of [24, 22, 20, 18, 16.5, 15, 13.5, 12]) {
    const max = Math.floor(ANCHO_TITULO / (tam * ANCHO_LETRA))
    if (masLarga > max) continue
    const lineas = repartir(texto, max)
    if (lineas.length <= 3) return { tam, lineas }
  }
  for (const tam of [16.5, 15, 13.5, 12]) {
    const lineas = repartir(
      texto,
      Math.floor(ANCHO_TITULO / (tam * ANCHO_LETRA))
    )
    if (lineas.length <= 3) return { tam, lineas }
  }
  const tam = 12
  const lineas = repartir(texto, Math.floor(ANCHO_TITULO / (tam * ANCHO_LETRA)))
  return {
    tam,
    lineas: [
      ...lineas.slice(0, 2),
      lineas.slice(2).join(" ").slice(0, 22) + "…",
    ],
  }
}

/** Ancho holgado de una línea (letras anchas como M o W); si pasa del tope, se comprime. */
const ancho = (s: string, tam: number) => s.length * tam * 0.68

export function Insignia({
  titulo,
  tipo,
  horas,
  estilo,
  className,
}: {
  titulo: string
  tipo: "charla" | "curso"
  horas: number
  estilo?: unknown
  className?: string
}) {
  const e = estiloCompleto(estilo)
  const p = e.paleta
  const Icono = ICONO[e.icono]
  const { tam, lineas } = ajustar((e.titulo_insignia ?? titulo).toUpperCase())
  const alto = tam * 1.12
  const y0 = 176 - ((lineas.length - 1) * alto) / 2 + tam * 0.35
  const id = `ins-${e.color}`
  const pie = `${tipo === "curso" ? "CURSO" : "CHARLA"} · ${Number(horas).toLocaleString("es-CO")} H`

  return (
    <svg
      viewBox="0 0 320 360"
      role="img"
      aria-label={`Insignia: ${titulo}`}
      className={className}
    >
      <defs>
        <linearGradient id={`${id}-fondo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.fondo} />
          <stop offset="1" stopColor="#050b14" />
        </linearGradient>
        <linearGradient id={`${id}-borde`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={p.claro} />
          <stop offset="0.55" stopColor={p.principal} />
          <stop offset="1" stopColor={p.principal} />
        </linearGradient>
      </defs>

      {/* Marco: borde de color, interior oscuro y línea punteada */}
      <polygon
        points="160,6 310,92 310,268 160,354 10,268 10,92"
        fill={`url(#${id}-borde)`}
      />
      <polygon
        points="160,20 296,99 296,261 160,340 24,261 24,99"
        fill={`url(#${id}-fondo)`}
      />
      <polygon
        points="160,32 285,105 285,255 160,328 35,255 35,105"
        fill="none"
        stroke={p.claro}
        strokeOpacity="0.35"
        strokeDasharray="3 5"
      />

      {/* Ícono */}
      <circle
        cx="160"
        cy="92"
        r="31"
        fill={p.fondo}
        stroke={p.principal}
        strokeWidth="2.5"
      />
      <Icono
        x={144}
        y={76}
        width={32}
        height={32}
        color={p.claro}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      {/* Título (ajustado al espacio) */}
      {lineas.map((l, i) => {
        const w = ancho(l, tam)
        return (
          <text
            key={i}
            x="160"
            y={y0 + i * alto}
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="system-ui, 'Segoe UI', sans-serif"
            fontWeight="800"
            fontSize={tam}
            {...(w > LIMITE
              ? {
                  textLength: LIMITE,
                  lengthAdjust: "spacingAndGlyphs" as const,
                }
              : {})}
          >
            {l}
          </text>
        )
      })}

      {/* Emisor */}
      <line
        x1="122"
        y1="222"
        x2="198"
        y2="222"
        stroke={p.principal}
        strokeOpacity="0.8"
      />
      <text
        x="160"
        y="240"
        textAnchor="middle"
        fill={p.claro}
        fontFamily="ui-monospace, Menlo, Consolas, monospace"
        fontSize="10.5"
        letterSpacing="1.6"
      >
        CENTRO DE PROTOTIPADO
      </text>
      <text
        x="160"
        y="254"
        textAnchor="middle"
        fill="#94a3b8"
        fontFamily="ui-monospace, Menlo, Consolas, monospace"
        fontSize="9"
        letterSpacing="1.4"
      >
        UNAL · MANIZALES
      </text>

      {/* Cinta: tipo y horas */}
      <rect x="100" y="266" width="120" height="28" fill={p.principal} />
      <text
        x="160"
        y="285"
        textAnchor="middle"
        fill="#0b1220"
        fontFamily="system-ui, 'Segoe UI', sans-serif"
        fontWeight="800"
        fontSize="11.5"
        letterSpacing="0.8"
        {...(ancho(pie, 11.5) > 108
          ? { textLength: 108, lengthAdjust: "spacingAndGlyphs" as const }
          : {})}
      >
        {pie}
      </text>
    </svg>
  )
}
