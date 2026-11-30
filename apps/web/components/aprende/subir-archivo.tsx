"use client"

import { useRef, useState } from "react"
import { LoaderCircleIcon, UploadIcon } from "lucide-react"
import { Aviso, useSupabase } from "@cen/auth"

export type ArchivoSubido = { url: string; nombre: string; tipo: string }

/**
 * Botón para subir un archivo a Cloudflare R2 (solo coordinación). Pide al servidor una
 * URL firmada y sube el archivo directo desde el navegador.
 */
export function SubirArchivo({
  carpeta,
  onSubido,
  aceptar,
  texto = "Subir archivo",
}: {
  carpeta: "cursos" | "charlas" | "aulas" | "proyectos"
  onSubido: (a: ArchivoSubido) => void
  aceptar?: string
  texto?: string
}) {
  const sb = useSupabase()
  const input = useRef<HTMLInputElement>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function subir(archivo: File) {
    setSubiendo(true)
    setError(null)
    try {
      const { data } = await sb.auth.getSession()
      const token = data.session?.access_token
      if (!token) throw new Error("Inicia sesión de nuevo.")
      const tipo = archivo.type || "application/octet-stream"
      const r = await fetch("/api/archivos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nombre: archivo.name,
          tipo,
          tamano: archivo.size,
          carpeta,
        }),
      })
      const res = (await r.json()) as {
        subida?: string
        url?: string
        error?: string
      }
      if (!r.ok || !res.subida || !res.url)
        throw new Error(res.error ?? "No se pudo preparar la subida.")
      const put = await fetch(res.subida, {
        method: "PUT",
        headers: { "Content-Type": tipo },
        body: archivo,
      })
      if (!put.ok) throw new Error("No se pudo subir el archivo.")
      onSubido({ url: res.url, nombre: archivo.name, tipo })
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo subir el archivo.")
    } finally {
      setSubiendo(false)
      if (input.current) input.current.value = ""
    }
  }

  return (
    <div className="space-y-2">
      <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 border px-3 text-xs font-semibold hover:bg-muted has-[:disabled]:cursor-wait has-[:disabled]:opacity-60">
        {subiendo ? (
          <LoaderCircleIcon
            className="size-4 animate-spin"
            aria-hidden="true"
          />
        ) : (
          <UploadIcon className="size-4" aria-hidden="true" />
        )}
        {subiendo ? "Subiendo…" : texto}
        <input
          ref={input}
          type="file"
          accept={aceptar}
          disabled={subiendo}
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) subir(f)
          }}
        />
      </label>
      {error && <Aviso tipo="error">{error}</Aviso>}
    </div>
  )
}
