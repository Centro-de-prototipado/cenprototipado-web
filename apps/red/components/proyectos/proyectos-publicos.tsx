"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ArrowLeftIcon, DownloadIcon, ExternalLinkIcon, FolderKanbanIcon, SearchIcon } from "lucide-react"
import { useSupabase } from "@cen/auth"
import { AREAS, COLUMNAS_PROYECTO, NIVELES, estadoProyecto, idYoutube, type Area, type Nivel, type Proyecto } from "@/lib/proyectos"
import { Antetitulo, tipo } from "@/components/ui/tipografia"
import { TarjetaProyecto } from "./tarjeta-proyecto"

function usePublicados(filtro?: { aulaId?: string; destacados?: boolean }) {
  const sb = useSupabase()
  const [proyectos, setProyectos] = useState<Proyecto[] | null>(null)
  const aulaId = filtro?.aulaId
  const destacados = filtro?.destacados
  useEffect(() => {
    let vigente = true
    let consulta = sb.schema("red").from("proyectos").select(COLUMNAS_PROYECTO).eq("publicado", true)
    if (aulaId) consulta = consulta.eq("aula_id", aulaId)
    if (destacados) consulta = consulta.eq("destacado", true)
    consulta.order("updated_at", { ascending: false }).then(({ data }) => {
      if (vigente) setProyectos((data as unknown as Proyecto[]) ?? [])
    })
    return () => {
      vigente = false
    }
  }, [sb, aulaId, destacados])
  return proyectos
}

/** Proyectos publicados de un aula (página pública del aula). */
export function ProyectosAula({ aulaId }: { aulaId: string }) {
  const proyectos = usePublicados({ aulaId })
  if (proyectos === null) return <p className="mt-6 text-sm text-muted-foreground">Cargando proyectos…</p>
  if (proyectos.length === 0)
    return <p className="mt-6 border border-dashed p-6 text-muted-foreground">Esta aula todavía no ha publicado proyectos.</p>
  return (
    <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {proyectos.map((p) => (
        <TarjetaProyecto key={p.id} proyecto={p} mostrarAula={false} />
      ))}
    </ul>
  )
}

/** Proyectos destacados por el Centro (portada de la Red). No muestra nada si no hay. */
export function ProyectosDestacados() {
  const proyectos = usePublicados({ destacados: true })
  if (!proyectos?.length) return null
  return (
    <section aria-labelledby="destacados-titulo" className={`border-b ${tipo.seccion}`}>
      <Antetitulo>Portafolio de la red</Antetitulo>
      <h2 id="destacados-titulo" className={tipo.h2}>
        Proyectos destacados
      </h2>
      <p className={tipo.bajada}>Algunos de los proyectos que han creado las aulas STEAM de Caldas.</p>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {proyectos.slice(0, 6).map((p) => (
          <TarjetaProyecto key={p.id} proyecto={p} />
        ))}
      </ul>
      <Link href="/proyectos" className="text-link mt-6 inline-flex text-sm font-semibold underline">
        Ver todos los proyectos
      </Link>
    </section>
  )
}

const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
const selectFiltro =
  "block min-h-11 w-full border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

