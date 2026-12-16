import type { Metadata } from "next"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { EncabezadoPanel } from "@/components/panel/marco-panel"
import { PanelCoordinacion } from "@/components/panel/panel-coordinacion"
import { GestionConvocatorias } from "@/components/convocatorias/gestion-convocatorias"
import { ImpactoMensual } from "@/components/impacto/panel-impacto"
import { SolicitudesAula } from "@/components/montaje/solicitudes-aula"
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
            descripcion="Solicitudes de rol, roles, solicitudes de nuevas aulas, actividad de la red, proyectos y convocatorias."
          />
        </section>
        <section className={`border-b ${tipo.seccion}`}>
          <PanelCoordinacion />
        </section>
        <section className={`border-b ${tipo.seccion}`}>
          <SolicitudesAula />
        </section>
        <section className={`border-b ${tipo.seccion}`}>
          <ImpactoMensual titulo="Actividad de la red · últimos 12 meses" />
        </section>
        <section className={`border-b ${tipo.seccion}`}>
          <RevisionProyectos />
        </section>
        <section className={`border-b ${tipo.seccion}`}>
          <GestionConvocatorias />
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
