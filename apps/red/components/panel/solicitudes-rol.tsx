"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { CheckIcon, XIcon } from "lucide-react"
import { Aviso, mensajeError, useSupabase } from "@cen/auth"
import { tipo } from "@/components/ui/tipografia"
import { ETIQUETA_ROL, type RolRed } from "./use-roles"

type Solicitud = {
  id: number
  nombre: string | null
  email: string
  rol: RolRed
  aula_nombre: string | null
  cargo: string | null
  mensaje: string | null
  created_at: string
}

const fecha = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "short",
  year: "numeric",
})

/** Solicitudes de rol pendientes: el Centro verifica a la persona y aprueba o rechaza. */
export function SolicitudesRol({
  esAdmin,
  onCambio,
}: {
  esAdmin: boolean
  onCambio: () => void
}) {
  const sb = useSupabase()
  const red = useMemo(() => sb.schema("red"), [sb])
  const [lista, setLista] = useState<Solicitud[] | null>(null)
  const [aviso, setAviso] = useState<{
    tipo: "exito" | "error"
    texto: string
  } | null>(null)
  const [ocupado, setOcupado] = useState<number | null>(null)

  const cargar = useCallback(async () => {
    const { data } = await red.rpc("listar_solicitudes_rol")
    setLista((data as Solicitud[]) ?? [])
  }, [red])

  useEffect(() => {
    let vigente = true
    red.rpc("listar_solicitudes_rol").then(({ data }) => {
      if (vigente) setLista((data as Solicitud[]) ?? [])
    })
    return () => {
      vigente = false
    }
  }, [red])

  async function resolver(s: Solicitud, aprobar: boolean) {
    let nota: string | null = null
    if (!aprobar) {
      nota = window.prompt(
        `Motivo para no aprobar a ${s.nombre || s.email} (opcional, lo verá la persona):`,
        ""
      )
      if (nota === null) return
    }
    setOcupado(s.id)
    const { error } = await red.rpc("resolver_solicitud_rol", {
      p_id: s.id,
      p_aprobar: aprobar,
      p_nota: nota,
    })
    setOcupado(null)
    const quien = s.nombre || s.email
    setAviso(
      error
        ? { tipo: "error", texto: mensajeError(error) }
        : {
            tipo: "exito",
            texto: aprobar
              ? `${quien} ya tiene el rol de ${ETIQUETA_ROL[s.rol].toLowerCase()}.`
              : `Se rechazó la solicitud de ${quien}.`,
          }
    )
    await cargar()
    if (!error && aprobar) onCambio()
  }

  return (
    <section aria-labelledby="solicitudes-titulo" className="mb-10">
      <h2 id="solicitudes-titulo" className={tipo.h3}>
        Solicitudes de rol{" "}
        {lista && lista.length > 0 && (
          <span className="text-link">({lista.length})</span>
        )}
      </h2>
      <p className={`mt-1 ${tipo.textoTarjeta}`}>
        Personas registradas que piden ser gestoras de un aula o coordinar la
        red. Verifica quién es antes de aprobar.
      </p>
      {aviso && (
        <div className="mt-3">
          <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>
        </div>
      )}
      {lista === null ? null : lista.length === 0 ? (
        <p className="mt-3 border border-dashed p-5 text-sm text-muted-foreground">
          No hay solicitudes pendientes.
        </p>
      ) : (
        <ul className="mt-3 divide-y border">
          {lista.map((s) => {
            const puede = s.rol === "gestor" || esAdmin
            return (
              <li
                key={s.id}
                className="flex flex-wrap items-start gap-3 px-4 py-3 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    {s.nombre || "Sin nombre"}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {s.email}
                  </span>
                  <span className="mt-1 block">
                    {ETIQUETA_ROL[s.rol]}
                    {s.aula_nombre ? ` · ${s.aula_nombre}` : ""}
                    {s.cargo ? ` · ${s.cargo}` : ""}
                  </span>
                  {s.mensaje && (
                    <span className="mt-1 block text-muted-foreground">
                      «{s.mensaje}»
                    </span>
                  )}
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {fecha.format(new Date(s.created_at))}
                  </span>
                </div>
                {puede ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => resolver(s, true)}
                      disabled={ocupado === s.id}
                      className="inline-flex min-h-9 items-center gap-1.5 bg-primary px-3 text-xs font-semibold text-neutral-950 disabled:opacity-50"
                    >
                      <CheckIcon className="size-4" aria-hidden="true" />
                      Aprobar
                      <span className="sr-only"> a {s.nombre || s.email}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => resolver(s, false)}
                      disabled={ocupado === s.id}
                      className="inline-flex min-h-9 items-center gap-1.5 border px-3 text-xs font-semibold hover:bg-red-500/10 disabled:opacity-50"
                    >
                      <XIcon className="size-4" aria-hidden="true" />
                      Rechazar
                      <span className="sr-only"> a {s.nombre || s.email}</span>
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Solo la administración aprueba coordinadores.
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
