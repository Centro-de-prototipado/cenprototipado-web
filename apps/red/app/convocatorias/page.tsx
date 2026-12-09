import type { Metadata } from "next"
import { BancoConvocatorias } from "@/components/convocatorias/banco-convocatorias"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { TituloEntrada } from "@/components/ui/animaciones"
import { Antetitulo, tipo } from "@/components/ui/tipografia"

export const metadata: Metadata = {
  title: "Banco de convocatorias",
  description: "Convocatorias abiertas para aulas, colegios, municipios y universidades de Caldas: ciencia, tecnología, educación y más.",
}

export default function Pagina() {
  return (
    <div className="relative min-h-screen">
      <SiteHeader />
      <main id="contenido" className="relative mx-auto w-full max-w-6xl border-x bg-background/60">
        <section className={`border-b ${tipo.seccion}`}>
          <div className="flex flex-col gap-5">
            <Antetitulo pulso>Financiación</Antetitulo>
            <TituloEntrada texto="Banco de convocatorias" acento="convocatorias" className={tipo.h1} />
            <p className={tipo.entrada}>
              Oportunidades para financiar aulas, proyectos y formación. Filtra por quién puede aplicar y revisa siempre los requisitos en la página oficial.
            </p>
          </div>
        </section>
        <section aria-label="Convocatorias" className={tipo.seccion}>
          <BancoConvocatorias />
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
