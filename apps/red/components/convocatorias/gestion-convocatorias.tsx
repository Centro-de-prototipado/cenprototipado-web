"use client"

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
import { EyeIcon, EyeOffIcon, PencilIcon, RefreshCwIcon, Trash2Icon } from "lucide-react"
import { Aviso, BotonPrincipal, Campo, mensajeError, useSupabase } from "@cen/auth"
import { tipo } from "@/components/ui/tipografia"
import {
  AREAS_CONVOCATORIA,
  COLUMNAS_CONVOCATORIA,
  DIRIGIDO_A,
  URL_RECOLECTOR,
  fechaLarga,
  hoyISO,
  type AreaConvocatoria,
  type Convocatoria,
  type DirigidoA,
} from "@/lib/convocatorias"

const boton = "inline-flex min-h-9 items-center gap-1.5 border px-3 text-xs font-semibold hover:bg-accent disabled:opacity-50"

type Borrador = {
  id: string | null
  titulo: string
  entidad: string
  url: string
  descripcion: string
  apertura: string
  cierre: string
  monto_texto: string
  dirigido_a: DirigidoA[]
  areas: AreaConvocatoria[]
}

const VACIO: Borrador = { id: null, titulo: "", entidad: "", url: "", descripcion: "", apertura: "", cierre: "", monto_texto: "", dirigido_a: [], areas: [] }

