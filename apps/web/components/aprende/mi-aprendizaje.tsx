"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { CopyIcon, ExternalLinkIcon } from "lucide-react"
import { Aviso, mensajeError, useSupabase } from "@cen/auth"

type Inscripcion = {
  cursos: {
    id: string
    titulo: string
    slug: string
    lecciones: { id: string }[]
  } | null
}
type Fila = {
  id: string
  titulo: string
  slug: string
  total: number
  hechas: number
}

/** Cursos en los que la persona está inscrita, con su avance. */
export function MiAprendizaje({ userId }: { userId: string }) {
  const sb = useSupabase()
  const aprende = useMemo(() => sb.schema("aprende"), [sb])
  const [filas, setFilas] = useState<{ para: string; lista: Fila[] } | null>(
    null
  )

  useEffect(() => {
    let vigente = true
    Promise.all([
      aprende
        .from("inscripciones")
        .select("cursos(id, titulo, slug, lecciones(id))")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      aprende.from("progreso").select("leccion_id").eq("user_id", userId),
    ]).then(([ins, pr]) => {
      if (!vigente) return
      const vistas = new Set(
        ((pr.data as { leccion_id: string }[]) ?? []).map((p) => p.leccion_id)
      )
      const lista = ((ins.data as unknown as Inscripcion[]) ?? [])
        .map((i) => i.cursos)
        .filter((c): c is NonNullable<Inscripcion["cursos"]> => !!c)
        .map((c) => ({
          id: c.id,
          titulo: c.titulo,
          slug: c.slug,
          total: c.lecciones.length,
          hechas: c.lecciones.filter((l) => vistas.has(l.id)).length,
        }))
      setFilas({ para: userId, lista })
    })
    return () => {
      vigente = false
    }
  }, [aprende, userId])

  const lista = filas?.para === userId ? filas.lista : null

  return (
    <section
      id="cursos"
      aria-labelledby="cursos-titulo"
      className="scroll-mt-24"
    >
      <h2 id="cursos-titulo" className="font-semibold">
        Mis cursos
      </h2>
      {lista === null ? (
        <p className="mt-2 text-sm text-muted-foreground">Cargando…</p>
      ) : lista.length === 0 ? (
        <p className="mt-2 border p-3 text-sm text-muted-foreground">
          Aún no estás en ningún curso.{" "}
          <Link
            href="/aprende/cursos"
            className="font-semibold text-primary underline underline-offset-4"
          >
            Ver los cursos
          </Link>
        </p>
      ) : (
        <ul className="mt-2 space-y-2">
          {lista.map((c) => {
            const pct = c.total ? Math.round((c.hechas / c.total) * 100) : 0
            return (
              <li key={c.id} className="border p-3">
                <Link
                  href={`/aprende/cursos/${c.slug}`}
                  className="text-sm font-semibold hover:underline"
                >
                  {c.titulo}
                </Link>
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-2 flex-1 bg-muted" aria-hidden="true">
                    <div
                      className="h-2 bg-primary"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {c.hechas}/{c.total} · {pct} %
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/** Interruptor del perfil público con las insignias de la persona. */
export function PerfilPublicoInterruptor({ userId }: { userId: string }) {
  const sb = useSupabase()
  const [activo, setActivo] = useState<boolean | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    let vigente = true
    sb.from("perfiles")
      .select("perfil_publico")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (vigente)
          setActivo(
            !!(data as { perfil_publico: boolean } | null)?.perfil_publico
          )
      })
    return () => {
      vigente = false
    }
  }, [sb, userId])

  async function cambiar(v: boolean) {
    setActivo(v)
    setError(null)
    const { error } = await sb
      .from("perfiles")
      .update({ perfil_publico: v })
      .eq("id", userId)
    if (error) {
      setActivo(!v)
      setError(mensajeError(error))
    }
  }

  async function copiar() {
    await navigator.clipboard.writeText(
      `${window.location.origin}/perfil/${userId}`
    )
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2000)
  }

  if (activo === null) return null

  return (
    <section aria-labelledby="perfil-pub-titulo">
      <h2 id="perfil-pub-titulo" className="font-semibold">
        Perfil público
      </h2>
      <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 border p-3 text-sm">
        <input
          type="checkbox"
          checked={activo}
          onChange={(e) => cambiar(e.target.checked)}
          className="size-5 accent-[var(--primary)]"
        />
        <span>
          <span className="block font-semibold">
            Mostrar mis insignias en una página pública
          </span>
          <span className="block text-xs text-muted-foreground">
            Solo se ven tu nombre y tus insignias, nunca tu correo.
          </span>
        </span>
      </label>
      {activo && (
        <div className="mt-2 flex flex-wrap gap-2">
          <Link
            href={`/perfil/${userId}`}
            className="inline-flex min-h-9 items-center gap-1.5 border px-3 text-xs font-semibold hover:bg-muted"
          >
            <ExternalLinkIcon className="size-4" aria-hidden="true" /> Ver mi
            perfil
          </Link>
          <button
            type="button"
            onClick={copiar}
            className="inline-flex min-h-9 items-center gap-1.5 border px-3 text-xs font-semibold hover:bg-muted"
          >
            <CopyIcon className="size-4" aria-hidden="true" />{" "}
            {copiado ? "¡Copiado!" : "Copiar enlace"}
          </button>
        </div>
      )}
      {error && (
        <div className="mt-2">
          <Aviso tipo="error">{error}</Aviso>
        </div>
      )}
    </section>
  )
}
