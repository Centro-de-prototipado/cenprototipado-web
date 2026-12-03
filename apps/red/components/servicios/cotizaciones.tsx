"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { DownloadIcon, MailIcon, MessageCircleIcon } from "lucide-react"
import { Aviso, mensajeError, useSupabase } from "@cen/auth"
import { tipo } from "@/components/ui/tipografia"
import { enlaceWhatsapp } from "@/lib/contactos"
import { pesos, servicioPorTipo, type TipoServicio } from "@/lib/cotizador"

export type EstadoCotizacion = "nueva" | "en_proceso" | "respondida" | "cerrada"

export const ESTADOS: Record<EstadoCotizacion, { texto: string; clase: string }> = {
  nueva: { texto: "Nueva", clase: "border-blue-500/40 bg-blue-500/10" },
  en_proceso: { texto: "En proceso", clase: "border-amber-500/40 bg-amber-500/10" },
  respondida: { texto: "Respondida", clase: "border-emerald-500/40 bg-emerald-500/10" },
  cerrada: { texto: "Cerrada", clase: "border-border bg-muted" },
}

type Cotizacion = {
  id: string
  servicio: TipoServicio
  material: string | null
  ancho_mm: number | null
  alto_mm: number | null
  fondo_mm: number | null
  cantidad: number
  detalles: { relleno?: number; modo?: string }
  archivo_url: string | null
  archivo_nombre: string | null
  estimado_min: number | null
  estimado_max: number | null
  mensaje: string | null
  nombre: string
  correo: string
  telefono: string | null
  estado: EstadoCotizacion
  respuesta: string | null
  precio_final: number | null
  created_at: string
  aula: { nombre: string; slug: string } | null
}

const COLUMNAS =
  "id, servicio, material, ancho_mm, alto_mm, fondo_mm, cantidad, detalles, archivo_url, archivo_nombre, estimado_min, estimado_max, mensaje, nombre, correo, telefono, estado, respuesta, precio_final, created_at, aula:aulas(nombre, slug)"

const fecha = (s: string) => new Date(s).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" })
const control = "block w-full border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

function resumen(c: Cotizacion) {
  const medidas = [c.ancho_mm, c.alto_mm, c.fondo_mm].filter(Boolean).join(" × ")
  return [
    servicioPorTipo(c.servicio).nombre,
    c.material,
    medidas && `${medidas} mm`,
    c.cantidad > 1 && `${c.cantidad} piezas`,
    c.detalles.relleno && `relleno ${c.detalles.relleno} %`,
    c.detalles.modo,
  ]
    .filter(Boolean)
    .join(" · ")
}

function Estado({ estado }: { estado: EstadoCotizacion }) {
  return <span className={`inline-block border px-2 py-0.5 text-xs font-semibold ${ESTADOS[estado].clase}`}>{ESTADOS[estado].texto}</span>
}

/** Panel del aula: solicitudes del cotizador. El gestor cambia el estado y responde. */
export function CotizacionesAula({ aulaId, aulaNombre }: { aulaId: string; aulaNombre: string }) {
  const sb = useSupabase()
  const red = useMemo(() => sb.schema("red"), [sb])
  const [lista, setLista] = useState<Cotizacion[] | null>(null)
  const [contactos, setContactos] = useState<number | null>(null)
  const [aviso, setAviso] = useState<{ tipo: "exito" | "error"; texto: string } | null>(null)

  const leer = useCallback(
    () =>
      Promise.all([
        red.from("cotizaciones").select(COLUMNAS).eq("aula_id", aulaId).order("created_at", { ascending: false }).limit(100),
        red.from("contactos").select("id", { count: "exact", head: true }).eq("aula_id", aulaId),
      ]),
    [red, aulaId]
  )

  useEffect(() => {
    let vigente = true
    leer().then(([c, k]) => {
      if (!vigente) return
      setLista((c.data as unknown as Cotizacion[]) ?? [])
      setContactos(k.count ?? 0)
    })
    return () => {
      vigente = false
    }
  }, [leer])

  async function guardar(id: string, cambios: { estado: EstadoCotizacion; respuesta: string | null; precio_final: number | null }) {
    const { error } = await red.from("cotizaciones").update(cambios).eq("id", id)
    setAviso(error ? { tipo: "error", texto: mensajeError(error) } : { tipo: "exito", texto: "Cotización actualizada." })
    if (!error) setLista((l) => l?.map((c) => (c.id === id ? { ...c, ...cambios } : c)) ?? null)
  }

  const nuevas = lista?.filter((c) => c.estado === "nueva").length ?? 0
  return (
    <section aria-labelledby="cotizaciones-titulo" className="flex flex-col gap-4">
      <div>
        <h2 id="cotizaciones-titulo" className={tipo.h3}>
          Cotizaciones recibidas {nuevas > 0 && <span className="ml-1 bg-primary px-2 py-0.5 text-xs text-neutral-950">{nuevas} nuevas</span>}
        </h2>
        <p className={`mt-1 ${tipo.textoTarjeta}`}>
          Solicitudes enviadas desde el cotizador de la Red.
          {contactos !== null && ` La página del aula ha recibido ${contactos} ${contactos === 1 ? "contacto" : "contactos"} por WhatsApp o correo.`}
        </p>
      </div>
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
      {lista === null ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : lista.length === 0 ? (
        <p className="border border-dashed p-5 text-sm text-muted-foreground">Aún no han llegado cotizaciones.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {lista.map((c) => (
            <ItemAula key={c.id} c={c} aulaNombre={aulaNombre} onGuardar={guardar} />
          ))}
        </ul>
      )}
    </section>
  )
}

