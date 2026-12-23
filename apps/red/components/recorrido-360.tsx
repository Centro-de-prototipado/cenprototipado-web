import { ExpandIcon } from "lucide-react"
import { Antetitulo, tipo } from "@/components/ui/tipografia"
import { TituloAnimado } from "@/components/ui/animaciones"

// Recorridos 360 hechos a partir de los modelos 3D de cada aula.
// La clave es el slug del aula y el valor es la vista que abre el visor (public/recorridos).
const RECORRIDOS: Record<string, string> = {
  belalcazar: "belalcazar",
  marquetalia: "marquetalia",
  victoria: "victoria",
  aguadas: "aguadas",
  palestina: "palestina",
  "san-jose": "sanjose",
  "ie-instituto-malabar": "malabar",
  "ie-marco-fidel-suarez": "marcofidel",
}

export function Recorrido360({ slug, nombre }: { slug: string; nombre: string }) {
  const vista = RECORRIDOS[slug]
  if (!vista) return null
  const src = `/recorridos/index.html?solo=1#${vista}`
  return (
    <section aria-labelledby="recorrido-titulo" className={`border-b ${tipo.seccion}`}>
      <Antetitulo>Conoce el aula por dentro</Antetitulo>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <TituloAnimado id="recorrido-titulo" texto="Recorrido 360" className={tipo.h2} />
        <a
          href={src}
          target="_blank"
          rel="noopener"
          className="inline-flex items-center gap-2 text-sm font-semibold text-link underline-offset-4 hover:underline"
        >
          <ExpandIcon className="size-4" aria-hidden="true" />
          Abrir en pantalla completa
        </a>
      </div>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Arrastra con el mouse o el dedo para mirar alrededor. Es una recreación en 3D del aula y su dotación.
      </p>
      <div className="mt-6 aspect-[4/3] w-full overflow-hidden border bg-[#0e1116] sm:aspect-video">
        <iframe
          src={src}
          title={`Recorrido 360 de ${nombre}`}
          loading="lazy"
          allow="fullscreen"
          allowFullScreen
          className="size-full"
        />
      </div>
    </section>
  )
}
