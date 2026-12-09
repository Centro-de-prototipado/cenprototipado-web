import { Suspense } from "react"
import type { Metadata } from "next"
import { Cotizador } from "@/components/servicios/cotizador"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { TituloEntrada } from "@/components/ui/animaciones"
import { Antetitulo, tipo } from "@/components/ui/tipografia"
import { aulasCotizables } from "@/lib/cotizador"
import { getCatalogo } from "@/lib/red-data"

export const metadata: Metadata = {
  title: "Solicitar cotización",
  description: "Pide una cotización de impresión 3D, corte láser, CNC, electrónica o escaneo 3D a un aula de la Red STEAM o al Centro de Prototipado.",
}

export default async function Pagina() {
  const aulas = aulasCotizables(await getCatalogo())
  return (
    <div className="relative min-h-screen">
      <SiteHeader />
      <main id="contenido" className="relative mx-auto w-full max-w-6xl border-x bg-background/60">
        <section className={`border-b ${tipo.seccion}`}>
          <div className="flex flex-col gap-5">
            <Antetitulo pulso>Solicitar cotización</Antetitulo>
            <TituloEntrada texto="Cuéntanos qué quieres hacer" acento="qué quieres hacer" className={tipo.h1} />
            <p className={tipo.entrada}>
              Describe el trabajo, sube tu archivo y elige el aula. Ella te responde por correo con el precio o una propuesta de convenio.
            </p>
          </div>
        </section>
        <section className={tipo.seccion}>
          <Suspense fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}>
            <Cotizador aulas={aulas} />
          </Suspense>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
