"use client"

import { useEffect, useMemo, useState } from "react"
import { ArrowUpRightIcon, CalendarClockIcon, SearchIcon } from "lucide-react"
import { useSupabase } from "@cen/auth"
import { tipo } from "@/components/ui/tipografia"
import {
  AREAS_CONVOCATORIA,
  COLUMNAS_CONVOCATORIA,
  DIRIGIDO_A,
  diasParaCierre,
  fechaLarga,
  hoyISO,
  type AreaConvocatoria,
  type Convocatoria,
  type DirigidoA,
} from "@/lib/convocatorias"

const control =
  "block min-h-11 w-full border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

/** Banco público de convocatorias: búsqueda y filtros; el botón lleva a la página oficial. */
export function BancoConvocatorias() {
  const sb = useSupabase()
  const [lista, setLista] = useState<Convocatoria[] | null>(null)
  const [actualizado, setActualizado] = useState<string | null>(null)
  const [texto, setTexto] = useState("")
  const [dirigido, setDirigido] = useState<DirigidoA | "">("")
  const [area, setArea] = useState<AreaConvocatoria | "">("")
  const [verCerradas, setVerCerradas] = useState(false)

  useEffect(() => {
    let vigente = true
    const red = sb.schema("red")
    Promise.all([
      red.from("convocatorias").select(COLUMNAS_CONVOCATORIA).eq("oculta", false).order("cierre", { ascending: true, nullsFirst: false }).limit(300),
      red.from("recolector").select("ultima_ejecucion").order("ultima_ejecucion", { ascending: false }).limit(1),
    ]).then(([c, r]) => {
      if (!vigente) return
      setLista((c.data as Convocatoria[]) ?? [])
      setActualizado((r.data as { ultima_ejecucion: string }[] | null)?.[0]?.ultima_ejecucion ?? null)
    })
    return () => {
      vigente = false
    }
  }, [sb])

  const hoy = hoyISO()
  const filtradas = useMemo(() => {
    const q = sinTildes(texto.trim())
    return (lista ?? []).filter(
      (c) =>
        (verCerradas || !c.cierre || c.cierre >= hoy) &&
        (!dirigido || c.dirigido_a.includes(dirigido)) &&
        (!area || c.areas.includes(area)) &&
        (!q || sinTildes(`${c.titulo} ${c.entidad} ${c.descripcion ?? ""}`).includes(q))
    )
  }, [lista, texto, dirigido, area, verCerradas, hoy])

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div className="space-y-1.5">
          <label htmlFor="b-texto" className="block text-sm font-semibold">
            Buscar
          </label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              id="b-texto"
              type="search"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Robótica, docentes, Minciencias…"
              className={`${control} pl-9`}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="b-dirigido" className="block text-sm font-semibold">
            ¿Quién puede aplicar?
          </label>
          <select id="b-dirigido" value={dirigido} onChange={(e) => setDirigido(e.target.value as DirigidoA | "")} className={control}>
            <option value="">Todos</option>
            {Object.entries(DIRIGIDO_A).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="b-area" className="block text-sm font-semibold">
            Área
          </label>
          <select id="b-area" value={area} onChange={(e) => setArea(e.target.value as AreaConvocatoria | "")} className={control}>
            <option value="">Todas</option>
            {Object.entries(AREAS_CONVOCATORIA).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <label className="inline-flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={verCerradas} onChange={(e) => setVerCerradas(e.target.checked)} className="size-4 accent-[var(--primary)]" />
          Mostrar también las cerradas
        </label>
        <p role="status" className="m-0 text-sm text-muted-foreground">
          {lista === null ? "Cargando…" : `${filtradas.length} ${filtradas.length === 1 ? "convocatoria" : "convocatorias"}`}
          {actualizado && ` · revisado el ${fechaLarga(actualizado)}`}
        </p>
      </div>

      {lista !== null && filtradas.length === 0 ? (
        <p className="border border-dashed p-6 text-muted-foreground">
          {lista.length === 0
            ? "Aún no hay convocatorias en el banco. La coordinación de la red las va publicando."
            : "No hay convocatorias con esos filtros. Prueba con otros o marca «Mostrar también las cerradas»."}
        </p>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {filtradas.map((c) => (
            <TarjetaConvocatoria key={c.id} c={c} />
          ))}
        </ul>
      )}
    </div>
  )
}

function TarjetaConvocatoria({ c }: { c: Convocatoria }) {
  const dias = diasParaCierre(c.cierre)
  const cerrada = dias !== null && dias < 0
  const urgente = dias !== null && dias >= 0 && dias <= 7
  return (
    <li className={`iso-panel flex flex-col gap-3 p-5 ${cerrada ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={tipo.etiqueta}>{c.entidad}</span>
        {cerrada ? (
          <span className="border px-2 py-0.5 text-xs font-semibold">Cerrada</span>
        ) : (
          urgente && (
            <span className="border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-xs font-semibold">
              {dias === 0 ? "Cierra hoy" : `Cierra en ${dias} ${dias === 1 ? "día" : "días"}`}
            </span>
          )
        )}
      </div>
      <h3 className={tipo.h3}>{c.titulo}</h3>
      {c.descripcion && <p className={`m-0 line-clamp-4 ${tipo.textoTarjeta}`}>{c.descripcion}</p>}
      <dl className="m-0 grid gap-1 text-xs">
        <div className="flex gap-1.5">
          <CalendarClockIcon className="size-4 shrink-0 text-link" aria-hidden="true" />
          <dt className="sr-only">Fechas</dt>
          <dd className="m-0">
            {c.cierre ? `Cierra el ${fechaLarga(c.cierre)}` : "Fecha de cierre: ver la página oficial"}
          </dd>
        </div>
        {(c.monto != null || c.monto_texto) && (
          <div>
            <dt className="inline font-mono text-[11px] tracking-widest text-muted-foreground uppercase">Recursos · </dt>
            <dd className="inline">{c.monto != null ? `$${c.monto.toLocaleString("es-CO")}` : c.monto_texto}</dd>
          </div>
        )}
      </dl>
      {(c.dirigido_a.length > 0 || c.areas.length > 0) && (
        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {c.dirigido_a.map((d) => (
            <li key={d} className="border px-2 py-0.5 text-xs">
              {DIRIGIDO_A[d]}
            </li>
          ))}
          {c.areas.map((a) => (
            <li key={a} className="bg-muted px-2 py-0.5 text-xs">
              {AREAS_CONVOCATORIA[a]}
            </li>
          ))}
        </ul>
      )}
      <a
        href={c.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto inline-flex min-h-10 w-fit items-center gap-1.5 bg-primary px-4 text-sm font-semibold text-neutral-950"
      >
        Ver en la página oficial <ArrowUpRightIcon className="size-4" aria-hidden="true" />
        <span className="sr-only">(se abre en otra pestaña)</span>
      </a>
    </li>
  )
}
