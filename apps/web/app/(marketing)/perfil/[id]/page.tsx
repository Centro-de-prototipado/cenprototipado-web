import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Insignia } from "@/components/aprende/insignia"
import { fechaLarga, horasTexto } from "@/lib/aprende/credenciales"
import { perfilPublico } from "@/lib/aprende/cursos-publicos"

export const metadata: Metadata = {
  title: "Insignias",
  description:
    "Insignias y certificados obtenidos en el Centro de Prototipado de la UNAL Manizales.",
}

type Props = { params: Promise<{ id: string }> }

export default function Pagina({ params }: Props) {
  return (
    <Suspense
      fallback={
        <p className="px-8 py-14 text-sm text-muted-foreground lg:px-16">
          Cargando perfil…
        </p>
      }
    >
      <Contenido params={params} />
    </Suspense>
  )
}

async function Contenido({ params }: Props) {
  const { id } = await params
  const insignias = await perfilPublico(id)
  // Perfil privado o sin insignias: la página no existe (así no revela si la cuenta existe).
  if (insignias.length === 0) notFound()
  const nombre = insignias[0].nombre
  const horas = insignias.reduce((s, i) => s + Number(i.horas), 0)

  return (
    <>
      <section className="flex flex-col gap-4 border-b px-8 py-14 lg:px-16 lg:py-16">
        <span className="text-[11px] font-semibold tracking-[0.24em] text-muted-foreground uppercase">
          Perfil de aprendizaje
        </span>
        <h1 className="m-0 text-3xl leading-[1.05] font-extrabold tracking-[-0.015em] md:text-5xl">
          {nombre}
        </h1>
        <p className="m-0 text-base text-muted-foreground">
          {insignias.length} {insignias.length === 1 ? "insignia" : "insignias"}{" "}
          · {horasTexto(horas)} de formación en el Centro de Prototipado
        </p>
      </section>
      <section className="px-8 py-14 lg:px-16 lg:py-16">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {insignias.map((i) => (
            <li
              key={i.codigo}
              className="relative flex flex-col items-center gap-3 border p-5 text-center hover:bg-muted/40"
            >
              <Insignia
                titulo={i.titulo}
                tipo={i.tipo}
                horas={i.horas}
                estilo={i.estilo}
                className="w-36"
              />
              <Link
                href={`/verificar/${i.codigo}`}
                className="text-sm font-semibold after:absolute after:inset-0"
              >
                {i.titulo}
              </Link>
              <p className="m-0 text-xs text-muted-foreground">
                {i.tipo === "charla" ? "Charla" : "Curso"} ·{" "}
                {fechaLarga(i.fecha)}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
