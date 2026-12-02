"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { CheckIcon, ExternalLinkIcon, StarIcon, StarOffIcon, Undo2Icon } from "lucide-react"
import { Aviso, mensajeError, useSupabase } from "@cen/auth"
import { AREAS, urlProyecto, type Area } from "@/lib/proyectos"
import { tipo } from "@/components/ui/tipografia"
import { useRoles } from "@/components/panel/use-roles"

type Pendiente = { id: string; titulo: string; resumen: string; area: Area; aula_nombre: string; municipio: string; enviado_at: string }
type Publicado = { id: string; titulo: string; destacado: boolean; aula: { nombre: string } | null }

const boton = "inline-flex min-h-9 items-center gap-1.5 border px-3 text-xs font-semibold hover:bg-accent disabled:opacity-50"

/** Panel del Centro: proyectos que las aulas enviaron para publicar, y destacados de la portada. */
export function RevisionProyectos() {
  const roles = useRoles()
  if (roles.cargando || roles.userId === null || !roles.esCoordinador) return null
  return <Revision />
}

function Revision() {
  const sb = useSupabase()
  const red = useMemo(() => sb.schema("red"), [sb])
  const [pendientes, setPendientes] = useState<Pendiente[] | null>(null)
  const [publicados, setPublicados] = useState<Publicado[]>([])
  const [notas, setNotas] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<{ tipo: "exito" | "error"; texto: string } | null>(null)
  const [ocupado, setOcupado] = useState<string | null>(null)

  const leer = useCallback(
    () =>
      Promise.all([
        red.rpc("proyectos_por_revisar"),
        red.from("proyectos").select("id, titulo, destacado, aula:aulas(nombre)").eq("publicado", true).order("destacado", { ascending: false }).order("updated_at", { ascending: false }),
      ]),
    [red]
  )
  const aplicar = useCallback(([p, d]: Awaited<ReturnType<typeof leer>>) => {
    setPendientes((p.data as Pendiente[]) ?? [])
    setPublicados((d.data as unknown as Publicado[]) ?? [])
  }, [])
  const recargar = useCallback(async () => aplicar(await leer()), [leer, aplicar])

  useEffect(() => {
    let vigente = true
    leer().then((r) => {
      if (vigente) aplicar(r)
    })
    return () => {
      vigente = false
    }
  }, [leer, aplicar])

  async function aprobar(p: Pendiente) {
    setOcupado(p.id)
    const { error } = await red.from("proyectos").update({ publicado: true, nota_revision: null }).eq("id", p.id)
    setOcupado(null)
    setAviso(error ? { tipo: "error", texto: mensajeError(error) } : { tipo: "exito", texto: `«${p.titulo}» quedó publicado en la red.` })
    recargar()
  }

  async function devolver(p: Pendiente) {
    const nota = (notas[p.id] ?? "").trim()
    if (nota.length < 5) return setAviso({ tipo: "error", texto: "Escribe qué debe corregir el aula antes de devolver el proyecto." })
    setOcupado(p.id)
    const { error } = await red.from("proyectos").update({ revision: "rechazado", nota_revision: nota }).eq("id", p.id)
    setOcupado(null)
    setAviso(error ? { tipo: "error", texto: mensajeError(error) } : { tipo: "exito", texto: `«${p.titulo}» se devolvió al aula con tu comentario.` })
    recargar()
  }

  async function destacar(p: Publicado) {
    setOcupado(p.id)
    const { error } = await red.from("proyectos").update({ destacado: !p.destacado }).eq("id", p.id)
    setOcupado(null)
    if (error) setAviso({ tipo: "error", texto: mensajeError(error) })
    recargar()
  }

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="revision-titulo" className="flex flex-col gap-4">
        <div>
          <h2 id="revision-titulo" className={tipo.h3}>
            Proyectos por revisar
          </h2>
          <p className={`mt-1 ${tipo.textoTarjeta}`}>Las aulas los enviaron para publicarlos en la red. Ábrelos para ver fotos, video y archivos.</p>
        </div>
        {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
        {pendientes === null ? (
          <p className="text-sm text-muted-foreground">Cargando…</p>
        ) : pendientes.length === 0 ? (
          <p className="border border-dashed p-5 text-sm text-muted-foreground">No hay proyectos esperando revisión.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {pendientes.map((p) => (
              <li key={p.id} className="iso-panel flex flex-col gap-3 p-4">
                <div>
                  <p className="m-0 text-xs text-muted-foreground">
                    {p.aula_nombre} · {p.municipio} · {AREAS[p.area]} · enviado el{" "}
                    {new Date(p.enviado_at).toLocaleDateString("es-CO", { day: "numeric", month: "long" })}
                  </p>
                  <p className="m-0 mt-1 font-semibold">{p.titulo}</p>
                  <p className="m-0 mt-1 text-sm text-muted-foreground">{p.resumen}</p>
                </div>
                <Link href={urlProyecto(p.id)} target="_blank" className="text-link inline-flex w-fit items-center gap-1 text-sm font-semibold underline">
                  Ver el proyecto completo <ExternalLinkIcon className="size-4" aria-hidden="true" />
                  <span className="sr-only">(se abre en otra pestaña)</span>
                </Link>
                <label htmlFor={`nota-${p.id}`} className="text-sm font-semibold">
                  Comentario para el aula (si lo devuelves)
                </label>
                <textarea
                  id={`nota-${p.id}`}
                  rows={2}
                  maxLength={1000}
                  value={notas[p.id] ?? ""}
                  onChange={(e) => setNotas((n) => ({ ...n, [p.id]: e.target.value }))}
                  className="block w-full border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                />
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={ocupado === p.id} onClick={() => aprobar(p)} className={`${boton} border-primary bg-primary text-neutral-950 hover:bg-primary/90`}>
                    <CheckIcon className="size-4" aria-hidden="true" /> Aprobar y publicar
                  </button>
                  <button type="button" disabled={ocupado === p.id} onClick={() => devolver(p)} className={boton}>
                    <Undo2Icon className="size-4" aria-hidden="true" /> Devolver al aula
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="destacados-titulo" className="flex flex-col gap-4">
        <div>
          <h2 id="destacados-titulo" className={tipo.h3}>
            Proyectos destacados
          </h2>
          <p className={`mt-1 ${tipo.textoTarjeta}`}>Los destacados aparecen en la portada de la Red.</p>
        </div>
        {publicados.length === 0 ? (
          <p className="border border-dashed p-5 text-sm text-muted-foreground">Aún no hay proyectos publicados.</p>
        ) : (
          <ul className="divide-y border">
            {publicados.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <Link href={urlProyecto(p.id)} className="font-semibold hover:underline">
                    {p.titulo}
                  </Link>
                  <p className="m-0 text-xs text-muted-foreground">
                    {p.aula?.nombre}
                    {p.destacado && " · Destacado"}
                  </p>
                </div>
                <button type="button" disabled={ocupado === p.id} onClick={() => destacar(p)} className={boton} aria-pressed={p.destacado}>
                  {p.destacado ? <StarOffIcon className="size-4" aria-hidden="true" /> : <StarIcon className="size-4" aria-hidden="true" />}
                  {p.destacado ? "Quitar de destacados" : "Destacar"}
                  <span className="sr-only"> «{p.titulo}»</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
