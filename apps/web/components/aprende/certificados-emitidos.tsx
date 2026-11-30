"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { CheckIcon, DownloadIcon, PencilIcon, XIcon } from "lucide-react"
import { Aviso, mensajeError, useSupabase } from "@cen/auth"
import { urlCertificadoPdf } from "@/lib/aprende/credenciales"

type Emitido = { codigo: string; nombre: string }

/**
 * Certificados ya emitidos de una charla o un curso. La coordinación puede corregir el
 * nombre que aparece en cada uno (por ejemplo, tildes o un segundo apellido).
 */
export function CertificadosEmitidos({
  campo,
  id,
  version,
}: {
  campo: "charla_id" | "curso_id"
  id: string
  version?: number
}) {
  const sb = useSupabase()
  const aprende = useMemo(() => sb.schema("aprende"), [sb])
  const [lista, setLista] = useState<Emitido[] | null>(null)
  const [editando, setEditando] = useState<string | null>(null)
  const [nombre, setNombre] = useState("")
  const [aviso, setAviso] = useState<{
    tipo: "exito" | "error"
    texto: string
  } | null>(null)

  const leer = useCallback(
    () =>
      aprende
        .from("credenciales")
        .select("codigo, nombre")
        .eq(campo, id)
        .order("nombre"),
    [aprende, campo, id]
  )

  useEffect(() => {
    let vigente = true
    leer().then(({ data }) => {
      if (vigente) setLista((data as Emitido[]) ?? [])
    })
    return () => {
      vigente = false
    }
  }, [leer, version])

  async function guardar(codigo: string) {
    const { error } = await aprende.rpc("editar_nombre_credencial", {
      p_codigo: codigo,
      p_nombre: nombre,
    })
    if (error) return setAviso({ tipo: "error", texto: mensajeError(error) })
    setAviso({ tipo: "exito", texto: "Nombre corregido en el certificado." })
    setEditando(null)
    const { data } = await leer()
    setLista((data as Emitido[]) ?? [])
  }

  if (lista === null) return null
  if (lista.length === 0)
    return (
      <p className="text-sm text-muted-foreground">
        Aún no hay certificados emitidos.
      </p>
    )

  return (
    <div className="flex flex-col gap-3">
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
      <ul className="divide-y border">
        {lista.map((c) => (
          <li
            key={c.codigo}
            className="flex flex-wrap items-center gap-3 px-4 py-2.5"
          >
            {editando === c.codigo ? (
              <>
                <label htmlFor={`nombre-${c.codigo}`} className="sr-only">
                  Nombre en el certificado {c.codigo}
                </label>
                <input
                  id={`nombre-${c.codigo}`}
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") guardar(c.codigo)
                    if (e.key === "Escape") setEditando(null)
                  }}
                  autoFocus
                  className="min-h-10 min-w-0 flex-1 border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                />
                <button
                  type="button"
                  onClick={() => guardar(c.codigo)}
                  className="inline-flex min-h-9 items-center gap-1 border px-3 text-xs font-semibold hover:bg-muted"
                >
                  <CheckIcon className="size-4" aria-hidden="true" /> Guardar
                </button>
                <button
                  type="button"
                  onClick={() => setEditando(null)}
                  className="inline-flex min-h-9 items-center gap-1 border px-3 text-xs font-semibold hover:bg-muted"
                >
                  <XIcon className="size-4" aria-hidden="true" /> Cancelar
                </button>
              </>
            ) : (
              <>
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-sm font-semibold">{c.nombre}</p>
                  <Link
                    href={`/verificar/${c.codigo}`}
                    className="font-mono text-xs text-muted-foreground hover:underline"
                  >
                    {c.codigo}
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditando(c.codigo)
                    setNombre(c.nombre)
                    setAviso(null)
                  }}
                  className="inline-flex min-h-9 items-center gap-1 border px-3 text-xs font-semibold hover:bg-muted"
                >
                  <PencilIcon className="size-4" aria-hidden="true" /> Corregir
                  nombre<span className="sr-only"> de {c.nombre}</span>
                </button>
                <a
                  href={urlCertificadoPdf(c.codigo)}
                  className="inline-flex min-h-9 items-center gap-1 border px-3 text-xs font-semibold hover:bg-muted"
                >
                  <DownloadIcon className="size-4" aria-hidden="true" /> PDF
                  <span className="sr-only"> de {c.nombre}</span>
                </a>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
