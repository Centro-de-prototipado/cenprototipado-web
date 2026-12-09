import type { Metadata } from "next"
import { CalendarCheckIcon, HandshakeIcon, PackageCheckIcon, UsersIcon } from "lucide-react"
import { FormCrearAula } from "@/components/montaje/form-crear-aula"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { TituloAnimado, TituloEntrada } from "@/components/ui/animaciones"
import { Antetitulo, tipo } from "@/components/ui/tipografia"

export const metadata: Metadata = {
  title: "Crear un aula STEAM",
  description: "Cómo un municipio, colegio o entidad puede montar un aula STEAM y sumarse a la Red STEAM Caldas.",
}

const requisitos = [
  "Un espacio de al menos 40 m², con buena luz, ventilación y puntos eléctricos.",
  "Conexión a internet estable.",
  "Una persona que se encargue del aula (gestor) y tenga tiempo para formarse.",
  "Recursos para los equipos y la adecuación (propios, de la alcaldía, regalías o una convocatoria).",
  "Compromiso de abrir el aula a estudiantes, docentes y comunidad.",
]

const pasos = [
  { icon: CalendarCheckIcon, titulo: "Reunión", texto: "Conversamos sobre lo que quieren lograr, el espacio y el presupuesto." },
  { icon: HandshakeIcon, titulo: "Propuesta", texto: "El Centro arma la propuesta de equipos, adecuación y formación." },
  { icon: PackageCheckIcon, titulo: "Montaje", texto: "Se compran e instalan los equipos y se adecua el espacio." },
  { icon: UsersIcon, titulo: "Formación y red", texto: "El gestor se forma y el aula entra al mapa y a la red." },
]

export default function Pagina() {
  return (
    <div className="relative min-h-screen">
      <SiteHeader />
      <main id="contenido" className="relative mx-auto w-full max-w-6xl border-x bg-background/60">
        <section className={`border-b ${tipo.seccion}`}>
          <div className="flex flex-col gap-5">
            <Antetitulo pulso>Súmate a la red</Antetitulo>
            <TituloEntrada texto="Crear un aula STEAM" acento="aula" className={tipo.h1} />
            <p className={tipo.entrada}>
              Si tu municipio, colegio o entidad quiere un espacio de ciencia, tecnología y creación, el Centro de Prototipado de la UNAL te acompaña de principio a fin.
            </p>
          </div>
        </section>
        <section aria-labelledby="pasos-titulo" className={`border-b ${tipo.seccion}`}>
          <TituloAnimado id="pasos-titulo" texto="Cómo funciona" acento="funciona" className={tipo.h2} />
          <ol className="mt-8 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {pasos.map(({ icon: Icon, titulo, texto }, i) => (
              <li key={titulo} className="iso-panel p-5">
                <Icon className="size-5 text-link" aria-hidden="true" />
                <p className={`mt-3 ${tipo.etiqueta}`}>Paso {i + 1}</p>
                <p className={`mt-1.5 ${tipo.h3}`}>{titulo}</p>
                <p className={`mt-1.5 ${tipo.textoTarjeta}`}>{texto}</p>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="requisitos-titulo" className={`border-b ${tipo.seccion}`}>
          <TituloAnimado id="requisitos-titulo" texto="Qué se necesita" acento="necesita" className={tipo.h2} />
          <ul className="mt-6 grid max-w-3xl gap-2 pl-5">
            {requisitos.map((r) => (
              <li key={r} className="list-disc">
                {r}
              </li>
            ))}
          </ul>
          <p className={`mt-4 ${tipo.bajada}`}>¿No tienen todo? No pasa nada: en la reunión revisamos opciones, incluidas las convocatorias abiertas.</p>
        </section>
        <section aria-labelledby="form-titulo" className={tipo.seccion}>
          <TituloAnimado id="form-titulo" texto="Solicita una reunión" acento="reunión" className={tipo.h2} />
          <p className={`mb-6 ${tipo.bajada}`}>Déjanos tus datos y te escribimos para agendarla.</p>
          <FormCrearAula />
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
