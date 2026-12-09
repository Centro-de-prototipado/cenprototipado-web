// Recolector del banco de convocatorias de la Red STEAM (función de Supabase, Deno).
// Fuentes: Minciencias, iNNpulsa y Fondo Emprender.
//
// Lee las páginas fuente, se queda con las convocatorias abiertas y las guarda en
// red.convocatorias (upsert por URL). La coordinación puede ocultarlas o editarlas.
// Lo llama pg_cron una vez al día y el botón «Actualizar ahora» de la coordinación.
// No pide sesión: solo lee fuentes fijas y tiene un freno de 20 minutos entre ejecuciones.

import { createClient } from "jsr:@supabase/supabase-js@2"

type Convocatoria = {
  titulo: string
  entidad: string
  descripcion: string | null
  url: string
  apertura: string | null
  cierre: string | null
  monto_texto: string | null
  fuente: string
  dirigido_a: string[]
  areas: string[]
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}

const MESES: Record<string, string> = {
  enero: "01", febrero: "02", marzo: "03", abril: "04", mayo: "05", junio: "06",
  julio: "07", agosto: "08", septiembre: "09", setiembre: "09", octubre: "10", noviembre: "11", diciembre: "12",
}

const AREAS: [string, RegExp][] = [
  ["ciencia", /cienci|investigaci|científic|cti\b|conocimiento/i],
  ["tecnologia", /tecnol|innovaci|desarrollo tecnol|i\+d/i],
  ["educacion", /educa|formaci|docente|estudiant|colegio|escuela|ondas|becas?\b/i],
  ["cultura", /cultur|arte|patrimonio|creativ/i],
  ["emprendimiento", /emprend|empresa|mipyme|productiv/i],
  ["tic", /\btic\b|digital|internet|conectividad|software|inteligencia artificial/i],
  ["ambiente", /ambient|clima|biodivers|energ|sostenib|agua/i],
  ["social", /social|comunidad|paz|víctima|territorio|apropiación/i],
]

const DIRIGIDO: [string, RegExp][] = [
  ["universidad", /universidad|instituciones de educación superior|\bies\b|grupos de investigación/i],
  ["colegio", /colegio|instituci[oó]n(es)? educativa|escuela|docentes?\b|ondas/i],
  ["municipio", /municip|alcald|entidades territoriales|departament|regal[ií]as/i],
  ["publica", /entidades? p[uú]blicas?/i],
  ["privada", /empresa|mipyme|sector privado|sector productivo/i],
  ["ong", /fundaci|organizaciones? (sociales|comunitarias|sin ánimo)|\bong\b|esal/i],
  ["persona", /j[oó]venes|investigador|estudiantes?|doctorad|maestr[ií]a|ciudadan/i],
]

const etiquetas = (texto: string, reglas: [string, RegExp][]) => reglas.filter(([, r]) => r.test(texto)).map(([k]) => k)

const limpiar = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ")
    .trim()

async function leer(url: string) {
  const r = await fetch(url, { headers: { "User-Agent": "RedSTEAMCaldas/1.0 (banco de convocatorias)" } })
  if (!r.ok) throw new Error(`${url} respondió ${r.status}`)
  const buf = await r.arrayBuffer()
  const tipo = r.headers.get("content-type") ?? ""
  const utf8 = /utf-?8/i.test(tipo)
  return new TextDecoder(utf8 ? "utf-8" : "iso-8859-1").decode(buf)
}

function fechaEs(texto: string | undefined): string | null {
  if (!texto) return null
  const m = texto.match(/(\d{1,2})\s+(?:de\s+)?([a-záéíóú]+)\s+(?:de\s+)?(\d{4})/i)
  if (!m) return null
  const mes = MESES[m[2].toLowerCase()]
  return mes ? `${m[3]}-${mes}-${m[1].padStart(2, "0")}` : null
}

