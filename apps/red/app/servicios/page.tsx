import type { Metadata } from "next"
import { CatalogoServicios, CursosRed } from "@/components/servicios/catalogo"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { TituloAnimado, TituloEntrada } from "@/components/ui/animaciones"
import { Antetitulo, tipo } from "@/components/ui/tipografia"
import { aulasCotizables } from "@/lib/cotizador"
import { getCatalogo } from "@/lib/red-data"

export const metadata: Metadata = {
  title: "Servicios y cursos",
  description: "Impresión 3D, corte láser, CNC, electrónica y escaneo 3D en las aulas STEAM de Caldas, y los cursos que ofrecen.",
}

export default async function Pagina() {
  const aulas = aulasCotizables(await getCatalogo())
  return (
    <div className="relative min-h-screen">
      <SiteHeader />
      <main id="contenido" className="relative mx-auto w-full max-w-6xl border-x bg-background/60">
        <section className={`border-b ${tipo.seccion}`}>
          <div className="flex flex-col gap-5">
            <Antetitulo pulso>Catálogo de la red</Antetitulo>
            <TituloEntrada texto="Servicios de las aulas" acento="aulas" className={tipo.h1} />
            <p className={tipo.entrada}>
              Lo que puedes mandar a hacer en las aulas STEAM de Caldas. Envía tu solicitud al aula más cercana y ella te responde con el precio.
            </p>
          </div>
        </section>
        <section aria-label="Servicios" className={`border-b ${tipo.seccion}`}>
          <CatalogoServicios aulas={aulas} />
        </section>
        <section aria-labelledby="cursos-titulo" className={tipo.seccion}>
          <Antetitulo>Formación</Antetitulo>
          <TituloAnimado id="cursos-titulo" texto="Cursos de la red" acento="red" className={tipo.h2} />
          <p className={tipo.bajada}>Cursos virtuales con certificado, dictados por el Centro y por las aulas de la red.</p>
          <CursosRed />
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
