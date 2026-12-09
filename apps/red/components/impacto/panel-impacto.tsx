"use client"

import { useEffect, useMemo, useState, type FormEvent } from "react"
import Link from "next/link"
import { Trash2Icon } from "lucide-react"
import { Aviso, BotonPrincipal, mensajeError, useSupabase } from "@cen/auth"
import { tipo } from "@/components/ui/tipografia"

type Totales = {
  aulas: number
  aulas_proximas: number
  municipios: number
  proyectos: number
  cursos: number
  charlas: number
  certificados: number
  horas: number
  personas_formadas: number
  contactos: number
  cotizaciones: number
  solicitudes_aula: number
  convocatorias_abiertas: number
}

type FilaAula = {
  aula_id: string
  slug: string
  nombre: string
  municipio: string
  tipo: string
  proximamente: boolean
  proyectos: number
  cursos: number
  certificados: number
  horas: number
  contactos: number
  cotizaciones: number
}

type Mes = { mes: string; contactos: number; cotizaciones: number; ingresos: number }

const num = (n: number) => Number(n).toLocaleString("es-CO")
const pesos = (n: number) => `$${Number(n).toLocaleString("es-CO")}`
const nombreMes = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("es-CO", { month: "short", year: "2-digit" })

/** Panel público de impacto: totales de la red y tabla por aula (solo conteos). */
export function PanelImpacto() {
  const sb = useSupabase()
  const [totales, setTotales] = useState<Totales | null>(null)
  const [filas, setFilas] = useState<FilaAula[] | null>(null)
  const [orden, setOrden] = useState<keyof FilaAula>("horas")
  const [fallo, setFallo] = useState(false)

  useEffect(() => {
    let vigente = true
    const red = sb.schema("red")
    Promise.all([red.rpc("impacto_red"), red.rpc("impacto")]).then(([t, f]) => {
      if (!vigente) return
      if (t.error || f.error) return setFallo(true)
      setTotales((t.data as Totales) ?? null)
      setFilas((f.data as FilaAula[]) ?? [])
    })
    return () => {
      vigente = false
    }
  }, [sb])

  const ordenadas = useMemo(
    () =>
      [...(filas ?? [])]
        .filter((f) => !f.proximamente)
        .sort((a, b) => Number(b[orden]) - Number(a[orden]) || a.nombre.localeCompare(b.nombre, "es")),
    [filas, orden]
  )

  const tarjetas: [string, string][] = totales
    ? [
        [num(totales.aulas), "aulas en funcionamiento"],
        [num(totales.municipios), "municipios con aula"],
        [num(totales.personas_formadas), "personas certificadas"],
        [num(totales.horas), "horas de formación certificadas"],
        [num(totales.cursos + totales.charlas), "cursos y charlas"],
        [num(totales.proyectos), "proyectos publicados"],
        [num(totales.cotizaciones), "solicitudes de servicios"],
        [num(totales.contactos), "contactos a las aulas"],
      ]
    : []

  const columnas: [keyof FilaAula, string][] = [
    ["proyectos", "Proyectos"],
    ["cursos", "Cursos"],
    ["certificados", "Certificados"],
    ["horas", "Horas"],
    ["cotizaciones", "Solicitudes"],
    ["contactos", "Contactos"],
  ]

  if (fallo)
    return <p className="border border-dashed p-6 text-muted-foreground">No se pudieron cargar los indicadores. Intenta de nuevo más tarde.</p>

  return (
    <div className="flex flex-col gap-10">
      <ul aria-busy={totales === null} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {totales === null
          ? Array.from({ length: 8 }, (_, i) => <li key={i} className="iso-panel h-28 animate-pulse" />)
          : tarjetas.map(([valor, texto]) => (
              <li key={texto} className="iso-panel flex flex-col gap-1 p-5">
                <span className="text-3xl font-extrabold tabular-nums">{valor}</span>
                <span className={tipo.textoTarjeta}>{texto}</span>
              </li>
            ))}
      </ul>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className={tipo.h3}>Por aula</h2>
          <div className="flex items-center gap-2">
            <label htmlFor="imp-orden" className="text-sm font-semibold">
              Ordenar por
            </label>
            <select
              id="imp-orden"
              value={orden}
              onChange={(e) => setOrden(e.target.value as keyof FilaAula)}
              className="block min-h-11 border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {columnas.map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto border">
          <table className="w-full min-w-[44rem] border-collapse text-sm">
            <caption className="sr-only">Indicadores de cada aula de la red</caption>
            <thead className="bg-muted/60 text-left">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Aula
                </th>
                {columnas.map(([k, v]) => (
                  <th key={k} scope="col" aria-sort={orden === k ? "descending" : undefined} className="px-3 py-3 text-right font-semibold">
                    {v}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filas === null ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-muted-foreground">
                    Cargando…
                  </td>
                </tr>
              ) : (
                ordenadas.map((f) => (
                  <tr key={f.aula_id} className="border-t">
                    <th scope="row" className="px-4 py-3 text-left font-normal">
                      <Link href={`/aulas/${f.slug}`} className="font-semibold hover:underline">
                        {f.nombre}
                      </Link>
                      <span className="block text-xs text-muted-foreground">{f.municipio}</span>
                    </th>
                    {columnas.map(([k]) => (
                      <td key={k} className={`px-3 py-3 text-right tabular-nums ${Number(f[k]) === 0 ? "text-muted-foreground" : ""}`}>
                        {num(Number(f[k]))}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <p className="m-0 text-xs text-muted-foreground">
          Certificados y horas: cursos de cada aula y, para el Centro, también las charlas. Solicitudes: pedidos de servicios hechos con el cotizador.
          Contactos: clics en WhatsApp o correo de cada aula.
        </p>
      </div>
    </div>
  )
}

/** Últimos 12 meses, para la coordinación (toda la red) o el gestor (su aula). */
export function ImpactoMensual({ aulaId, titulo = "Últimos 12 meses" }: { aulaId?: string; titulo?: string }) {
  const sb = useSupabase()
  const [meses, setMeses] = useState<Mes[] | null>(null)

  useEffect(() => {
    let vigente = true
    sb.schema("red")
      .rpc("impacto_mensual", aulaId ? { p_aula: aulaId } : {})
      .then(({ data }) => vigente && setMeses((data as Mes[]) ?? []))
    return () => {
      vigente = false
    }
  }, [sb, aulaId])

  if (meses === null) return <p className="text-sm text-muted-foreground">Cargando…</p>
  if (meses.length === 0) return null
  const max = Math.max(1, ...meses.map((m) => Number(m.contactos) + Number(m.cotizaciones)))
  const totalIngresos = meses.reduce((s, m) => s + Number(m.ingresos), 0)
  return (
    <section aria-labelledby={`mensual-${aulaId ?? "red"}`} className="flex flex-col gap-4">
      <h2 id={`mensual-${aulaId ?? "red"}`} className={tipo.h3}>
        {titulo}
      </h2>
      <div className="flex flex-wrap gap-4 text-xs">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 bg-primary" aria-hidden="true" /> Solicitudes de servicios
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 bg-foreground/40" aria-hidden="true" /> Contactos
        </span>
        <span>Ingresos reportados en el periodo: {pesos(totalIngresos)}</span>
      </div>
      <ol className="m-0 grid h-40 list-none grid-cols-12 items-end gap-1.5 border-b p-0" aria-label="Solicitudes y contactos por mes">
        {meses.map((m) => {
          const c = Number(m.cotizaciones)
          const k = Number(m.contactos)
          return (
            <li key={m.mes} className="flex h-full flex-col justify-end" title={`${nombreMes(m.mes)}: ${c} solicitudes, ${k} contactos`}>
              <span className="sr-only">
                {nombreMes(m.mes)}: {c} solicitudes, {k} contactos, ingresos {pesos(Number(m.ingresos))}
              </span>
              <span className="block bg-foreground/40" style={{ height: `${(k / max) * 100}%` }} aria-hidden="true" />
              <span className="block bg-primary" style={{ height: `${(c / max) * 100}%` }} aria-hidden="true" />
            </li>
          )
        })}
      </ol>
      <div className="grid grid-cols-12 gap-1.5 text-center text-[10px] text-muted-foreground" aria-hidden="true">
        {meses.map((m) => (
          <span key={m.mes}>{nombreMes(m.mes)}</span>
        ))}
      </div>
    </section>
  )
}

const FUENTES_INGRESO = {
  servicios: "Venta de servicios",
  cursos: "Cursos",
  convocatoria: "Convocatoria",
  alcaldia: "Alcaldía o gobernación",
  donacion: "Donación",
  otra: "Otra",
} as const

type Ingreso = { id: number; mes: string; fuente: keyof typeof FUENTES_INGRESO; monto: number; descripcion: string | null }

/** El gestor reporta los ingresos de su aula (solo los ven el aula y la coordinación). */
export function IngresosAula({ aulaId }: { aulaId: string }) {
  const sb = useSupabase()
  const red = useMemo(() => sb.schema("red"), [sb])
  const [lista, setLista] = useState<Ingreso[] | null>(null)
  const [mes, setMes] = useState(() => new Date().toISOString().slice(0, 7))
  const [fuente, setFuente] = useState<keyof typeof FUENTES_INGRESO>("servicios")
  const [monto, setMonto] = useState("")
  const [descripcion, setDescripcion] = useState("")
  const [aviso, setAviso] = useState<{ tipo: "exito" | "error"; texto: string } | null>(null)
  const [enviando, setEnviando] = useState(false)

  const leer = useMemo(
    () => () => red.from("ingresos").select("id, mes, fuente, monto, descripcion").eq("aula_id", aulaId).order("mes", { ascending: false }).limit(24),
    [red, aulaId]
  )
  useEffect(() => {
    let vigente = true
    leer().then(({ data }) => vigente && setLista((data as Ingreso[]) ?? []))
    return () => {
      vigente = false
    }
  }, [leer])

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const valor = Number(monto.replace(/\D/g, ""))
    if (!valor) return setAviso({ tipo: "error", texto: "Escribe el monto en pesos." })
    setEnviando(true)
    const { error } = await red.from("ingresos").insert({
      aula_id: aulaId,
      mes: `${mes}-01`,
      fuente,
      monto: valor,
      descripcion: descripcion.trim() || null,
    })
    setEnviando(false)
    if (error) return setAviso({ tipo: "error", texto: mensajeError(error) })
    setAviso({ tipo: "exito", texto: "Ingreso registrado." })
    setMonto("")
    setDescripcion("")
    const { data } = await leer()
    setLista((data as Ingreso[]) ?? [])
  }

  async function borrar(id: number) {
    const { error } = await red.from("ingresos").delete().eq("id", id)
    if (error) return setAviso({ tipo: "error", texto: mensajeError(error) })
    setLista((l) => l?.filter((i) => i.id !== id) ?? null)
  }

  const control = "block min-h-11 w-full border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
  return (
    <section aria-labelledby="ingresos-titulo" className="flex flex-col gap-4">
      <div>
        <h2 id="ingresos-titulo" className={tipo.h3}>
          Ingresos del aula
        </h2>
        <p className={`mt-1 ${tipo.textoTarjeta}`}>Para el panel de impacto. Solo los ven el aula y la coordinación.</p>
      </div>
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
      <form onSubmit={guardar} noValidate className="grid gap-3 sm:grid-cols-[10rem_14rem_10rem_1fr_auto] sm:items-end">
        <div className="space-y-1.5">
          <label htmlFor={`in-mes-${aulaId}`} className="block text-sm font-semibold">
            Mes
          </label>
          <input id={`in-mes-${aulaId}`} type="month" value={mes} onChange={(e) => setMes(e.target.value)} className={control} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`in-fuente-${aulaId}`} className="block text-sm font-semibold">
            Fuente
          </label>
          <select id={`in-fuente-${aulaId}`} value={fuente} onChange={(e) => setFuente(e.target.value as keyof typeof FUENTES_INGRESO)} className={control}>
            {Object.entries(FUENTES_INGRESO).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`in-monto-${aulaId}`} className="block text-sm font-semibold">
            Monto (pesos)
          </label>
          <input id={`in-monto-${aulaId}`} inputMode="numeric" value={monto} onChange={(e) => setMonto(e.target.value)} className={control} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`in-desc-${aulaId}`} className="block text-sm font-semibold">
            Detalle (opcional)
          </label>
          <input id={`in-desc-${aulaId}`} maxLength={300} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} className={control} />
        </div>
        <BotonPrincipal type="submit" disabled={enviando} className="w-auto">
          Registrar
        </BotonPrincipal>
      </form>
      {lista && lista.length > 0 && (
        <ul className="divide-y border text-sm">
          {lista.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-3 px-4 py-2">
              <span className="w-20 text-muted-foreground">{nombreMes(i.mes)}</span>
              <span className="font-semibold tabular-nums">{pesos(i.monto)}</span>
              <span>{FUENTES_INGRESO[i.fuente]}</span>
              {i.descripcion && <span className="text-muted-foreground">· {i.descripcion}</span>}
              <button
                type="button"
                onClick={() => borrar(i.id)}
                className="ml-auto inline-flex min-h-9 items-center gap-1 border px-2 text-xs hover:bg-accent"
              >
                <Trash2Icon className="size-4" aria-hidden="true" /> Borrar<span className="sr-only"> ingreso de {nombreMes(i.mes)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
