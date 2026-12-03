import { randomUUID } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"
import { createClient } from "@supabase/supabase-js"
import {
  SUPABASE_CLAVE_PUBLICA,
  SUPABASE_URL_PUBLICA,
} from "@cen/auth/proyecto"
import { configR2, urlPublica, urlSubida } from "@/lib/r2"

// Subida de archivos a Cloudflare R2. Coordinación o gestores de aula (roles de red.miembros).
// La carpeta «cotizaciones» la usa cualquier persona con sesión (archivos del cotizador, 50 MB).
//
//   POST /api/archivos  { nombre, tipo, tamano, carpeta }
//   Authorization: Bearer <token de sesión de Supabase>
//
// Responde { subida, url }: el navegador hace PUT del archivo a `subida` y guarda `url`.

const CARPETAS = new Set(["cursos", "charlas", "aulas", "proyectos", "cotizaciones"])
const MAX_BYTES = 1024 * 1024 * 1024
const MAX_COTIZACION = 50 * 1024 * 1024

const sinTildes = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

function nombreSeguro(nombre: string) {
  const punto = nombre.lastIndexOf(".")
  const base = punto > 0 ? nombre.slice(0, punto) : nombre
  const ext = punto > 0 ? nombre.slice(punto + 1) : ""
  const limpio = (s: string) =>
    sinTildes(s)
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
  const b = limpio(base).slice(0, 60) || "archivo"
  const e = limpio(ext).slice(0, 10)
  return e ? `${b}.${e}` : b
}

// La Red STEAM (otro dominio) también sube archivos aquí.
const ORIGENES = new Set([
  process.env.NEXT_PUBLIC_RED_STEAM_URL?.replace(/\/+$/, ""),
  "https://red-steam-caldas.pages.dev",
  "http://localhost:3001",
])

function conCors(request: NextRequest, res: NextResponse) {
  const origen = request.headers.get("origin")
  if (origen && ORIGENES.has(origen)) {
    res.headers.set("Access-Control-Allow-Origin", origen)
    res.headers.set("Vary", "Origin")
  }
  return res
}

export function OPTIONS(request: NextRequest) {
  const res = conCors(request, new NextResponse(null, { status: 204 }))
  res.headers.set("Access-Control-Allow-Methods", "POST, OPTIONS")
  res.headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type")
  res.headers.set("Access-Control-Max-Age", "86400")
  return res
}

export async function POST(request: NextRequest) {
  return conCors(request, await manejar(request))
}

async function manejar(request: NextRequest) {
  const cfg = configR2()
  if (!cfg)
    return NextResponse.json(
      { error: "La subida de archivos aún no está configurada." },
      { status: 503 }
    )

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "")
  if (!token)
    return NextResponse.json({ error: "Inicia sesión." }, { status: 401 })

  const sb = createClient(SUPABASE_URL_PUBLICA, SUPABASE_CLAVE_PUBLICA, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const cuerpo = (await request.json().catch(() => null)) as {
    nombre?: unknown
    tipo?: unknown
    tamano?: unknown
    carpeta?: unknown
  } | null
  const nombre = typeof cuerpo?.nombre === "string" ? cuerpo.nombre : ""
  const carpeta = typeof cuerpo?.carpeta === "string" ? cuerpo.carpeta : ""
  const tamano = typeof cuerpo?.tamano === "number" ? cuerpo.tamano : 0
  if (!nombre || !CARPETAS.has(carpeta))
    return NextResponse.json({ error: "Datos incompletos." }, { status: 400 })

  if (carpeta === "cotizaciones") {
    const { data: usuario } = await sb.auth.getUser(token)
    if (!usuario.user)
      return NextResponse.json({ error: "Inicia sesión." }, { status: 401 })
    if (tamano <= 0 || tamano > MAX_COTIZACION)
      return NextResponse.json(
        { error: "El archivo debe pesar menos de 50 MB." },
        { status: 400 }
      )
    return NextResponse.json(firmar(cfg, carpeta, nombre))
  }

  const { data: esCoordinador } = await sb.schema("red").rpc("es_coordinador")
  if (esCoordinador !== true) {
    // Gestores de aula: pueden subir los archivos de sus cursos y proyectos.
    const { count } = await sb
      .schema("red")
      .from("miembros")
      .select("id", { count: "exact", head: true })
      .eq("rol", "gestor")
    if (!count)
      return NextResponse.json(
        {
          error:
            "Solo la coordinación o los gestores de aula pueden subir archivos.",
        },
        { status: 403 }
      )
  }

  if (tamano <= 0 || tamano > MAX_BYTES)
    return NextResponse.json(
      { error: "El archivo debe pesar menos de 1 GB." },
      { status: 400 }
    )

  return NextResponse.json(firmar(cfg, carpeta, nombre))
}

function firmar(
  cfg: NonNullable<ReturnType<typeof configR2>>,
  carpeta: string,
  nombre: string
) {
  const mes = new Date().toISOString().slice(0, 7)
  // Cotizaciones: nombre largo al azar para que el enlace no se pueda adivinar.
  const azar = carpeta === "cotizaciones" ? randomUUID() : randomUUID().slice(0, 8)
  const clave = `${carpeta}/${mes}/${azar}-${nombreSeguro(nombre)}`
  return { subida: urlSubida(cfg, clave), url: urlPublica(cfg, clave) }
}