/** Coordinación: publicar, editar, ocultar y borrar convocatorias; actualizar el recolector. */
export function GestionConvocatorias() {
  const sb = useSupabase()
  const red = useMemo(() => sb.schema("red"), [sb])
  const [lista, setLista] = useState<Convocatoria[] | null>(null)
  const [recolector, setRecolector] = useState<{ fuente: string; ultima_ejecucion: string; resultado: string | null }[]>([])
  const [borrador, setBorrador] = useState<Borrador>(VACIO)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<{ tipo: "exito" | "error"; texto: string } | null>(null)
  const [ocupado, setOcupado] = useState<string | null>(null)

  const leer = useCallback(
    () =>
      Promise.all([
        red.from("convocatorias").select(COLUMNAS_CONVOCATORIA).order("created_at", { ascending: false }).limit(300),
        red.from("recolector").select("fuente, ultima_ejecucion, resultado"),
      ]),
    [red]
  )
  const aplicar = useCallback(([c, r]: Awaited<ReturnType<typeof leer>>) => {
    setLista((c.data as Convocatoria[]) ?? [])
    setRecolector((r.data as typeof recolector) ?? [])
  }, [])

  useEffect(() => {
    let vigente = true
    leer().then((r) => vigente && aplicar(r))
    return () => {
      vigente = false
    }
  }, [leer, aplicar])
  const recargar = async () => aplicar(await leer())

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const nuevos: Record<string, string> = {}
    if (borrador.titulo.trim().length < 5) nuevos.titulo = "Escribe el nombre de la convocatoria."
    if (borrador.entidad.trim().length < 2) nuevos.entidad = "Escribe la entidad que la abre."
    if (!/^https?:\/\/\S+$/.test(borrador.url.trim())) nuevos.url = "Pega el enlace de la página oficial (empieza por https://)."
    setErrores(nuevos)
    if (Object.keys(nuevos).length) {
      document.getElementById(`cv-${Object.keys(nuevos)[0]}`)?.focus()
      return
    }
    setOcupado("form")
    const fila = {
      titulo: borrador.titulo.trim(),
      entidad: borrador.entidad.trim(),
      url: borrador.url.trim(),
      descripcion: borrador.descripcion.trim() || null,
      apertura: borrador.apertura || null,
      cierre: borrador.cierre || null,
      monto_texto: borrador.monto_texto.trim() || null,
      dirigido_a: borrador.dirigido_a,
      areas: borrador.areas,
    }
    const { error } = borrador.id
      ? await red.from("convocatorias").update(fila).eq("id", borrador.id)
      : await red.from("convocatorias").insert(fila)
    setOcupado(null)
    if (error) return setAviso({ tipo: "error", texto: error.code === "23505" ? "Esa convocatoria ya está en el banco (mismo enlace)." : mensajeError(error) })
    setAviso({ tipo: "exito", texto: borrador.id ? "Convocatoria actualizada." : "Convocatoria publicada en el banco." })
    setBorrador(VACIO)
    recargar()
  }

  async function ocultar(c: Convocatoria) {
    setOcupado(c.id)
    const { error } = await red.from("convocatorias").update({ oculta: !c.oculta }).eq("id", c.id)
    setOcupado(null)
    if (error) setAviso({ tipo: "error", texto: mensajeError(error) })
    recargar()
  }

  async function borrar(c: Convocatoria) {
    if (!window.confirm(`¿Borrar «${c.titulo}» del banco? No se puede deshacer.`)) return
    setOcupado(c.id)
    const { error } = await red.from("convocatorias").delete().eq("id", c.id)
    setOcupado(null)
    if (error) setAviso({ tipo: "error", texto: mensajeError(error) })
    recargar()
  }

  async function actualizarAhora() {
    setOcupado("recolector")
    try {
      const r = await fetch(URL_RECOLECTOR, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })
      const res = (await r.json().catch(() => ({}))) as Record<string, string>
      setAviso({ tipo: r.ok ? "exito" : "error", texto: Object.entries(res).map(([f, t]) => `${f}: ${t}`).join(" ") || "Listo." })
    } catch {
      setAviso({ tipo: "error", texto: "No se pudo ejecutar el recolector." })
    }
    setOcupado(null)
    recargar()
  }

  const marcar = <K extends "dirigido_a" | "areas">(campo: K, valor: Borrador[K][number]) =>
    setBorrador((b) => {
      const actual = b[campo] as string[]
      return { ...b, [campo]: actual.includes(valor) ? actual.filter((v) => v !== valor) : [...actual, valor] }
    })

  const hoy = hoyISO()
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className={tipo.h3}>Banco de convocatorias</h2>
          <p className={`mt-1 ${tipo.textoTarjeta}`}>
            Las de Minciencias, iNNpulsa y Fondo Emprender se recogen solas cada día. Las demás se publican aquí, con el enlace a la página oficial.
          </p>
          {recolector.map((r) => (
            <p key={r.fuente} className="m-0 mt-1 text-xs text-muted-foreground">
              {r.fuente}: {fechaLarga(r.ultima_ejecucion)} · {r.resultado}
            </p>
          ))}
        </div>
        <button type="button" onClick={actualizarAhora} disabled={ocupado === "recolector"} className={boton}>
          <RefreshCwIcon className={`size-4 ${ocupado === "recolector" ? "animate-spin" : ""}`} aria-hidden="true" /> Actualizar ahora
        </button>
      </div>

      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}

      <form onSubmit={guardar} noValidate className="iso-panel grid gap-4 p-5 sm:grid-cols-2">
        <p className="m-0 font-semibold sm:col-span-2">{borrador.id ? "Editar convocatoria" : "Publicar una convocatoria"}</p>
        <div className="sm:col-span-2">
          <Campo id="cv-titulo" etiqueta="Nombre" value={borrador.titulo} onChange={(e) => setBorrador((b) => ({ ...b, titulo: e.target.value }))} error={errores.titulo} />
        </div>
        <Campo id="cv-entidad" etiqueta="Entidad" placeholder="Minciencias, SENA, Gobernación…" value={borrador.entidad} onChange={(e) => setBorrador((b) => ({ ...b, entidad: e.target.value }))} error={errores.entidad} />
        <Campo id="cv-url" etiqueta="Enlace a la página oficial" type="url" spellCheck={false} value={borrador.url} onChange={(e) => setBorrador((b) => ({ ...b, url: e.target.value }))} error={errores.url} />
        <Campo id="cv-apertura" etiqueta="Apertura (opcional)" type="date" value={borrador.apertura} onChange={(e) => setBorrador((b) => ({ ...b, apertura: e.target.value }))} />
        <Campo id="cv-cierre" etiqueta="Cierre (opcional)" type="date" value={borrador.cierre} onChange={(e) => setBorrador((b) => ({ ...b, cierre: e.target.value }))} />
        <div className="sm:col-span-2">
          <Campo id="cv-monto" etiqueta="Recursos o monto (opcional)" placeholder="Hasta $50.000.000 por proyecto" value={borrador.monto_texto} onChange={(e) => setBorrador((b) => ({ ...b, monto_texto: e.target.value }))} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="cv-descripcion" className="block text-sm font-semibold">
            Resumen (opcional)
          </label>
          <textarea
            id="cv-descripcion"
            rows={3}
            maxLength={3000}
            value={borrador.descripcion}
            onChange={(e) => setBorrador((b) => ({ ...b, descripcion: e.target.value }))}
            className="block w-full border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>
        <fieldset className="sm:col-span-2">
          <legend className="mb-2 text-sm font-semibold">¿Quién puede aplicar?</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            {Object.entries(DIRIGIDO_A).map(([k, v]) => (
              <label key={k} className="inline-flex min-h-10 items-center gap-2 text-sm">
                <input type="checkbox" checked={borrador.dirigido_a.includes(k as DirigidoA)} onChange={() => marcar("dirigido_a", k as DirigidoA)} className="size-4 accent-[var(--primary)]" />
                {v}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="sm:col-span-2">
          <legend className="mb-2 text-sm font-semibold">Áreas</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            {Object.entries(AREAS_CONVOCATORIA).map(([k, v]) => (
              <label key={k} className="inline-flex min-h-10 items-center gap-2 text-sm">
                <input type="checkbox" checked={borrador.areas.includes(k as AreaConvocatoria)} onChange={() => marcar("areas", k as AreaConvocatoria)} className="size-4 accent-[var(--primary)]" />
                {v}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <BotonPrincipal type="submit" disabled={ocupado === "form"} className="w-auto">
            {borrador.id ? "Guardar cambios" : "Publicar convocatoria"}
          </BotonPrincipal>
          {borrador.id && (
            <button type="button" onClick={() => setBorrador(VACIO)} className={boton}>
              Cancelar
            </button>
          )}
        </div>
      </form>

      {lista === null ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : lista.length === 0 ? (
        <p className="border border-dashed p-5 text-sm text-muted-foreground">Aún no hay convocatorias en el banco.</p>
      ) : (
        <ul className="divide-y border">
          {lista.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline">
                  {c.titulo}
                </a>
                <p className="m-0 text-xs text-muted-foreground">
                  {c.entidad} · {c.fuente === "manual" ? "publicada a mano" : `recogida de ${c.fuente}`}
                  {c.cierre && ` · ${c.cierre < hoy ? "cerró" : "cierra"} el ${fechaLarga(c.cierre)}`}
                  {c.oculta && " · Oculta"}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setBorrador({
                    id: c.id,
                    titulo: c.titulo,
                    entidad: c.entidad,
                    url: c.url,
                    descripcion: c.descripcion ?? "",
                    apertura: c.apertura ?? "",
                    cierre: c.cierre ?? "",
                    monto_texto: c.monto_texto ?? "",
                    dirigido_a: c.dirigido_a,
                    areas: c.areas,
                  })
                }
                className={boton}
              >
                <PencilIcon className="size-4" aria-hidden="true" /> Editar<span className="sr-only"> «{c.titulo}»</span>
              </button>
              <button type="button" onClick={() => ocultar(c)} disabled={ocupado === c.id} className={boton}>
                {c.oculta ? <EyeIcon className="size-4" aria-hidden="true" /> : <EyeOffIcon className="size-4" aria-hidden="true" />}
                {c.oculta ? "Mostrar" : "Ocultar"}
                <span className="sr-only"> «{c.titulo}»</span>
              </button>
              <button type="button" onClick={() => borrar(c)} disabled={ocupado === c.id} className={boton}>
                <Trash2Icon className="size-4" aria-hidden="true" /> Borrar<span className="sr-only"> «{c.titulo}»</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
