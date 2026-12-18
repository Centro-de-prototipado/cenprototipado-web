"use client"

import { useEffect, useState } from "react"
import { ArrowRightIcon, GraduationCapIcon, PlayIcon } from "lucide-react"
import { useSupabase } from "@cen/auth"
import { TUTORIALES_AULAS } from "@cen/auth/tutoriales-aulas"
import { tipo } from "@/components/ui/tipografia"
import { CENTRO_URL } from "@/lib/site-config"

type CursoAula = { slug: string; titulo: string; resumen: string | null; horas: number }

/** Cursos (con certificado) y tutoriales en video (sin certificado) que ofrece un aula. Se publican en Aprende, en el sitio del Centro. */
export function CursosTutorialesAula({ aulaId, slug }: { aulaId: string; slug: string }) {
  const sb = useSupabase()
  const [cursos, setCursos] = useState<CursoAula[] | null>(null)
  const tutoriales = TUTORIALES_AULAS.filter((t) => t.aulaSlug === slug)

  useEffect(() => {
    let vigente = true
    sb.schema("aprende")
      .from("cursos")
      .select("slug, titulo, resumen, horas")
      .eq("publicado", true)
      .eq("aula_id", aulaId)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (vigente) setCursos((data as CursoAula[]) ?? [])
      })
    return () => {
      vigente = false
    }
  }, [sb, aulaId])

  if (cursos === null) return <p className="mt-6 text-sm text-muted-foreground">Cargando…</p>
  if (cursos.length === 0 && tutoriales.length === 0)
    return (
      <p className="mt-6 border border-dashed p-6 text-muted-foreground">
        Esta aula aún no tiene cursos ni tutoriales publicados.
      </p>
    )

  return (
    <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {cursos.map((c) => (
        <li key={c.slug}>
          <a href={`${CENTRO_URL}/aprende/cursos/${c.slug}`} className="iso-panel group flex h-full flex-col gap-1.5 p-4">
            <span className={tipo.etiqueta}>Curso · {c.horas} h · con certificado</span>
            <span className={`flex items-start gap-2 ${tipo.h3}`}>
              <GraduationCapIcon className="mt-0.5 size-4 shrink-0 text-link" aria-hidden="true" />
              {c.titulo}
            </span>
            {c.resumen && <span className={tipo.textoTarjeta}>{c.resumen}</span>}
            <span className="text-link mt-auto inline-flex items-center gap-1 pt-2 text-xs font-semibold">
              Ver curso <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </a>
        </li>
      ))}
      {tutoriales.map((t) => (
        <li key={t.id}>
          <a href={`${CENTRO_URL}/aprende/tutoriales#${t.id}`} className="iso-panel group flex h-full flex-col overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element -- export estático, imagen en R2 */}
            <img src={t.partes[0].poster} alt="" loading="lazy" className="aspect-video w-full border-b bg-black object-cover" />
            <span className="flex flex-1 flex-col gap-1.5 p-4">
              <span className={tipo.etiqueta}>
                Tutorial en video · {t.partes.length > 1 ? `${t.partes.length} partes` : t.partes[0].duracion}
              </span>
              <span className={`flex items-start gap-2 ${tipo.h3}`}>
                <PlayIcon className="mt-0.5 size-4 shrink-0 text-link" aria-hidden="true" />
                {t.titulo}
              </span>
              <span className={tipo.textoTarjeta}>{t.descripcion}</span>
              <span className="text-link mt-auto inline-flex items-center gap-1 pt-2 text-xs font-semibold">
                Ver tutorial <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
