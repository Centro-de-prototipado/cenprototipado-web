import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"
import { Insignia } from "@/components/aprende/insignia"
import { horasTexto } from "@/lib/aprende/credenciales"
import { NIVELES } from "@/lib/aprende/cursos"
import { cursosPublicados } from "@/lib/aprende/cursos-publicos"

export const metadata: Metadata = {
  title: "Cursos virtuales",
  description:
    "Cursos virtuales y gratuitos del Centro de Prototipado de la UNAL Manizales, con evaluación, certificado en PDF e insignia para LinkedIn.",
}

export default function Pagina() {
  return (
    <>
      <section className="flex flex-col gap-4 border-b px-8 py-14 lg:px-16 lg:py-16">
        <span className="text-[11px] font-semibold tracking-[0.24em] text-muted-foreground uppercase">
          Aprende · Cursos virtuales
        </span>
        <h1 className="m-0 text-3xl leading-[1.05] font-extrabold tracking-[-0.015em] md:text-5xl">
          Aprende a tu ritmo y certifícate
        </h1>
        <p className="m-0 max-w-[52ch] text-base leading-relaxed text-muted-foreground">
          Cursos cortos del Centro con videos, lecturas y una evaluación final.
          Al aprobar recibes tu certificado en PDF y una insignia para tu perfil
          de LinkedIn.
        </p>
      </section>
      <section className="px-8 py-14 lg:px-16 lg:py-16">
        <Suspense
          fallback={
            <p className="text-sm text-muted-foreground">Cargando cursos…</p>
          }
        >
          <Lista />
        </Suspense>
      </section>
    </>
  )
}

async function Lista() {
  const cursos = await cursosPublicados()
  if (cursos.length === 0)
    return (
      <p className="max-w-xl border border-dashed p-6 text-muted-foreground">
        Pronto publicaremos el primer curso. Mientras tanto, mira los{" "}
        <Link
          href="/aprende"
          className="font-semibold text-primary underline underline-offset-4"
        >
          tutoriales en video
        </Link>
        .
      </p>
    )
  return (
    <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {cursos.map((c) => (
        <li
          key={c.id}
          className="group relative flex flex-col gap-4 border p-5 transition-colors hover:bg-muted/40"
        >
          <Insignia
            titulo={c.titulo}
            tipo="curso"
            horas={c.horas}
            estilo={c.estilo}
            className="mx-auto w-36"
          />
          <div className="flex flex-1 flex-col gap-2">
            <p className="m-0 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              {NIVELES[c.nivel]} · {horasTexto(c.horas)}
              {c.ofrecido_por && ` · ${c.ofrecido_por}`}
            </p>
            <h2 className="m-0 text-lg font-bold">
              <Link
                href={`/aprende/cursos/${c.slug}`}
                className="after:absolute after:inset-0"
              >
                {c.titulo}
              </Link>
            </h2>
            <p className="m-0 text-sm text-muted-foreground">{c.resumen}</p>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
            Ver curso{" "}
            <ArrowRightIcon
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </li>
      ))}
    </ul>
  )
}