/** MinCiencias: listado general y, para las más recientes, su página con estado y cierre. */
async function minciencias(): Promise<Convocatoria[]> {
  const base = "https://minciencias.gov.co"
  // Las 3 primeras páginas del listado (las convocatorias más recientes).
  const paginas = await Promise.all([0, 1, 2].map((n) => leer(`${base}/convocatorias/todas${n ? `?page=${n}` : ""}`).catch(() => "")))
  const filas = paginas
    .flatMap((html) => [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => m[1]))
    .filter((f) => f.includes("<td") && f.includes("views-field-title"))
  const salida: Convocatoria[] = []
  const hoy = new Date().toISOString().slice(0, 10)
  for (const fila of filas.slice(0, 30)) {
    const enlace = fila.match(/views-field-title[\s\S]*?<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/)
    if (!enlace) continue
    const url = enlace[1].startsWith("http") ? enlace[1] : `${base}${enlace[1]}`
    const titulo = limpiar(enlace[2]).slice(0, 300)
    const celda = (clase: string) => {
      const m = fila.match(new RegExp(`${clase}[^>]*>([\\s\\S]*?)</td>`))
      return m ? limpiar(m[1]) : ""
    }
    const descripcion = celda("views-field-body") || null
    const cuantia = celda("views-field-field-cuantia") || null
    const apertura = fila.match(/content="(\d{4}-\d{2}-\d{2})T/)?.[1] ?? null

    let cierre: string | null = null
    let abierta = true
    try {
      const detalle = limpiar(await leer(url))
      const estado = detalle.match(/(Abierta|Cerrada|En evaluaci[oó]n|Suspendida|Desierta)\s+Datos de la convocatoria/i)?.[1]
      if (estado) abierta = /abierta/i.test(estado)
      cierre = fechaEs(detalle.match(/Cierre[^0-9]{0,40}(\d{1,2}\s+(?:de\s+)?[a-záéíóú]+\s+(?:de\s+)?\d{4})/i)?.[1])
    } catch {
      // Si la página de detalle falla, se guarda con lo que dice el listado.
    }
    if (!abierta || (cierre && cierre < hoy)) continue
    const texto = `${titulo} ${descripcion ?? ""}`
    salida.push({
      titulo,
      entidad: "Minciencias",
      descripcion: descripcion?.slice(0, 3000) ?? null,
      url,
      apertura,
      cierre,
      monto_texto: cuantia?.slice(0, 160) ?? null,
      fuente: "minciencias",
      dirigido_a: etiquetas(texto, DIRIGIDO),
      areas: etiquetas(texto, AREAS),
    })
  }
  return salida
}

const decodificar = (s: string) =>
  limpiar(s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&#8211;/g, "–"))

/** iNNpulsa: publicaciones de la categoría «Convocatorias abiertas» de los últimos 4 meses (API de WordPress). */
async function innpulsa(): Promise<Convocatoria[]> {
  const desde = new Date(Date.now() - 120 * 86400000).toISOString().slice(0, 19)
  const r = await fetch(
    `https://www.innpulsacolombia.com/wp-json/wp/v2/posts?categories=162&per_page=20&after=${desde}&_fields=link,title,excerpt,date`,
    { headers: { "User-Agent": "RedSTEAMCaldas/1.0 (banco de convocatorias)" } }
  )
  if (!r.ok) throw new Error(`iNNpulsa respondió ${r.status}`)
  const posts = (await r.json()) as { link: string; date: string; title: { rendered: string }; excerpt?: { rendered: string } }[]
  return posts.map((p) => {
    const titulo = decodificar(p.title.rendered).slice(0, 300)
    const descripcion = p.excerpt ? decodificar(p.excerpt.rendered).slice(0, 3000) || null : null
    const texto = `${titulo} ${descripcion ?? ""}`
    return {
      titulo,
      entidad: "iNNpulsa Colombia",
      descripcion,
      url: p.link,
      apertura: p.date.slice(0, 10),
      cierre: null,
      monto_texto: null,
      fuente: "innpulsa",
      dirigido_a: [...new Set(["privada", ...etiquetas(texto, DIRIGIDO)])],
      areas: [...new Set(["emprendimiento", ...etiquetas(texto, AREAS)])],
    }
  })
}

/** Fondo Emprender (SENA): convocatorias vigentes del año en curso que no dicen «cerrada». */
async function fondoEmprender(): Promise<Convocatoria[]> {
  const base = "https://www.fondoemprender.com/SitePages/"
  const html = await leer(`${base}FondoEmprenderConvocatoriasVigentes.aspx`)
  const anio = new Date().getFullYear()
  const vistas = new Set<string>()
  const salida: Convocatoria[] = []
  for (const m of html.matchAll(/<a[^>]+href="([^"]*FondoEmprenderConv\d+?(\d{4})\.aspx)"[^>]*>([\s\S]{0,400}?)<\/a>/g)) {
    const url = m[1].startsWith("http") ? m[1] : `${base}${m[1]}`
    const titulo = decodificar(m[3]).slice(0, 300)
    if (Number(m[2]) < anio || vistas.has(url) || titulo.length < 10 || /cerrad/i.test(titulo)) continue
    vistas.add(url)
    // La página de cada convocatoria trae «Recursos Asignados», «Apertura» y «Cierre».
    let apertura: string | null = null
    let cierre: string | null = null
    let monto: string | null = null
    try {
      const detalle = limpiar(await leer(url))
      apertura = fechaEs(detalle.match(/Apertura:?\s*([^A-Z]{6,40}\d{4})/)?.[1])
      cierre = fechaEs(detalle.match(/Cierre:?\s*([^A-Z]{6,40}\d{4})/)?.[1])
      monto = detalle.match(/Recursos Asignados\s*(\$[\d.]+)/i)?.[1] ?? null
    } catch {
      // Sin detalle: se guarda con lo del listado.
    }
    if (cierre && cierre < new Date().toISOString().slice(0, 10)) continue
    salida.push({
      titulo,
      entidad: "Fondo Emprender (SENA)",
      descripcion: "Capital semilla para emprendimientos. Revisa en la página oficial a quién va dirigida.",
      url,
      apertura,
      cierre,
      monto_texto: monto ? `${monto} en total` : null,
      fuente: "fondo_emprender",
      dirigido_a: [...new Set(["persona", "privada", ...etiquetas(titulo, DIRIGIDO)])],
      areas: [...new Set(["emprendimiento", ...etiquetas(titulo, AREAS)])],
    })
  }
  return salida
}

const FUENTES: Record<string, () => Promise<Convocatoria[]>> = { minciencias, innpulsa, fondo_emprender: fondoEmprender }

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS })
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    db: { schema: "red" },
    auth: { persistSession: false },
  })
  const resumen: Record<string, string> = {}
  for (const [fuente, recoger] of Object.entries(FUENTES)) {
    const { data: previo } = await sb.from("recolector").select("ultima_ejecucion").eq("fuente", fuente).maybeSingle()
    if (previo && Date.now() - new Date(previo.ultima_ejecucion).getTime() < 20 * 60 * 1000) {
      resumen[fuente] = "Se actualizó hace menos de 20 minutos."
      continue
    }
    try {
      const lista = await recoger()
      if (lista.length) {
        const { error } = await sb.from("convocatorias").upsert(lista, { onConflict: "url", ignoreDuplicates: false })
        if (error) throw new Error(error.message)
      }
      resumen[fuente] = `${lista.length} convocatorias abiertas.`
    } catch (e) {
      resumen[fuente] = `Error: ${e instanceof Error ? e.message : String(e)}`.slice(0, 480)
    }
    await sb.from("recolector").upsert({ fuente, ultima_ejecucion: new Date().toISOString(), resultado: resumen[fuente] })
  }
  return new Response(JSON.stringify(resumen), { headers: { ...CORS, "Content-Type": "application/json" } })
})
