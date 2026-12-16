"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react"
import { SendIcon, XIcon } from "lucide-react"
import {
  Aviso,
  BotonPrincipal,
  Campo,
  mensajeError,
  useSupabase,
} from "@cen/auth"

type Solicitud = {
  id: number
  rol: "gestor" | "coordinador"
  estado: "pendiente" | "aprobada" | "rechazada"
  nota: string | null
  created_at: string
  aula: { nombre: string } | null
}
type Aula = { id: string; nombre: string }

const select =
  "block min-h-11 w-full border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

const ESTADO: Record<Solicitud["estado"], string> = {
  pendiente: "En revisión por el Centro",
  aprobada: "Aprobada",
  rechazada: "No aprobada",
}

/** Formulario para pedir al Centro un rol (gestor de un aula o coordinación) y estado de lo pedido. */
export function SolicitarRol({
  userId,
  onAprobada,
}: {
  userId: string
  onAprobada?: () => void
}) {
  const sb = useSupabase()
  const red = useMemo(() => sb.schema("red"), [sb])
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([])
  const [aulas, setAulas] = useState<Aula[]>([])
  const [rol, setRol] = useState<"gestor" | "coordinador">("gestor")
  const [aulaId, setAulaId] = useState("")
  const [cargo, setCargo] = useState("")
  const [mensaje, setMensaje] = useState("")
  const [errorAula, setErrorAula] = useState("")
  const [aviso, setAviso] = useState<{
    tipo: "exito" | "error"
    texto: string
  } | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [abierto, setAbierto] = useState(false)

  const leer = useCallback(
    () =>
      red
        .from("solicitudes_rol")
        .select("id, rol, estado, nota, created_at, aula:aulas(nombre)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(5),
    [red, userId]
  )

  useEffect(() => {
    let vigente = true
    Promise.all([
      leer(),
      red.from("aulas").select("id, nombre").order("nombre"),
    ]).then(([s, a]) => {
      if (!vigente) return
      const lista = (s.data as unknown as Solicitud[]) ?? []
      setSolicitudes(lista)
      setAulas((a.data as Aula[]) ?? [])
      if (lista.some((x) => x.estado === "aprobada")) onAprobada?.()
    })
    return () => {
      vigente = false
    }
  }, [leer, red, onAprobada])

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setAviso(null)
    if (rol === "gestor" && !aulaId) {
      setErrorAula("Elige el aula que gestionas.")
      document.getElementById("sol-aula")?.focus()
      return
    }
    setErrorAula("")
    setEnviando(true)
    const { data: fila, error } = await red
      .from("solicitudes_rol")
      .insert({
        rol,
        aula_id: rol === "gestor" ? aulaId : null,
        cargo: cargo.trim() || null,
        mensaje: mensaje.trim() || null,
      })
      .select("id")
      .single()
    if (fila)
      await sb.functions
        .invoke("correos-red", { body: { tipo: "rol", id: String(fila.id) } })
        .catch(() => null)
    setEnviando(false)
    if (error) {
      const repetida = error.code === "23505"
      setAviso({
        tipo: "error",
        texto: repetida
          ? "Ya tienes una solicitud igual en revisión."
          : error.code === "42501"
            ? "Ya tienes ese rol."
            : mensajeError(error),
      })
      return
    }
    setAviso({
      tipo: "exito",
      texto:
        "Solicitud enviada. El Centro la revisará y verás aquí la respuesta.",
    })
    setAbierto(false)
    setCargo("")
    setMensaje("")
    const { data } = await leer()
    setSolicitudes((data as unknown as Solicitud[]) ?? [])
  }

  async function cancelar(s: Solicitud) {
    const { error } = await red.from("solicitudes_rol").delete().eq("id", s.id)
    setAviso(
      error
        ? { tipo: "error", texto: mensajeError(error) }
        : { tipo: "exito", texto: "Solicitud cancelada." }
    )
    const { data } = await leer()
    setSolicitudes((data as unknown as Solicitud[]) ?? [])
  }

  return (
    <div className="mt-4 flex flex-col gap-3">
      {solicitudes.length > 0 && (
        <ul className="space-y-2 text-sm" aria-label="Tus solicitudes de rol">
          {solicitudes.map((s) => (
            <li
              key={s.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 border p-3"
            >
              <span>
                {s.rol === "gestor"
                  ? `Gestor de aula · ${s.aula?.nombre ?? ""}`
                  : "Coordinación de la red"}
              </span>
              <span
                className={
                  s.estado === "rechazada"
                    ? "text-destructive-foreground"
                    : "text-muted-foreground"
                }
              >
                {ESTADO[s.estado]}
                {s.nota ? ` · ${s.nota}` : ""}
              </span>
              {s.estado === "pendiente" && (
                <button
                  type="button"
                  onClick={() => cancelar(s)}
                  className="ml-auto inline-flex min-h-9 items-center gap-1.5 border px-3 text-xs font-semibold hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <XIcon className="size-4" aria-hidden="true" />
                  Cancelar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}

      {!abierto ? (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className="inline-flex min-h-10 w-fit items-center gap-2 border border-primary/60 px-3 text-sm font-semibold hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <SendIcon className="size-4" aria-hidden="true" />
          Solicitar un rol al Centro
        </button>
      ) : (
        <form
          onSubmit={enviar}
          noValidate
          className="flex flex-col gap-4 border p-4"
          aria-label="Solicitar un rol"
        >
          <p className="m-0 text-sm text-muted-foreground">
            ¿Gestionas un aula de la red? Pide el rol y el Centro lo verificará
            antes de activarlo.
          </p>
          <div className="space-y-1.5">
            <label htmlFor="sol-rol" className="block text-sm font-semibold">
              Rol que solicitas
            </label>
            <select
              id="sol-rol"
              className={select}
              value={rol}
              onChange={(e) =>
                setRol(e.target.value as "gestor" | "coordinador")
              }
            >
              <option value="gestor">Gestor de aula</option>
              <option value="coordinador">Coordinación de la red</option>
            </select>
          </div>
          {rol === "gestor" && (
            <div className="space-y-1.5">
              <label htmlFor="sol-aula" className="block text-sm font-semibold">
                Aula
              </label>
              <select
                id="sol-aula"
                className={select}
                value={aulaId}
                onChange={(e) => setAulaId(e.target.value)}
                aria-invalid={errorAula ? true : undefined}
                aria-describedby={errorAula ? "sol-aula-error" : undefined}
              >
                <option value="">Elige un aula…</option>
                {aulas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nombre}
                  </option>
                ))}
              </select>
              {errorAula && (
                <p
                  id="sol-aula-error"
                  className="text-sm text-destructive-foreground"
                >
                  {errorAula}
                </p>
              )}
            </div>
          )}
          <Campo
            id="sol-cargo"
            etiqueta="Cargo (opcional)"
            ayuda="Por ejemplo: docente de tecnología, rector, gestor del aula."
            value={cargo}
            onChange={(e) => setCargo(e.target.value)}
            maxLength={120}
          />
          <div className="space-y-1.5">
            <label
              htmlFor="sol-mensaje"
              className="block text-sm font-semibold"
            >
              Mensaje para el Centro{" "}
              <span className="font-normal text-muted-foreground">
                (opcional)
              </span>
            </label>
            <textarea
              id="sol-mensaje"
              rows={3}
              maxLength={500}
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
              className="block w-full border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <BotonPrincipal
              type="submit"
              disabled={enviando}
              className="w-auto"
            >
              {enviando ? "Enviando…" : "Enviar solicitud"}
            </BotonPrincipal>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              className="min-h-11 border px-4 text-sm font-semibold hover:bg-accent"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
