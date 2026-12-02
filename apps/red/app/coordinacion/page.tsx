import type { Metadata } from "next"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { EncabezadoPanel } from "@/components/panel/marco-panel"
import { PanelCoordinacion } from "@/components/panel/panel-coordinacion"
import { RevisionProyectos } from "@/components/proyectos/revision-proyectos"
import { tipo } from "@/components/ui/tipografia"

export const metadata: Metadata = { title: "Coordinación de la red", robots: { index: false } }

export default function Pagina() {
  return (
    <div className="relative min-h-screen">
      <SiteHeader />
      <main id="contenido" className="relative mx-auto w-full max-w-6xl border-x bg-background/60">
        <section className={`border-b ${tipo.seccion}`}>
          <EncabezadoPanel
            antetitulo="Privado · Coordinación"
            titulo="Coordinación de la red"
            descripcion="Revisa los proyectos que envían las aulas, elige los destacados y asigna los roles de la red."
          />
        </section>
        <section className={`border-b ${tipo.seccion}`}>
          <RevisionProyectos />
        </section>
        <section className={tipo.seccion}>
          <PanelCoordinacion />
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
