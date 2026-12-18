"use client"

import { useState } from "react"
import { PlayIcon, SchoolIcon } from "lucide-react"

import { DecorIcon } from "@/components/ui/decor-icon"
import { Reveal } from "@/components/ui/reveal"
import { RED_STEAM_URL } from "@/lib/site-config"
import { TUTORIALES_AULAS, type TutorialAula } from "@/lib/tutoriales-aulas"
import { cn } from "@/lib/utils"

/** Tutoriales en video de las aulas de la Red STEAM (sin certificado). */
export function TutorialesAulas() {
  return (
    <section
      aria-labelledby="tutoriales-aulas-titulo"
      className="relative border-b py-14 lg:py-16"
    >
      <DecorIcon className="size-3" position="top-left" />
      <DecorIcon className="size-3" position="top-right" />

      <div className="mb-8 flex flex-col gap-2 px-8 lg:px-16">
        <span className="fx-accent text-[11px] font-semibold tracking-[0.24em] text-primary uppercase">
          Red STEAM de Caldas
        </span>
        <h2
          id="tutoriales-aulas-titulo"
          className="m-0 text-2xl font-extrabold tracking-[-0.02em] text-foreground lg:text-3xl"
        >
          Tutoriales de las aulas
        </h2>
        <p className="m-0 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
          Videos hechos por las aulas STEAM de la red. Son de libre consulta y
          no otorgan insignia ni certificado.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 px-8 md:grid-cols-2 lg:px-16">
        {TUTORIALES_AULAS.map((t, i) => (
          <TarjetaTutorial key={t.id} tutorial={t} index={i} />
        ))}
      </div>

      <DecorIcon className="size-3" position="bottom-left" />
      <DecorIcon className="size-3" position="bottom-right" />
    </section>
  )
}

function TarjetaTutorial({
  tutorial,
  index,
}: {
  tutorial: TutorialAula
  index: number
}) {
  const [actual, setActual] = useState(0)
  const parte = tutorial.partes[actual]

  return (
    <Reveal
      as="article"
      index={index}
      className="fx-card relative flex min-w-0 flex-col overflow-hidden border bg-card shadow-[4px_4px_0_0_rgba(0,0,0,0.06)] dark:shadow-[4px_4px_0_0_rgba(255,255,255,0.06)]"
    >
      <div className="border-b bg-black">
        <video
          key={parte.video}
          src={parte.video}
          poster={parte.poster}
          controls
          preload="none"
          playsInline
          className="aspect-video w-full"
          aria-label={`${tutorial.titulo} · ${parte.titulo}`}
        />
      </div>

      <div className="flex flex-1 flex-col gap-2.5 px-6 py-5">
        <h3 className="m-0 text-base font-bold text-balance text-foreground">
          {tutorial.titulo}
        </h3>
        <p className="m-0 text-xs leading-relaxed text-muted-foreground">
          {tutorial.descripcion}
        </p>

        {tutorial.partes.length > 1 && (
          <div
            className="flex flex-wrap gap-2 pt-1"
            role="group"
            aria-label="Partes del tutorial"
          >
            {tutorial.partes.map((p, i) => (
              <button
                key={p.video}
                type="button"
                onClick={() => setActual(i)}
                aria-pressed={i === actual}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 border px-3 text-xs font-semibold transition-colors",
                  i === actual
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-primary hover:text-primary"
                )}
              >
                <PlayIcon className="size-3" aria-hidden="true" />
                {p.titulo}
                <span className="font-mono text-[10px] opacity-70">
                  {p.duracion}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t px-6 py-3">
        <a
          href={`${RED_STEAM_URL}/aulas/${tutorial.aulaSlug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[11px] text-primary hover:underline"
        >
          <SchoolIcon className="size-3.5" aria-hidden="true" />
          {tutorial.aula} ↗
        </a>
        <span className="font-mono text-[11px] text-muted-foreground/70">
          {tutorial.partes.length > 1
            ? `${tutorial.partes.length} partes`
            : parte.duracion}{" "}
          · Sin certificado
        </span>
      </div>
    </Reveal>
  )
}
