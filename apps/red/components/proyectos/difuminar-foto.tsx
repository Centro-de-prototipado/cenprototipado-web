"use client"

import { useEffect, useRef, useState, type PointerEvent } from "react"
import { LoaderCircleIcon, RotateCcwIcon, Undo2Icon, XIcon } from "lucide-react"
import { Aviso, BotonPrincipal, BotonSecundario, useSupabase } from "@cen/auth"
import { subirArchivoR2 } from "@/components/ui/subir-archivo"

const LADO_MAX = 1600
const PASOS_DESHACER = 15

/**
 * Editor para difuminar partes de una foto (rostros, nombres, etc.). Se pinta con el mouse o el dedo
 * sobre la zona a ocultar; al guardar, la foto nueva se sube a R2 y reemplaza a la anterior en la galería.
 */
export function DifuminarFoto({ url, onListo, onCerrar }: { url: string; onListo: (nueva: string) => void; onCerrar: () => void }) {
  const sb = useSupabase()
  const dialogo = useRef<HTMLDialogElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const difuso = useRef<HTMLCanvasElement | null>(null)
  const original = useRef<ImageData | null>(null)
  const historial = useRef<ImageData[]>([])
  const pintando = useRef(false)
  const ultimo = useRef<{ x: number; y: number } | null>(null)
  const [pincel, setPincel] = useState(6)
  const [estado, setEstado] = useState<"cargando" | "listo" | "guardando" | "error">("cargando")
  const [error, setError] = useState("")
  const [pasos, setPasos] = useState(0)

  useEffect(() => {
    dialogo.current?.showModal()
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      const c = lienzo.current
      if (!c) return
      const escala = Math.min(1, LADO_MAX / Math.max(img.naturalWidth, img.naturalHeight))
      c.width = Math.round(img.naturalWidth * escala)
      c.height = Math.round(img.naturalHeight * escala)
      const ctx = c.getContext("2d", { willReadFrequently: true })!
      ctx.drawImage(img, 0, 0, c.width, c.height)
      original.current = ctx.getImageData(0, 0, c.width, c.height)
      prepararDifuso(c)
      setEstado("listo")
    }
    img.onerror = () => {
      setEstado("error")
      setError("No se pudo abrir la foto para editarla.")
    }
    img.src = url
  }, [url])

  /** Copia muy pixelada y borrosa de la foto actual: es lo que se "pinta" encima. */
  function prepararDifuso(c: HTMLCanvasElement) {
    const bloque = Math.max(10, Math.round(Math.max(c.width, c.height) / 45))
    const chico = document.createElement("canvas")
    chico.width = Math.max(1, Math.round(c.width / bloque))
    chico.height = Math.max(1, Math.round(c.height / bloque))
    const cc = chico.getContext("2d")!
    cc.imageSmoothingEnabled = true
    cc.drawImage(c, 0, 0, chico.width, chico.height)
    const grande = document.createElement("canvas")
    grande.width = c.width
    grande.height = c.height
    const gc = grande.getContext("2d")!
    gc.imageSmoothingEnabled = true
    gc.drawImage(chico, 0, 0, c.width, c.height)
    difuso.current = grande
  }

  const radio = () => {
    const c = lienzo.current!
    return (Math.max(c.width, c.height) * pincel) / 100
  }

  function punto(e: PointerEvent<HTMLCanvasElement>) {
    const c = lienzo.current!
    const r = c.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * c.width) / r.width, y: ((e.clientY - r.top) * c.height) / r.height }
  }

  function pintar(desde: { x: number; y: number }, hasta: { x: number; y: number }) {
    const c = lienzo.current!
    const ctx = c.getContext("2d")!
    const rad = radio()
    const dist = Math.hypot(hasta.x - desde.x, hasta.y - desde.y)
    const n = Math.max(1, Math.ceil(dist / (rad / 3)))
    ctx.save()
    ctx.beginPath()
    for (let i = 0; i <= n; i++) {
      const x = desde.x + ((hasta.x - desde.x) * i) / n
      const y = desde.y + ((hasta.y - desde.y) * i) / n
      ctx.moveTo(x + rad, y)
      ctx.arc(x, y, rad, 0, Math.PI * 2)
    }
    ctx.clip()
    ctx.drawImage(difuso.current!, 0, 0)
    ctx.restore()
  }

  function empezar(e: PointerEvent<HTMLCanvasElement>) {
    if (estado !== "listo") return
    const c = lienzo.current!
    historial.current = [...historial.current, c.getContext("2d")!.getImageData(0, 0, c.width, c.height)].slice(-PASOS_DESHACER)
    setPasos(historial.current.length)
    c.setPointerCapture(e.pointerId)
    pintando.current = true
    const p = punto(e)
    ultimo.current = p
    pintar(p, p)
  }

  function mover(e: PointerEvent<HTMLCanvasElement>) {
    if (!pintando.current || !ultimo.current) return
    const p = punto(e)
    pintar(ultimo.current, p)
    ultimo.current = p
  }

  function terminar() {
    pintando.current = false
    ultimo.current = null
  }

  function deshacer() {
    const previo = historial.current.pop()
    if (!previo) return
    lienzo.current!.getContext("2d")!.putImageData(previo, 0, 0)
    setPasos(historial.current.length)
  }

  function reiniciar() {
    if (!original.current) return
    lienzo.current!.getContext("2d")!.putImageData(original.current, 0, 0)
    historial.current = []
    setPasos(0)
  }

  async function guardar() {
    const c = lienzo.current!
    setEstado("guardando")
    setError("")
    try {
      const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/webp", 0.82))
      if (!blob) throw new Error("No se pudo preparar la foto.")
      const { data } = await sb.auth.getSession()
      const token = data.session?.access_token
      if (!token) throw new Error("Inicia sesión de nuevo.")
      const subido = await subirArchivoR2(new File([blob], `foto-difuminada-${Date.now()}.webp`, { type: "image/webp" }), "proyectos", token)
      onListo(subido.url)
      cerrar()
    } catch (e) {
      setEstado("listo")
      setError(e instanceof Error ? e.message : "No se pudo guardar la foto.")
    }
  }

  function cerrar() {
    dialogo.current?.close()
    onCerrar()
  }

  return (
    <dialog
      ref={dialogo}
      onCancel={(e) => {
        e.preventDefault()
        if (estado !== "guardando") cerrar()
      }}
      aria-labelledby="difuminar-titulo"
      className="m-auto w-[min(56rem,calc(100vw-2rem))] max-w-none border bg-background p-0 text-foreground backdrop:bg-black/70"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id="difuminar-titulo" className="m-0 text-lg font-bold">
              Difuminar partes de la foto
            </h3>
            <p className="m-0 mt-1 text-sm text-muted-foreground">
              Pasa el mouse con el botón presionado (o el dedo) sobre las caras o datos que quieras ocultar.
            </p>
          </div>
          <button
            type="button"
            onClick={cerrar}
            disabled={estado === "guardando"}
            aria-label="Cerrar sin guardar"
            className="grid size-9 shrink-0 place-items-center border hover:bg-muted disabled:opacity-40"
          >
            <XIcon className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="relative grid min-h-48 place-items-center bg-black/40">
          {estado === "cargando" && <LoaderCircleIcon className="absolute size-8 animate-spin text-muted-foreground" aria-label="Cargando la foto" />}
          <canvas
            ref={lienzo}
            onPointerDown={empezar}
            onPointerMove={mover}
            onPointerUp={terminar}
            onPointerCancel={terminar}
            aria-label="Foto para difuminar"
            className="max-h-[60vh] max-w-full cursor-crosshair touch-none"
          />
        </div>

        {error && <Aviso tipo="error">{error}</Aviso>}

        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="difuminar-pincel" className="text-sm font-semibold">
            Tamaño del pincel
          </label>
          <input
            id="difuminar-pincel"
            type="range"
            min={2}
            max={15}
            value={pincel}
            onChange={(e) => setPincel(Number(e.target.value))}
            className="w-40 accent-primary"
          />
          <button type="button" onClick={deshacer} disabled={pasos === 0 || estado !== "listo"} className="inline-flex min-h-9 items-center gap-1.5 border px-3 text-sm hover:bg-muted disabled:opacity-40">
            <Undo2Icon className="size-4" aria-hidden="true" /> Deshacer
          </button>
          <button type="button" onClick={reiniciar} disabled={estado !== "listo"} className="inline-flex min-h-9 items-center gap-1.5 border px-3 text-sm hover:bg-muted disabled:opacity-40">
            <RotateCcwIcon className="size-4" aria-hidden="true" /> Empezar de nuevo
          </button>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <BotonSecundario type="button" onClick={cerrar} disabled={estado === "guardando"} className="w-auto">
            Cancelar
          </BotonSecundario>
          <BotonPrincipal type="button" onClick={guardar} disabled={estado !== "listo"} className="w-auto">
            {estado === "guardando" ? "Guardando…" : "Usar esta foto"}
          </BotonPrincipal>
        </div>
        <p className="m-0 text-xs text-muted-foreground">
          La foto difuminada reemplaza a la anterior. Recuerda darle «Guardar» al proyecto para que el cambio quede.
        </p>
      </div>
    </dialog>
  )
}
