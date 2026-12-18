import type { Metadata } from "next"
import { ImpactoDepartamental } from "@/components/impacto/impacto-departamental"
import { PanelImpacto } from "@/components/impacto/panel-impacto"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { TituloEntrada } from "@/components/ui/animaciones"
import { Antetitulo, tipo } from "@/components/ui/tipografia"

export const metadata: Metadata = {
  title: "Impacto de la red",
  description:
    "Aulas, personas formadas, horas certificadas, proyectos y servicios de la Red STEAM Caldas.",
}

export default function Pagina() {
  return (
    <div className="relative min-h-screen">
      <SiteHeader />
      <main
        id="contenido"
        className="relative mx-auto w-full max-w-6xl border-x bg-background/60"
      >
        <section className={`border-b ${tipo.seccion}`}>
          <div className="flex flex-col gap-5">
            <Antetitulo pulso>Resultados</Antetitulo>
            <TituloEntrada
              texto="Impacto de la red"
              acento="red"
              className={tipo.h1}
            />
            <p className={tipo.entrada}>
              Lo que han logrado las aulas STEAM de Caldas: el avance del
              programa en el departamento y la actividad que registra cada aula
              en esta plataforma.
            </p>
          </div>
        </section>
        <section
          aria-label="Avance del programa en Caldas"
          className={`border-b ${tipo.seccion}`}
        >
          <ImpactoDepartamental />
        </section>
        <section aria-labelledby="actividad-titulo" className={tipo.seccion}>
          <h2 id="actividad-titulo" className={tipo.h2}>
            Actividad en la plataforma
          </h2>
          <p className={`mb-8 ${tipo.bajada}`}>
            Datos que se actualizan solos con lo que registran las aulas en la
            Red.
          </p>
          <PanelImpacto />
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
