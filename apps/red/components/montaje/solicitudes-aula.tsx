"use client"

import { useEffect, useMemo, useState } from "react"
import { MailIcon, MessageCircleIcon } from "lucide-react"
import { Aviso, mensajeError, useSupabase } from "@cen/auth"
import { tipo } from "@/components/ui/tipografia"
import { enlaceWhatsapp } from "@/lib/contactos"
import { TIPOS_ENTIDAD } from "./form-crear-aula"

type Estado = "nueva" | "agendada" | "en_proceso" | "cerrada"
const ESTADOS: Record<Estado, string> = { nueva: "Nueva", agendada: "Reunión agendada", en_proceso: "En proceso", cerrada: "Cerrada" }

type Solicitud = {
  id: string
  nombre: string
  cargo: string | null
  entidad: string
  tipo_entidad: keyof typeof TIPOS_ENTIDAD
  municipio: string
  departamento: string
  correo: string
  telefono: string | null
  objetivo: string | null
  disponibilidad: string | null
  estado: Estado
  nota: string | null
  created_at: string
}

const fecha = (s: string) => new Date(s).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" })
const control = "block w-full border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

/** Coordinación: solicitudes de reunión para crear un aula nueva. */
export function SolicitudesAula() {
  const sb = useSupabase()
  const red = useMemo(() => sb.schema("red"), [sb])
  const [lista, setLista] = useState<Solicitud[] | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  useEffect(() => {
    let vigente = true
    red
      .from("solicitudes_aula")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100)
      .then(({ data }) => vigente && setLista((data as Solicitud[]) ?? []))
    return () => {
      vigente = false
    }
  }, [red])

  async function guardar(id: string, cambios: { estado?: Estado; nota?: string | null }) {
    const { error } = await red.from("solicitudes_aula").update(cambios).eq("id", id)
    setAviso(error ? mensajeError(error) : null)
    if (!error) setLista((l) => l?.map((s) => (s.id === id ? { ...s, ...cambios } : s)) ?? null)
  }

  const nuevas = lista?.filter((s) => s.estado === "nueva").length ?? 0
  return (
    <section aria-labelledby="montaje-titulo" className="flex flex-col gap-4">
      <div>
        <h2 id="montaje-titulo" className={tipo.h3}>
          Solicitudes para crear un aula {nuevas > 0 && <span className="ml-1 bg-primary px-2 py-0.5 text-xs text-neutral-950">{nuevas} nuevas</span>}
        </h2>
        <p className={`mt-1 ${tipo.textoTarjeta}`}>Llegan desde la página «Crear un aula». Escríbeles para agendar la reunión y actualiza el estado.</p>
      </div>
      {aviso && <Aviso tipo="error">{aviso}</Aviso>}
      {lista === null ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : lista.length === 0 ? (
        <p className="border border-dashed p-5 text-sm text-muted-foreground">Aún no hay solicitudes.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {lista.map((s) => (
            <Item key={s.id} s={s} onGuardar={guardar} />
          ))}
        </ul>
      )}
    </section>
  )
}

function Item({ s, onGuardar }: { s: Solicitud; onGuardar: (id: string, c: { estado?: Estado; nota?: string | null }) => Promise<void> }) {
  const [nota, setNota] = useState(s.nota ?? "")
  const wa = enlaceWhatsapp(s.telefono, `Hola ${s.nombre}, te escribimos del Centro de Prototipado de la UNAL por tu solicitud para crear un aula STEAM.`)
  const asunto = "Reunión para crear un aula STEAM · Centro de Prototipado UNAL"
  return (
    <li className="iso-panel">
      <details>
        <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
          <span className="border px-2 py-0.5 text-xs font-semibold">{ESTADOS[s.estado]}</span>
          <span className="font-semibold">{s.entidad}</span>
          <span className="text-sm text-muted-foreground">
            {s.municipio}, {s.departamento} · {TIPOS_ENTIDAD[s.tipo_entidad]}
          </span>
          <span className="ml-auto text-xs text-muted-foreground">{fecha(s.created_at)}</span>
        </summary>
        <div className="flex flex-col gap-3 border-t px-5 py-4 text-sm">
          <p className="m-0">
            {s.nombre}
            {s.cargo && ` · ${s.cargo}`}
          </p>
          {s.objetivo && <p className="m-0 border-l-2 pl-3 whitespace-pre-line">{s.objetivo}</p>}
          {s.disponibilidad && <p className="m-0 text-muted-foreground">Disponibilidad: {s.disponibilidad}</p>}
          <div className="flex flex-wrap gap-2">
            <a
              href={`mailto:${s.correo}?subject=${encodeURIComponent(asunto)}`}
              className="inline-flex min-h-10 items-center gap-1.5 border border-primary bg-primary px-3 text-xs font-semibold text-neutral-950"
            >
              <MailIcon className="size-4" aria-hidden="true" /> {s.correo}
            </a>
            {wa && (
              <a href={wa} className="inline-flex min-h-10 items-center gap-1.5 bg-[#25d366] px-3 text-xs font-semibold text-neutral-950">
                <MessageCircleIcon className="size-4" aria-hidden="true" /> {s.telefono}
              </a>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-[14rem_1fr_auto] sm:items-end">
            <div className="space-y-1.5">
              <label htmlFor={`se-${s.id}`} className="block font-semibold">
                Estado
              </label>
              <select id={`se-${s.id}`} value={s.estado} onChange={(e) => onGuardar(s.id, { estado: e.target.value as Estado })} className={`${control} min-h-11`}>
                {Object.entries(ESTADOS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor={`sn-${s.id}`} className="block font-semibold">
                Nota interna
              </label>
              <input id={`sn-${s.id}`} value={nota} maxLength={1000} onChange={(e) => setNota(e.target.value)} className={`${control} min-h-11`} />
            </div>
            <button
              type="button"
              onClick={() => onGuardar(s.id, { nota: nota.trim() || null })}
              className="inline-flex min-h-11 items-center border px-4 text-sm font-semibold hover:bg-accent"
            >
              Guardar nota
            </button>
          </div>
        </div>
      </details>
    </li>
  )
}
