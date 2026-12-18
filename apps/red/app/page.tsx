import Link from "next/link"
import {
  ArrowRightIcon,
  CalculatorIcon,
  ChartColumnIcon,
  MegaphoneIcon,
  SchoolIcon,
} from "lucide-react"
import { RedMap } from "@/components/red-map"
import { ImpactoDepartamental } from "@/components/impacto/impacto-departamental"
import { ProyectosDestacados } from "@/components/proyectos/proyectos-publicos"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import {
  Contador,
  TituloAnimado,
  TituloEntrada,
} from "@/components/ui/animaciones"
import { DecorIcon } from "@/components/ui/decor-icon"
import { Antetitulo, tipo } from "@/components/ui/tipografia"
import { ETIQUETA_TIPO, getAulas, type Aula } from "@/lib/red-data"

const modulos = [
  {
    icon: MegaphoneIcon,
    titulo: "Convocatorias",
    texto: "Oportunidades de financiación para aulas, colegios y municipios.",
    href: "/convocatorias",
  },
  {
    icon: SchoolIcon,
    titulo: "Crear un aula",
    texto: "Pide una reunión para que tu municipio o colegio se sume a la red.",
    href: "/crear-aula",
  },
  {
    icon: ChartColumnIcon,
    titulo: "Impacto",
    texto:
      "Personas formadas, horas certificadas, proyectos y servicios de la red.",
    href: "/impacto",
  },
]

function AulaItem({ aula }: { aula: Aula }) {
  return (
    <li>
      <Link
        href={`/aulas/${aula.slug}`}
        className="iso-panel group flex h-full flex-col gap-1.5 p-4"
      >
        <span className={tipo.etiqueta}>
          {ETIQUETA_TIPO[aula.tipo]} · {aula.municipio.nombre}
        </span>
        <span className={tipo.h3}>{aula.nombre}</span>
        {aula.proximamente ? (
          <span className="w-fit border border-dashed px-2 py-0.5 text-xs font-semibold text-muted-foreground">
            Próximamente
          </span>
        ) : (
          aula.anio_dotacion && (
            <span className={tipo.textoTarjeta}>
              Dotación {aula.anio_dotacion}
            </span>
          )
        )}
        <span className="text-link mt-auto inline-flex items-center gap-1 pt-2 text-xs font-semibold">
          Ver aula{" "}
          <ArrowRightIcon
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </Link>
    </li>
  )
}

