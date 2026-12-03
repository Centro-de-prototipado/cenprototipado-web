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
  title: "Cotizador",
  description: "Calcula el precio de referencia de una impresión 3D, un corte láser o un fresado CNC y envía tu archivo a un aula de la Red STEAM.",
}

export default async function Pagina() {
  const aulas = aulasCotizables(await getCatalogo())
  return (
    <div className="relative min-h-screen">
      <SiteHeader />
      <main id="contenido" className="relative mx-auto w-full max-w-6xl border-x bg-background/60">
        <section className={`border-b ${tipo.seccion}`}>
          <div className="flex flex-col gap-5">
            <Antetitulo pulso>Cotizador</Antetitulo>
            <TituloEntrada texto="¿Cuánto cuesta tu pieza?" acento="tu pieza" className={tipo.h1} />
            <p className={tipo.entrada}>
              Sube tu archivo, elige el material y el tamaño, y mira un precio de referencia. Si te sirve, envíalo al aula que lo hará.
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
