import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeftIcon } from "lucide-react"

import { TutorialesAulas } from "@/components/sections/tutoriales-aulas"

export const metadata: Metadata = {
  title: "Tutoriales de las aulas",
  description:
    "Tutoriales en video hechos por las aulas STEAM de la Red de Caldas: realidad virtual, Unity, inteligencia artificial y gamificación.",
}

export default function Pagina() {
  return (
    <>
      <section className="flex flex-col gap-4 border-b px-8 py-14 lg:px-16 lg:py-16">
        <Link
          href="/aprende"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" /> Aprende
        </Link>
        <span className="text-[11px] font-semibold tracking-[0.24em] text-muted-foreground uppercase">
          Aprende · Red STEAM de Caldas
        </span>
        <h1 className="m-0 text-3xl leading-[1.05] font-extrabold tracking-[-0.015em] md:text-5xl">
          Tutoriales de las Aulas
        </h1>
        <p className="m-0 max-w-[56ch] text-base leading-relaxed text-muted-foreground">
          Videos hechos por las aulas STEAM de la red. Son de libre consulta y
          no otorgan insignia ni certificado.
        </p>
      </section>
      <TutorialesAulas />
    </>
  )
}