export default async function HomePage() {
  const aulas = await getAulas()
  const activas = aulas.filter((a) => !a.proximamente)
  const proximas = aulas.filter((a) => a.proximamente)
  const red = activas.filter((a) => a.tipo !== "centro")
  const municipales = activas.filter((a) => a.tipo === "municipal")
  const colegios = activas.filter((a) => a.tipo === "colegio")

  return (
    <div className="relative min-h-screen">
      <SiteHeader />

      <main
        id="contenido"
        className="relative mx-auto w-full max-w-6xl border-x bg-background/60"
      >
        <section className="relative grid gap-10 border-b px-8 py-14 lg:grid-cols-[1.3fr_1fr] lg:items-end lg:px-14 lg:py-20">
          <div className="flex flex-col gap-5">
            <Antetitulo pulso>Red de aulas STEAM · Caldas</Antetitulo>
            <TituloEntrada
              texto="Aulas STEAM conectadas en todo Caldas"
              acento="en todo Caldas"
              className={tipo.h1}
            />
            <p className={tipo.entrada}>
              El Centro de Prototipado de la UNAL en Manizales articula{" "}
              {red.length} aulas en municipios y colegios del departamento.
              Encuentra el aula más cercana, conoce sus servicios y cómo
              contactarla.
            </p>
          </div>
          <dl className="grid grid-cols-3 border-t pt-6">
            {[
              [red.length, "aulas en la red"],
              [municipales.length, "municipios"],
              [colegios.length, "colegios en Manizales"],
            ].map(([valor, texto]) => (
              <div key={texto} className="flex flex-col gap-0.5 pr-4 pb-3">
                <dt className="sr-only">{texto}</dt>
                <dd className={tipo.cifra}>
                  <Contador valor={valor} />
                </dd>
                <dd className={tipo.rotulo}>{texto}</dd>
              </div>
            ))}
          </dl>
          <DecorIcon position="bottom-left" />
          <DecorIcon position="bottom-right" />
        </section>

        <section
          id="impacto"
          aria-labelledby="impacto-titulo"
          className="scroll-mt-24 border-b px-4 py-10 sm:px-8 lg:px-14"
        >
          <ImpactoDepartamental compacto />
        </section>

        <section
          id="mapa"
          aria-label="Mapa de la red"
          className="scroll-mt-24 border-b px-4 py-8 sm:px-8 lg:px-16"
        >
          <RedMap aulas={aulas} />
        </section>

        <section
          id="aulas"
          aria-labelledby="aulas-titulo"
          className={`scroll-mt-24 border-b ${tipo.seccion}`}
        >
          <Antetitulo>Directorio</Antetitulo>
          <TituloAnimado
            id="aulas-titulo"
            texto="Aulas de la red"
            acento="red"
            className={tipo.h2}
          />
          <p className={tipo.bajada}>
            La misma información del mapa, en lista. Entra a cada aula para ver
            sus servicios y su contacto. Las aulas de colegio están en el mapa
            ampliado de Manizales.
          </p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activas.map((aula) => (
              <AulaItem key={aula.slug} aula={aula} />
            ))}
          </ul>
          {proximas.length > 0 && (
            <>
              <h3 className={`mt-12 ${tipo.h3}`}>Próximamente</h3>
              <p className={tipo.bajada}>
                {proximas.length} aulas en instalación que se sumarán a la red.
              </p>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {proximas.map((aula) => (
                  <AulaItem key={aula.slug} aula={aula} />
                ))}
              </ul>
            </>
          )}
        </section>

        <section
          aria-labelledby="servicios-titulo"
          className={`border-b ${tipo.seccion}`}
        >
          <Antetitulo>Servicios</Antetitulo>
          <TituloAnimado
            id="servicios-titulo"
            texto="Manda a hacer tu pieza"
            acento="tu pieza"
            className={tipo.h2}
          />
          <p className={tipo.bajada}>
            Impresión 3D, corte láser, CNC, electrónica y escaneo 3D en las
            aulas. Envía tu solicitud al aula más cercana y te responden por
            correo.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/cotizar"
              className="inline-flex min-h-11 items-center gap-2 bg-primary px-5 font-semibold text-neutral-950"
            >
              <CalculatorIcon className="size-5" aria-hidden="true" /> Solicitar
              cotización
            </Link>
            <Link
              href="/servicios"
              className="inline-flex min-h-11 items-center gap-2 border px-5 font-semibold hover:bg-accent"
            >
              Ver el catálogo{" "}
              <ArrowRightIcon className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <ProyectosDestacados />

        <section aria-labelledby="modulos-titulo" className={tipo.seccion}>
          <Antetitulo>Más de la red</Antetitulo>
          <TituloAnimado
            id="modulos-titulo"
            texto="Crece con la red"
            acento="red"
            className={tipo.h2}
          />
          <p className={tipo.bajada}>
            Financiación, nuevas aulas y los resultados de todas.
          </p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-3">
            {modulos.map(({ icon: Icon, titulo, texto, href }) => (
              <li key={titulo}>
                <Link
                  href={href}
                  className="iso-panel group flex h-full flex-col p-5"
                >
                  <Icon className="text-link size-5" aria-hidden="true" />
                  <span className={`mt-3 ${tipo.h3}`}>{titulo}</span>
                  <span className={`mt-1.5 ${tipo.textoTarjeta}`}>{texto}</span>
                  <span className="text-link mt-auto inline-flex items-center gap-1 pt-3 text-xs font-semibold">
                    Entrar{" "}
                    <ArrowRightIcon
                      className="size-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
