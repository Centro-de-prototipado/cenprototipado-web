"use client"

import { useRef, useState } from "react"
import { LoaderCircleIcon, UploadIcon } from "lucide-react"
import { Aviso, useSupabase } from "@cen/auth"
import { CENTRO_URL } from "@/lib/site-config"

export type ArchivoSubido = { url: string; nombre: string; tipo: string }
export type CarpetaR2 = "aulas" | "proyectos" | "cotizaciones"

/** Sube un archivo a R2: el sitio del Centro firma la subida y el navegador hace el PUT. */
export async function subirArchivoR2(archivo: File, carpeta: CarpetaR2, token: string): Promise<ArchivoSubido> {
  const tipo = archivo.type || "application/octet-stream"
  const r = await fetch(`${CENTRO_URL}/api/archivos`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ nombre: archivo.name, tipo, tamano: archivo.size, carpeta }),
  })
  const res = (await r.json().catch(() => ({}))) as { subida?: string; url?: string; error?: string }
  if (!r.ok || !res.subida || !res.url) throw new Error(res.error ?? "No se pudo preparar la subida.")
  const put = await fetch(res.subida, { method: "PUT", headers: { "Content-Type": tipo }, body: archivo })
  if (!put.ok) throw new Error(`No se pudo subir «${archivo.name}».`)
  return { url: res.url, nombre: archivo.name, tipo }
}

/**
 * Botón para subir archivos a Cloudflare R2. El sitio del Centro firma la subida
 * (/api/archivos, solo coordinación y gestores de aula) y el navegador sube el archivo
 * directo al almacenamiento. Con `varios` se pueden elegir varios archivos a la vez.
 */
export function SubirArchivo({
  carpeta,
  onSubido,
  aceptar,
  texto = "Subir archivo",
  varios = false,
  deshabilitado = false,
}: {
  carpeta: CarpetaR2
  onSubido: (a: ArchivoSubido) => void
  aceptar?: string
  texto?: string
  varios?: boolean
  deshabilitado?: boolean
}) {
  const sb = useSupabase()
  const input = useRef<HTMLInputElement>(null)
  const [progreso, setProgreso] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function subirUno(archivo: File, token: string) {
    onSubido(await subirArchivoR2(archivo, carpeta, token))
  }

  async function subir(archivos: File[]) {
    setError(null)
    try {
      const { data } = await sb.auth.getSession()
      const token = data.session?.access_token
      if (!token) throw new Error("Inicia sesión de nuevo.")
      for (const [i, a] of archivos.entries()) {
        setProgreso(archivos.length > 1 ? `Subiendo ${i + 1} de ${archivos.length}…` : "Subiendo…")
        await subirUno(a, token)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo subir el archivo.")
    } finally {
      setProgreso(null)
      if (input.current) input.current.value = ""
    }
  }

  const ocupado = progreso !== null || deshabilitado
  return (
    <div className="space-y-2">
      <label className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 border px-3 text-xs font-semibold hover:bg-accent has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
        {progreso ? (
          <LoaderCircleIcon className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <UploadIcon className="size-4" aria-hidden="true" />
        )}
        {progreso ?? texto}
        <input
          ref={input}
          type="file"
          accept={aceptar}
          multiple={varios}
          disabled={ocupado}
          className="sr-only"
          onChange={(e) => {
            const lista = Array.from(e.target.files ?? [])
            if (lista.length) subir(lista)
          }}
        />
      </label>
      {error && <Aviso tipo="error">{error}</Aviso>}
    </div>
  )
}