/** Galería de toda la red, con buscador y filtros por municipio, área y nivel. */
export function GaleriaProyectos() {
  const proyectos = usePublicados()
  const [texto, setTexto] = useState("")
  const [municipio, setMunicipio] = useState("")
  const [area, setArea] = useState<Area | "">("")
  const [nivel, setNivel] = useState<Nivel | "">("")

  const municipios = useMemo(
    () => [...new Set((proyectos ?? []).map((p) => p.aula?.municipio?.nombre).filter((m): m is string => !!m))].sort((a, b) => a.localeCompare(b, "es")),
    [proyectos]
  )
  const areas = useMemo(() => [...new Set((proyectos ?? []).map((p) => p.area))], [proyectos])
  const niveles = useMemo(() => [...new Set((proyectos ?? []).map((p) => p.nivel).filter((n): n is Nivel => !!n))], [proyectos])

  const busqueda = sinTildes(texto.trim())
  const visibles = (proyectos ?? []).filter(
    (p) =>
      (!municipio || p.aula?.municipio?.nombre === municipio) &&
      (!area || p.area === area) &&
      (!nivel || p.nivel === nivel) &&
      (!busqueda ||
        sinTildes([p.titulo, p.resumen, p.aula?.nombre ?? "", (p.materiales ?? []).join(" ")].join(" ")).includes(busqueda))
  )

  if (proyectos === null) return <p className="text-sm text-muted-foreground">Cargando proyectos…</p>
  if (proyectos.length === 0)
    return (
      <p className="border border-dashed p-6 text-muted-foreground">
        Aún no hay proyectos publicados. Los gestores de cada aula los envían desde «Mi aula» y el Centro los publica.
      </p>
    )
  const hayFiltros = texto || municipio || area || nivel
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
          <label htmlFor="g-buscar" className="block text-sm font-semibold">
            Buscar
          </label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              id="g-buscar"
              type="search"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Título, aula o material"
              className={`${selectFiltro} pl-9`}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="g-municipio" className="block text-sm font-semibold">
            Municipio
          </label>
          <select id="g-municipio" value={municipio} onChange={(e) => setMunicipio(e.target.value)} className={selectFiltro}>
            <option value="">Todos</option>
            {municipios.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="g-area" className="block text-sm font-semibold">
            Área
          </label>
          <select id="g-area" value={area} onChange={(e) => setArea(e.target.value as Area | "")} className={selectFiltro}>
            <option value="">Todas</option>
            {areas.map((a) => (
              <option key={a} value={a}>
                {AREAS[a]}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="g-nivel" className="block text-sm font-semibold">
            Nivel
          </label>
          <select id="g-nivel" value={nivel} onChange={(e) => setNivel(e.target.value as Nivel | "")} className={selectFiltro}>
            <option value="">Todos</option>
            {niveles.map((n) => (
              <option key={n} value={n}>
                {NIVELES[n]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <p role="status" className="m-0 text-sm text-muted-foreground">
          {visibles.length} {visibles.length === 1 ? "proyecto" : "proyectos"}
        </p>
        {hayFiltros && (
          <button
            type="button"
            onClick={() => {
              setTexto("")
              setMunicipio("")
              setArea("")
              setNivel("")
            }}
            className="text-link text-sm font-semibold underline"
          >
            Quitar filtros
          </button>
        )}
      </div>
      {visibles.length === 0 ? (
        <p className="border border-dashed p-6 text-muted-foreground">Ningún proyecto coincide con estos filtros.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibles.map((p) => (
            <TarjetaProyecto key={p.id} proyecto={p} />
          ))}
        </ul>
      )}
    </div>
  )
}

const esArchivoVideo = (url: string) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url)

/** Página de un proyecto: /proyecto?id=… */
export function DetalleProyecto() {
  const id = useSearchParams().get("id")
  const sb = useSupabase()
  const [estado, setEstado] = useState<{ id: string; proyecto: Proyecto | null } | null>(null)
  const [foto, setFoto] = useState(0)

  useEffect(() => {
    if (!id) return
    let vigente = true
    sb.schema("red")
      .from("proyectos")
      .select(COLUMNAS_PROYECTO)
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => {
        if (vigente) {
          setEstado({ id, proyecto: (data as unknown as Proyecto) ?? null })
          setFoto(0)
        }
      })
    return () => {
      vigente = false
    }
  }, [sb, id])

  const titulo = estado?.proyecto?.titulo
  useEffect(() => {
    if (titulo) document.title = `${titulo} | Red STEAM Caldas`
  }, [titulo])

  if (!id || (estado && estado.id === id && !estado.proyecto))
    return (
      <div className="flex flex-col gap-3">
        <p className="m-0 font-bold">No encontramos este proyecto.</p>
        <p className="m-0 text-sm text-muted-foreground">Puede que el aula lo haya ocultado o que el enlace esté incompleto.</p>
        <Link href="/proyectos" className="text-link w-fit text-sm font-semibold underline">
          Ver todos los proyectos
        </Link>
      </div>
    )
  if (!estado || estado.id !== id) return <p className="text-sm text-muted-foreground">Cargando proyecto…</p>
  const p = estado.proyecto!
  const fotos = p.galeria?.length ? p.galeria : p.portada_url ? [p.portada_url] : []
  const yt = idYoutube(p.video_url)

  return (
    <article className="flex flex-col gap-8">
      <Link href="/proyectos" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="size-4" aria-hidden="true" /> Todos los proyectos
      </Link>
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-start">
        <div className="flex flex-col gap-5">
          <Antetitulo pulso>
            {AREAS[p.area]}
            {p.nivel ? ` · ${NIVELES[p.nivel]}` : ""}
            {p.anio ? ` · ${p.anio}` : ""}
          </Antetitulo>
          <h1 className={tipo.h1}>{p.titulo}</h1>
          <p className={tipo.entrada}>{p.resumen}</p>
          {!p.publicado && (
            <p className="m-0 w-fit border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-sm">
              {estadoProyecto(p).texto}: solo lo ven el gestor del aula y la coordinación.
            </p>
          )}
        </div>
        {fotos.length ? (
          <figure className="m-0 flex flex-col gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={fotos[Math.min(foto, fotos.length - 1)]} alt={`Foto ${foto + 1} de ${fotos.length} del proyecto`} className="aspect-video w-full border object-cover" />
            {fotos.length > 1 && (
              <ul className="flex flex-wrap gap-2" aria-label="Fotos del proyecto">
                {fotos.map((url, i) => (
                  <li key={url}>
                    <button
                      type="button"
                      onClick={() => setFoto(i)}
                      aria-label={`Ver foto ${i + 1}`}
                      aria-current={i === foto ? true : undefined}
                      className="block border-2 border-transparent aria-[current]:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" className="h-14 w-20 object-cover" loading="lazy" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <figcaption className="text-muted-foreground text-xs">
              Por seguridad y por las políticas de protección de datos, los rostros de estudiantes y participantes aparecen difuminados.
            </figcaption>
          </figure>
        ) : (
          <div aria-hidden="true" className="grid aspect-video place-items-center border border-cyan-950 bg-[#0b1726] text-cyan-400/60">
            <FolderKanbanIcon className="size-14" />
          </div>
        )}
      </div>

      {p.video_url && (
        <section aria-label="Video del proyecto">
          {yt ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${yt}`}
              title={`Video: ${p.titulo}`}
              className="aspect-video w-full border"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          ) : esArchivoVideo(p.video_url) ? (
            <video src={p.video_url} controls preload="metadata" playsInline className="aspect-video w-full border bg-black">
              <a href={p.video_url}>Descargar el video</a>
            </video>
          ) : (
            <a href={p.video_url} target="_blank" rel="noopener noreferrer" className="text-link inline-flex items-center gap-1 font-semibold underline">
              Ver el video <ExternalLinkIcon className="size-4" aria-hidden="true" />
            </a>
          )}
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div className="flex flex-col gap-8">
          {p.descripcion ? (
            <div className="max-w-prose text-base leading-relaxed whitespace-pre-line">{p.descripcion}</div>
          ) : (
            <p className="text-muted-foreground">El aula no agregó una descripción más larga.</p>
          )}
          {p.archivos?.length > 0 && (
            <section aria-labelledby="archivos-titulo">
              <h2 id="archivos-titulo" className={tipo.h3}>
                Archivos para replicarlo
              </h2>
              <ul className="mt-3 divide-y border">
                {p.archivos.map((a) => (
                  <li key={a.url}>
                    <a href={a.url} download className="flex min-h-11 items-center gap-2 px-4 py-2 text-sm font-semibold hover:bg-accent">
                      <DownloadIcon className="size-4 text-link" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate">{a.nombre}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <dl className="iso-panel flex h-fit flex-col gap-4 p-5 text-sm">
          {p.aula && (
            <div>
              <dt className={tipo.etiqueta}>Aula</dt>
              <dd className="m-0 mt-1">
                <Link href={`/aulas/${p.aula.slug}`} className="text-link font-semibold underline">
                  {p.aula.nombre}
                </Link>
                {p.aula.municipio && <span className="text-muted-foreground"> · {p.aula.municipio.nombre}</span>}
              </dd>
            </div>
          )}
          {p.participantes && (
            <div>
              <dt className={tipo.etiqueta}>Participantes</dt>
              <dd className="m-0 mt-1 whitespace-pre-line">{p.participantes}</dd>
            </div>
          )}
          {p.materiales?.length > 0 && (
            <div>
              <dt className={tipo.etiqueta}>Materiales y equipos</dt>
              <dd className="m-0 mt-2 flex flex-wrap gap-1.5">
                {p.materiales.map((m) => (
                  <span key={m} className="border px-2 py-0.5 text-xs">
                    {m}
                  </span>
                ))}
              </dd>
            </div>
          )}
          {p.enlace && (
            <div>
              <dt className={tipo.etiqueta}>Más información</dt>
              <dd className="m-0 mt-1">
                <a href={p.enlace} target="_blank" rel="noopener noreferrer" className="text-link inline-flex items-center gap-1 font-semibold underline">
                  Abrir enlace <ExternalLinkIcon className="size-4" aria-hidden="true" />
                  <span className="sr-only">(se abre en otra pestaña)</span>
                </a>
              </dd>
            </div>
          )}
        </dl>
      </div>
    </article>
  )
}
