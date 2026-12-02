import { createClient } from "@supabase/supabase-js"
import {
  SUPABASE_CLAVE_PUBLICA,
  SUPABASE_URL_PUBLICA,
} from "@cen/auth/proyecto"
import type { Curso } from "@/lib/aprende/cursos"

// Lecturas públicas (servidor, sin sesión) de los cursos publicados.

function cliente() {
  return createClient(SUPABASE_URL_PUBLICA, SUPABASE_CLAVE_PUBLICA, {
    db: { schema: "aprende" },
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export type Tema = {
  orden: number
  titulo: string
  tipo: "video" | "texto" | "enlace"
  minutos: number | null
}

const CAMPOS =
  "id, slug, titulo, resumen, descripcion, horas, nivel, nota_minima, publicado, estilo, ofrecido_por, created_at"

export async function cursosPublicados(): Promise<Curso[]> {
  const { data, error } = await cliente()
    .from("cursos")
    .select(CAMPOS)
    .eq("publicado", true)
    .order("created_at", { ascending: false })
  if (error) throw new Error(`No se pudieron leer los cursos: ${error.message}`)
  return (data as Curso[]) ?? []
}

export async function cursoPorSlug(
  slug: string
): Promise<{ curso: Curso; temario: Tema[] } | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null
  const sb = cliente()
  const { data, error } = await sb
    .from("cursos")
    .select(CAMPOS)
    .eq("slug", slug)
    .eq("publicado", true)
    .maybeSingle()
  if (error) throw new Error(`No se pudo leer el curso: ${error.message}`)
  if (!data) return null
  const { data: temario } = await sb.rpc("temario", { p_curso: data.id })
  return { curso: data as Curso, temario: (temario as Tema[]) ?? [] }
}

export type InsigniaPublica = {
  nombre: string
  codigo: string
  tipo: "charla" | "curso"
  titulo: string
  horas: number
  fecha: string
  estilo: unknown
}

/** Insignias de una persona que activó su perfil público (vacío si no lo hizo). */
export async function perfilPublico(
  userId: string
): Promise<InsigniaPublica[]> {
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return []
  const { data, error } = await cliente().rpc("perfil_publico", {
    p_user: userId,
  })
  if (error) throw new Error(`No se pudo leer el perfil: ${error.message}`)
  return (data as InsigniaPublica[]) ?? []
}
