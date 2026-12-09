import type { Metadata } from "next"
import { PanelImpacto } from "@/components/impacto/panel-impacto"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { TituloEntrada } from "@/components/ui/animaciones"
import { Antetitulo, tipo } from "@/components/ui/tipografia"

export const metadata: Metadata = {
  title: "Impacto de la red",
  description: "Aulas, personas formadas, horas certificadas, proyectos y servicios de la Red STEAM Caldas.",
}

export default function Pagina() {
  return (
    <div className="relative min-h-screen">
      <SiteHeader />
      <main id="contenido" className="relative mx-auto w-full max-w-6xl border-x bg-background/60">
        <section className={`border-b ${tipo.seccion}`}>
          <div className="flex flex-col gap-5">
            <Antetitulo pulso>Resultados</Antetitulo>
            <TituloEntrada texto="Impacto de la red" acento="red" className={tipo.h1} />
            <p className={tipo.entrada}>Lo que han logrado las aulas STEAM de Caldas, con datos que se actualizan solos.</p>
          </div>
        </section>
        <section aria-label="Indicadores" className={tipo.seccion}>
          <PanelImpacto />
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