function ItemAula({
  c,
  aulaNombre,
  onGuardar,
}: {
  c: Cotizacion
  aulaNombre: string
  onGuardar: (id: string, cambios: { estado: EstadoCotizacion; respuesta: string | null; precio_final: number | null }) => Promise<void>
}) {
  const [estado, setEstado] = useState(c.estado)
  const [respuesta, setRespuesta] = useState(c.respuesta ?? "")
  const [precio, setPrecio] = useState(c.precio_final?.toString() ?? "")
  const [guardando, setGuardando] = useState(false)
  const wa = enlaceWhatsapp(c.telefono, `Hola ${c.nombre}, te escribimos del ${aulaNombre} por tu cotización de ${servicioPorTipo(c.servicio).nombre}.`)

  return (
    <li className="iso-panel">
      <details>
        <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
          <Estado estado={c.estado} />
          <span className="font-semibold">{c.nombre}</span>
          <span className="text-sm text-muted-foreground">{resumen(c)}</span>
          <span className="ml-auto text-xs text-muted-foreground">{fecha(c.created_at)}</span>
        </summary>
        <div className="flex flex-col gap-4 border-t px-5 py-4">
          {c.estimado_min != null && c.estimado_max != null && (
            <p className="m-0 text-sm">
              Estimado del cotizador: <strong>{pesos(c.estimado_min)} – {pesos(c.estimado_max)}</strong>
            </p>
          )}
          {c.mensaje && <p className="m-0 border-l-2 pl-3 text-sm whitespace-pre-line">{c.mensaje}</p>}
          <div className="flex flex-wrap gap-2">
            {c.archivo_url && (
              <a href={c.archivo_url} download className="inline-flex min-h-10 items-center gap-1.5 border px-3 text-xs font-semibold hover:bg-accent">
                <DownloadIcon className="size-4" aria-hidden="true" /> {c.archivo_nombre ?? "Descargar archivo"}
              </a>
            )}
            <a href={`mailto:${c.correo}`} className="inline-flex min-h-10 items-center gap-1.5 border px-3 text-xs font-semibold hover:bg-accent">
              <MailIcon className="size-4" aria-hidden="true" /> {c.correo}
            </a>
            {wa && (
              <a href={wa} className="inline-flex min-h-10 items-center gap-1.5 bg-[#25d366] px-3 text-xs font-semibold text-neutral-950">
                <MessageCircleIcon className="size-4" aria-hidden="true" /> {c.telefono}
              </a>
            )}
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              setGuardando(true)
              const valor = Number(precio.replace(/\D/g, ""))
              await onGuardar(c.id, { estado, respuesta: respuesta.trim() || null, precio_final: valor > 0 ? valor : null })
              setGuardando(false)
            }}
            className="grid gap-3 sm:grid-cols-[12rem_12rem_1fr]"
          >
            <div className="space-y-1.5">
              <label htmlFor={`e-${c.id}`} className="block text-sm font-semibold">
                Estado
              </label>
              <select id={`e-${c.id}`} value={estado} onChange={(e) => setEstado(e.target.value as EstadoCotizacion)} className={`${control} min-h-11`}>
                {Object.entries(ESTADOS).map(([v, { texto }]) => (
                  <option key={v} value={v}>
                    {texto}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor={`p-${c.id}`} className="block text-sm font-semibold">
                Precio final (COP)
              </label>
              <input id={`p-${c.id}`} inputMode="numeric" value={precio} onChange={(e) => setPrecio(e.target.value)} className={`${control} min-h-11`} />
            </div>
            <div className="space-y-1.5 sm:col-span-3">
              <label htmlFor={`r-${c.id}`} className="block text-sm font-semibold">
                Respuesta para la persona
              </label>
              <textarea id={`r-${c.id}`} rows={2} maxLength={2000} value={respuesta} onChange={(e) => setRespuesta(e.target.value)} className={`${control} py-2`} />
            </div>
            <button type="submit" disabled={guardando} className="inline-flex min-h-10 w-fit items-center border border-primary bg-primary px-4 text-sm font-semibold text-neutral-950 disabled:opacity-50">
              {guardando ? "Guardando…" : "Guardar"}
            </button>
          </form>
        </div>
      </details>
    </li>
  )
}

/** Mi cuenta: cotizaciones que envió la persona y lo que respondió el aula. */
export function MisCotizaciones({ userId }: { userId: string }) {
  const sb = useSupabase()
  const [lista, setLista] = useState<Cotizacion[] | null>(null)

  useEffect(() => {
    let vigente = true
    sb.schema("red")
      .from("cotizaciones")
      .select(COLUMNAS)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }) => {
        if (vigente) setLista((data as unknown as Cotizacion[]) ?? [])
      })
    return () => {
      vigente = false
    }
  }, [sb, userId])

  if (!lista?.length) return null
  return (
    <section aria-labelledby="mis-cotizaciones" className="flex flex-col gap-3 border-t pt-6">
      <h2 id="mis-cotizaciones" className={tipo.h3}>
        Mis cotizaciones
      </h2>
      <ul className="flex flex-col gap-2">
        {lista.map((c) => (
          <li key={c.id} className="border p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Estado estado={c.estado} />
              {c.aula && (
                <Link href={`/aulas/${c.aula.slug}`} className="font-semibold hover:underline">
                  {c.aula.nombre}
                </Link>
              )}
              <span className="text-xs text-muted-foreground">{fecha(c.created_at)}</span>
            </div>
            <p className="m-0 mt-1 text-muted-foreground">{resumen(c)}</p>
            {c.precio_final != null && <p className="m-0 mt-1 font-semibold">Precio del aula: {pesos(c.precio_final)}</p>}
            {c.respuesta && <p className="m-0 mt-1 border-l-2 pl-2 whitespace-pre-line">{c.respuesta}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}
