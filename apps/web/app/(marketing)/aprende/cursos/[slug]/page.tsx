import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon } from "lucide-react"
import { Insignia } from "@/components/aprende/insignia"
import { AulaCurso } from "@/components/aprende/aula-curso"
import { Markdown } from "@/components/ui/markdown"
import { horasTexto } from "@/lib/aprende/credenciales"
import { NIVELES } from "@/lib/aprende/cursos"
import { cursoPorSlug } from "@/lib/aprende/cursos-publicos"

export const metadata: Metadata = {
  title: "Curso virtual",
  description:
    "Curso virtual del Centro de Prototipado de la UNAL Manizales, con certificado e insignia.",
}

type Props = { params: Promise<{ slug: string }> }

export default function Pagina({ params }: Props) {
  return (
    <Suspense
      fallback={
        <p className="px-8 py-14 text-sm text-muted-foreground lg:px-16">
          Cargando curso…
        </p>
      }
    >
      <Contenido params={params} />
    </Suspense>
  )
}

async function Contenido({ params }: Props) {
  const { slug } = await params
  const datos = await cursoPorSlug(decodeURIComponent(slug))
  if (!datos) notFound()
  const { curso, temario } = datos
  const minutos = temario.reduce((s, t) => s + (t.minutos ?? 0), 0)

  return (
    <>
      <section className="grid gap-10 border-b px-8 py-14 lg:grid-cols-[1fr_14rem] lg:items-center lg:px-16 lg:py-16">
        <div className="flex flex-col gap-4">
          <Link
            href="/aprende/cursos"
            className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftIcon className="size-4" aria-hidden="true" /> Todos los
            cursos
          </Link>
          <span className="text-[11px] font-semibold tracking-[0.24em] text-muted-foreground uppercase">
            Curso virtual · {NIVELES[curso.nivel]} · {horasTexto(curso.horas)}
          </span>
          <h1 className="m-0 text-3xl leading-[1.05] font-extrabold tracking-[-0.015em] text-balance md:text-5xl">
            {curso.titulo}
          </h1>
          {curso.ofrecido_por && (
            <p className="m-0 text-sm font-semibold">
              Ofrecido por {curso.ofrecido_por} · Red STEAM Caldas
            </p>
          )}
          <p className="m-0 max-w-[60ch] text-base leading-relaxed text-muted-foreground">
            {curso.resumen}
          </p>
          <p className="m-0 text-sm text-muted-foreground">
            {temario.length} {temario.length === 1 ? "lección" : "lecciones"}
            {minutos ? ` · unos ${minutos} minutos de contenido` : ""} · aprueba
            con {curso.nota_minima} %
          </p>
        </div>
        <Insignia
          titulo={curso.titulo}
          tipo="curso"
          horas={curso.horas}
          estilo={curso.estilo}
          className="mx-auto w-48 lg:w-full"
        />
      </section>
      {curso.descripcion && (
        <section className="border-b px-8 py-10 lg:px-16">
          <Markdown className="max-w-[70ch]">{curso.descripcion}</Markdown>
        </section>
      )}
      <section className="px-8 py-14 lg:px-16 lg:py-16">
        <AulaCurso curso={curso} temario={temario} />
      </section>
    </>
  )
}
