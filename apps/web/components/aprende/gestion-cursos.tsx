"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react"
import Link from "next/link"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BarChart3Icon,
  CheckIcon,
  ExternalLinkIcon,
  FileTextIcon,
  ListChecksIcon,
  PaletteIcon,
  PencilIcon,
  PlusIcon,
  SendIcon,
  Trash2Icon,
  Undo2Icon,
} from "lucide-react"
import { Aviso, mensajeError, useSupabase } from "@cen/auth"
import type { Estilo } from "@/lib/aprende/estilo"
import {
  NIVELES,
  slugDe,
  type Curso,
  type Leccion,
  type Pregunta,
} from "@/lib/aprende/cursos"
import { horasTexto } from "@/lib/aprende/credenciales"
import { EditorEstilo } from "@/components/aprende/editor-estilo"
import { CertificadosEmitidos } from "@/components/aprende/certificados-emitidos"
import { SubirArchivo } from "@/components/aprende/subir-archivo"
import { Button } from "@/components/ui/button"
import type { AulaGestionada } from "@/lib/aprende/use-coordinacion"

const control =
  "block min-h-11 w-full border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
const etiqueta = "block text-sm font-semibold"
type AvisoT = { tipo: "exito" | "error"; texto: string } | null

/** Quién gestiona: el Centro (publica todo) o el gestor de una o varias aulas. */
export type AccesoCursos = { centro: boolean; aulas: AulaGestionada[] }
const AccesoCtx = createContext<AccesoCursos>({ centro: true, aulas: [] })
const useAcceso = () => useContext(AccesoCtx)

function estadoCurso(c: Curso): { texto: string; clase: string } {
  if (c.publicado)
    return {
      texto: "Publicado",
      clase: "text-emerald-600 dark:text-emerald-400",
    }
  if (c.revision === "enviado")
    return {
      texto: "Enviado al Centro",
      clase: "text-sky-700 dark:text-sky-300",
    }
  if (c.revision === "rechazado")
    return {
      texto: "Devuelto con comentarios",
      clase: "text-red-700 dark:text-red-300",
    }
  return { texto: "Borrador", clase: "text-amber-700 dark:text-amber-300" }
}

function useAprende() {
  const sb = useSupabase()
  return useMemo(() => sb.schema("aprende"), [sb])
}

/** Cursos virtuales del Centro: crear, armar lecciones y evaluación, publicar y hacer seguimiento. */
export function GestionCursos({ acceso }: { acceso: AccesoCursos }) {
  return (
    <AccesoCtx.Provider value={acceso}>
      <ListaCursos />
    </AccesoCtx.Provider>
  )
}

function ListaCursos() {
  const { centro } = useAcceso()
  const aprende = useAprende()
  const [cursos, setCursos] = useState<Curso[] | null>(null)
  const [elegido, setElegido] = useState<string | null>(null)
  const [aviso, setAviso] = useState<AvisoT>(null)

  const leer = useCallback(
    () =>
      aprende
        .from("cursos")
        .select("*, inscripciones(count)")
        .order("enviado_at", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false }),
    [aprende]
  )
  const recargar = useCallback(async () => {
    const { data } = await leer()
    setCursos((data as Curso[]) ?? [])
  }, [leer])
  useEffect(() => {
    let vigente = true
    leer().then(({ data }) => {
      if (vigente) setCursos((data as Curso[]) ?? [])
    })
    return () => {
      vigente = false
    }
  }, [leer])

  async function borrar(c: Curso) {
    if (
      !window.confirm(
        `¿Borrar el curso «${c.titulo}» con sus lecciones, inscripciones y certificados? No se puede deshacer.`
      )
    )
      return
    const { error } = await aprende.from("cursos").delete().eq("id", c.id)
    setAviso(
      error
        ? { tipo: "error", texto: mensajeError(error) }
        : { tipo: "exito", texto: `Se borró «${c.titulo}».` }
    )
    if (elegido === c.id) setElegido(null)
    recargar()
  }

  const curso = cursos?.find((c) => c.id === elegido) ?? null
  const pendientes = centro
    ? (cursos ?? []).filter((c) => c.revision === "enviado" && !c.publicado)
        .length
    : 0

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,22rem)_1fr]">
      <NuevoCurso
        onCreado={(id, titulo) => {
          setAviso({
            tipo: "exito",
            texto: centro
              ? `Curso «${titulo}» creado como borrador. Agrégale lecciones y publícalo.`
              : `Curso «${titulo}» creado como borrador. Agrégale lecciones y envíalo al Centro.`,
          })
          setElegido(id)
          recargar()
        }}
      />
      <div className="flex min-w-0 flex-col gap-6">
        {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
        <section aria-labelledby="cursos-titulo">
          <h2 id="cursos-titulo" className="text-base font-bold">
            Cursos
          </h2>
          {pendientes > 0 && (
            <p className="mt-2 border-l-4 border-sky-600 bg-sky-50 px-3 py-2 text-sm dark:bg-sky-950/40">
              {pendientes === 1
                ? "1 curso de un aula espera tu revisión."
                : `${pendientes} cursos de aulas esperan tu revisión.`}{" "}
              Ábrelo y ve a «Datos y diseño» para publicarlo o devolverlo.
            </p>
          )}
          {cursos === null ? (
            <p className="mt-3 text-sm text-muted-foreground">Cargando…</p>
          ) : cursos.length === 0 ? (
            <p className="mt-3 border border-dashed p-5 text-sm text-muted-foreground">
              Todavía no hay cursos. Crea el primero con el formulario.
            </p>
          ) : (
            <ul className="mt-3 divide-y border">
              {cursos.map((c) => (
                <li
                  key={c.id}
                  className={`flex flex-wrap items-center gap-3 px-4 py-3 ${c.id === elegido ? "bg-muted/60" : ""}`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="m-0 font-semibold">{c.titulo}</p>
                    <p className="m-0 text-xs text-muted-foreground">
                      {horasTexto(c.horas)} · {NIVELES[c.nivel]} ·{" "}
                      {c.inscripciones?.[0]?.count ?? 0} inscritos ·{" "}
                      <span className={estadoCurso(c).clase}>
                        {estadoCurso(c).texto}
                      </span>
                      {c.ofrecido_por && <> · {c.ofrecido_por}</>}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={c.id === elegido ? "default" : "outline"}
                    onClick={() => setElegido(c.id)}
                  >
                    <PencilIcon data-icon="inline-start" /> Abrir
                    <span className="sr-only"> «{c.titulo}»</span>
                  </Button>
                  {(centro || !c.publicado) && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => borrar(c)}
                    >
                      <Trash2Icon data-icon="inline-start" /> Borrar
                      <span className="sr-only"> «{c.titulo}»</span>
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
        {curso && (
          <DetalleCurso key={curso.id} curso={curso} onCambio={recargar} />
        )}
      </div>
    </div>
  )
}

function NuevoCurso({
  onCreado,
}: {
  onCreado: (id: string, titulo: string) => void
}) {
  const aprende = useAprende()
  const { centro, aulas } = useAcceso()
  const [aulaId, setAulaId] = useState(aulas[0]?.id ?? "")
  const [d, setD] = useState({
    titulo: "",
    resumen: "",
    horas: "8",
    nivel: "basico" as Curso["nivel"],
  })
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  async function crear(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const horas = Number(d.horas.replace(",", "."))
    if (d.titulo.trim().length < 3)
      return setError("Escribe el nombre del curso.")
    if (d.resumen.trim().length < 10)
      return setError("Escribe un resumen de al menos 10 caracteres.")
    if (!(horas > 0 && horas <= 200))
      return setError("Escribe las horas del curso, por ejemplo 8.")
    setGuardando(true)
    setError(null)
    const base = slugDe(d.titulo)
    let slug = base
    for (let i = 2; i < 20; i++) {
      const { count } = await aprende
        .from("cursos")
        .select("id", { count: "exact", head: true })
        .eq("slug", slug)
      if (!count) break
      slug = `${base}-${i}`
    }
    const fila = {
      titulo: d.titulo.trim(),
      resumen: d.resumen.trim(),
      horas,
      nivel: d.nivel,
      ...(centro ? {} : { aula_id: aulaId }),
    }
    let r = await aprende
      .from("cursos")
      .insert({ ...fila, slug })
      .select("id")
      .single()
    // Otro borrador (de otra aula, que no vemos) ya usa ese enlace: se agrega un sufijo.
    for (let i = 0; i < 3 && r.error?.code === "23505"; i++)
      r = await aprende
        .from("cursos")
        .insert({
          ...fila,
          slug: `${base.slice(0, 64)}-${Math.random().toString(36).slice(2, 7)}`,
        })
        .select("id")
        .single()
    const { data, error } = r
    setGuardando(false)
    if (error) return setError(mensajeError(error))
    onCreado(data.id, d.titulo.trim())
    setD({ titulo: "", resumen: "", horas: "8", nivel: "basico" })
  }

  return (
    <section aria-labelledby="nuevo-curso-titulo" className="h-fit border p-5">
      <h2 id="nuevo-curso-titulo" className="text-base font-bold">
        Nuevo curso
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        {centro
          ? "Queda como borrador hasta que lo publiques."
          : "Queda como borrador. Cuando esté listo, envíalo al Centro para que lo publique."}
      </p>
      <form onSubmit={crear} noValidate className="mt-4 flex flex-col gap-4">
        {!centro && aulas.length > 1 && (
          <div className="space-y-1.5">
            <label htmlFor="nc-aula" className={etiqueta}>
              Aula que ofrece el curso
            </label>
            <select
              id="nc-aula"
              value={aulaId}
              onChange={(e) => setAulaId(e.target.value)}
              className={control}
            >
              {aulas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="space-y-1.5">
          <label htmlFor="nc-titulo" className={etiqueta}>
            Nombre del curso
          </label>
          <input
            id="nc-titulo"
            maxLength={160}
            value={d.titulo}
            onChange={(e) => setD({ ...d, titulo: e.target.value })}
            className={control}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="nc-resumen" className={etiqueta}>
            Resumen
          </label>
          <textarea
            id="nc-resumen"
            rows={3}
            maxLength={300}
            value={d.resumen}
            onChange={(e) => setD({ ...d, resumen: e.target.value })}
            className={`${control} py-2`}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="nc-horas" className={etiqueta}>
              Horas
            </label>
            <input
              id="nc-horas"
              inputMode="decimal"
              value={d.horas}
              onChange={(e) => setD({ ...d, horas: e.target.value })}
              className={control}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="nc-nivel" className={etiqueta}>
              Nivel
            </label>
            <select
              id="nc-nivel"
              value={d.nivel}
              onChange={(e) =>
                setD({ ...d, nivel: e.target.value as Curso["nivel"] })
              }
              className={control}
            >
              {Object.entries(NIVELES).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
        {error && <Aviso tipo="error">{error}</Aviso>}
        <Button type="submit" size="lg" disabled={guardando}>
          <PlusIcon data-icon="inline-start" />{" "}
          {guardando ? "Creando…" : "Crear curso"}
        </Button>
      </form>
    </section>
  )
}

const PESTANAS = [
  ["contenido", "Contenido", FileTextIcon],
  ["evaluacion", "Evaluación", ListChecksIcon],
  ["diseno", "Datos y diseño", PaletteIcon],
  ["seguimiento", "Seguimiento", BarChart3Icon],
] as const

function DetalleCurso({
  curso,
  onCambio,
}: {
  curso: Curso
  onCambio: () => void
}) {
  const { centro } = useAcceso()
  const soloLectura = !centro && curso.publicado
  const [vista, setVista] = useState<(typeof PESTANAS)[number][0]>(
    soloLectura ? "seguimiento" : "contenido"
  )
  const pestanas = soloLectura
    ? PESTANAS.filter(([id]) => id === "seguimiento")
    : PESTANAS
  return (
    <section aria-label={`Curso ${curso.titulo}`} className="border">
      {soloLectura && (
        <p className="m-0 border-b bg-muted/50 px-4 py-3 text-sm">
          Este curso ya está publicado. Para cambiar su contenido, escribe al
          Centro.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2 border-b p-2">
        {pestanas.map(([id, texto, Icono]) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={vista === id ? "default" : "outline"}
            onClick={() => setVista(id)}
          >
            <Icono data-icon="inline-start" /> {texto}
          </Button>
        ))}
        {curso.publicado && (
          <Link
            href={`/aprende/cursos/${curso.slug}`}
            className="ml-auto inline-flex items-center gap-1 px-2 text-xs font-semibold text-primary hover:underline"
          >
            Ver como estudiante{" "}
            <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
      <div className="p-5">
        {vista === "contenido" && <Lecciones curso={curso} />}
        {vista === "evaluacion" && <Preguntas curso={curso} />}
        {vista === "diseno" && (
          <DisenoCurso curso={curso} onGuardado={onCambio} />
        )}
        {vista === "seguimiento" && <Seguimiento curso={curso} />}
      </div>
    </section>
  )
}

// ——— Lecciones ———

const LECCION_VACIA = {
  titulo: "",
  tipo: "video" as Leccion["tipo"],
  url: "",
  contenido: "",
  minutos: "",
}

function Lecciones({ curso }: { curso: Curso }) {
  const aprende = useAprende()
  const [lista, setLista] = useState<Leccion[] | null>(null)
  const [editando, setEditando] = useState<"nueva" | string | null>(null)
  const [d, setD] = useState(LECCION_VACIA)
  const [aviso, setAviso] = useState<AvisoT>(null)

  const leer = useCallback(
    () =>
      aprende
        .from("lecciones")
        .select("*")
        .eq("curso_id", curso.id)
        .order("orden")
        .order("created_at"),
    [aprende, curso.id]
  )
  const recargar = useCallback(
    async () => setLista(((await leer()).data as Leccion[]) ?? []),
    [leer]
  )
  useEffect(() => {
    let vigente = true
    leer().then(({ data }) => {
      if (vigente) setLista((data as Leccion[]) ?? [])
    })
    return () => {
      vigente = false
    }
  }, [leer])

  function abrir(l?: Leccion) {
    setEditando(l ? l.id : "nueva")
    setD(
      l
        ? {
            titulo: l.titulo,
            tipo: l.tipo,
            url: l.url ?? "",
            contenido: l.contenido ?? "",
            minutos: l.minutos ? String(l.minutos) : "",
          }
        : LECCION_VACIA
    )
    setAviso(null)
  }

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (d.titulo.trim().length < 2)
      return setAviso({
        tipo: "error",
        texto: "Escribe el título de la lección.",
      })
    if (d.tipo !== "texto" && !/^https?:\/\/\S+$/.test(d.url.trim()))
      return setAviso({
        tipo: "error",
        texto: "Pega el enlace completo (empieza por https://).",
      })
    const fila = {
      curso_id: curso.id,
      titulo: d.titulo.trim(),
      tipo: d.tipo,
      url: d.tipo === "texto" ? null : d.url.trim(),
      contenido: d.contenido.trim() || null,
      minutos: d.minutos ? Math.max(1, Math.min(600, Number(d.minutos))) : null,
      ...(editando === "nueva" ? { orden: (lista?.length ?? 0) + 1 } : {}),
    }
    const { error } =
      editando === "nueva"
        ? await aprende.from("lecciones").insert(fila)
        : await aprende.from("lecciones").update(fila).eq("id", editando!)
    if (error) return setAviso({ tipo: "error", texto: mensajeError(error) })
    setAviso({ tipo: "exito", texto: "Lección guardada." })
    setEditando(null)
    recargar()
  }

  async function mover(i: number, delta: number) {
    if (!lista) return
    const j = i + delta
    if (j < 0 || j >= lista.length) return
    const orden = [...lista]
    ;[orden[i], orden[j]] = [orden[j], orden[i]]
    setLista(orden)
    await Promise.all(
      orden.map((l, k) =>
        aprende
          .from("lecciones")
          .update({ orden: k + 1 })
          .eq("id", l.id)
      )
    )
  }

  async function borrar(l: Leccion) {
    if (!window.confirm(`¿Borrar la lección «${l.titulo}»?`)) return
    const { error } = await aprende.from("lecciones").delete().eq("id", l.id)
    setAviso(
      error
        ? { tipo: "error", texto: mensajeError(error) }
        : { tipo: "exito", texto: "Lección borrada." }
    )
    recargar()
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-sm text-muted-foreground">
          Las lecciones se ven en este orden. Pueden ser un video de YouTube, un
          texto o un enlace.
        </p>
        {editando === null && (
          <Button type="button" onClick={() => abrir()}>
            <PlusIcon data-icon="inline-start" /> Nueva lección
          </Button>
        )}
      </div>
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
      {editando !== null && (
        <form
          onSubmit={guardar}
          noValidate
          className="flex flex-col gap-4 border p-4"
        >
          <div className="grid gap-4 sm:grid-cols-[1fr_11rem_7rem]">
            <div className="space-y-1.5">
              <label htmlFor="lc-titulo" className={etiqueta}>
                Título
              </label>
              <input
                id="lc-titulo"
                maxLength={160}
                value={d.titulo}
                onChange={(e) => setD({ ...d, titulo: e.target.value })}
                className={control}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="lc-tipo" className={etiqueta}>
                Tipo
              </label>
              <select
                id="lc-tipo"
                value={d.tipo}
                onChange={(e) =>
                  setD({ ...d, tipo: e.target.value as Leccion["tipo"] })
                }
                className={control}
              >
                <option value="video">Video (YouTube o archivo)</option>
                <option value="texto">Texto</option>
                <option value="enlace">Enlace o archivo</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="lc-min" className={etiqueta}>
                Minutos
              </label>
              <input
                id="lc-min"
                inputMode="numeric"
                value={d.minutos}
                onChange={(e) =>
                  setD({ ...d, minutos: e.target.value.replace(/\D/g, "") })
                }
                className={control}
              />
            </div>
          </div>
          {d.tipo !== "texto" && (
            <div className="space-y-1.5">
              <label htmlFor="lc-url" className={etiqueta}>
                {d.tipo === "video"
                  ? "Enlace de YouTube o del video subido"
                  : "Enlace (documento, carpeta, página)"}
              </label>
              <input
                id="lc-url"
                type="url"
                inputMode="url"
                placeholder="https://…"
                value={d.url}
                onChange={(e) => setD({ ...d, url: e.target.value })}
                className={control}
              />
              <SubirArchivo
                carpeta="cursos"
                aceptar={
                  d.tipo === "video"
                    ? "video/mp4,video/webm,video/quicktime"
                    : undefined
                }
                texto={
                  d.tipo === "video"
                    ? "Subir video (MP4 o WebM, hasta 1 GB)"
                    : "Subir archivo (PDF, ZIP…)"
                }
                onSubido={(a) => setD((p) => ({ ...p, url: a.url }))}
              />
            </div>
          )}
          <div className="space-y-1.5">
            <label htmlFor="lc-contenido" className={etiqueta}>
              {d.tipo === "texto" ? "Contenido" : "Indicaciones"}{" "}
              <span className="font-normal text-muted-foreground">
                (admite **negrita**, listas y enlaces)
              </span>
            </label>
            <textarea
              id="lc-contenido"
              rows={d.tipo === "texto" ? 10 : 4}
              maxLength={20000}
              value={d.contenido}
              onChange={(e) => setD({ ...d, contenido: e.target.value })}
              className={`${control} py-2 font-mono text-sm`}
            />
            <SubirArchivo
              carpeta="cursos"
              texto="Subir imagen o archivo al contenido"
              onSubido={(a) => {
                const md = a.tipo.startsWith("image/")
                  ? `![${a.nombre}](${a.url})`
                  : `[Descargar ${a.nombre}](${a.url})`
                setD((p) => ({
                  ...p,
                  contenido: p.contenido ? `${p.contenido}\n\n${md}` : md,
                }))
              }}
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit">
              <CheckIcon data-icon="inline-start" /> Guardar lección
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditando(null)}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}
      {lista === null ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : lista.length === 0 ? (
        <p className="border border-dashed p-5 text-sm text-muted-foreground">
          Este curso aún no tiene lecciones.
        </p>
      ) : (
        <ol className="divide-y border">
          {lista.map((l, i) => (
            <li
              key={l.id}
              className="flex flex-wrap items-center gap-2 px-4 py-2.5"
            >
              <span className="w-7 font-mono text-xs text-muted-foreground">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{l.titulo}</span>
                <span className="block text-xs text-muted-foreground">
                  {l.tipo === "video"
                    ? "Video"
                    : l.tipo === "texto"
                      ? "Texto"
                      : "Enlace"}
                  {l.minutos ? ` · ${l.minutos} min` : ""}
                </span>
              </span>
              <Button
                type="button"
                size="icon-sm"
                variant="outline"
                onClick={() => mover(i, -1)}
                disabled={i === 0}
                aria-label={`Subir «${l.titulo}»`}
              >
                <ArrowUpIcon />
              </Button>
              <Button
                type="button"
                size="icon-sm"
                variant="outline"
                onClick={() => mover(i, 1)}
                disabled={i === lista.length - 1}
                aria-label={`Bajar «${l.titulo}»`}
              >
                <ArrowDownIcon />
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => abrir(l)}
              >
                <PencilIcon data-icon="inline-start" /> Editar
                <span className="sr-only"> «{l.titulo}»</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => borrar(l)}
              >
                <Trash2Icon data-icon="inline-start" /> Borrar
                <span className="sr-only"> «{l.titulo}»</span>
              </Button>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

// ——— Evaluación ———

const PREGUNTA_VACIA = {
  enunciado: "",
  opciones: ["", "", "", ""],
  correcta: 0,
}

function Preguntas({ curso }: { curso: Curso }) {
  const aprende = useAprende()
  const [lista, setLista] = useState<Pregunta[] | null>(null)
  const [editando, setEditando] = useState<"nueva" | string | null>(null)
  const [d, setD] = useState(PREGUNTA_VACIA)
  const [aviso, setAviso] = useState<AvisoT>(null)

  const leer = useCallback(
    () =>
      aprende
        .from("preguntas")
        .select("*")
        .eq("curso_id", curso.id)
        .order("orden")
        .order("id"),
    [aprende, curso.id]
  )
  const recargar = useCallback(
    async () => setLista(((await leer()).data as Pregunta[]) ?? []),
    [leer]
  )
  useEffect(() => {
    let vigente = true
    leer().then(({ data }) => {
      if (vigente) setLista((data as Pregunta[]) ?? [])
    })
    return () => {
      vigente = false
    }
  }, [leer])

  function abrir(p?: Pregunta) {
    setEditando(p ? p.id : "nueva")
    setD(
      p
        ? {
            enunciado: p.enunciado,
            opciones: [...p.opciones],
            correcta: p.correcta,
          }
        : PREGUNTA_VACIA
    )
    setAviso(null)
  }

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const opciones = d.opciones.map((o) => o.trim())
    const llenas = opciones.filter(Boolean)
    if (d.enunciado.trim().length < 3)
      return setAviso({ tipo: "error", texto: "Escribe la pregunta." })
    if (llenas.length < 2)
      return setAviso({
        tipo: "error",
        texto: "Escribe al menos dos opciones.",
      })
    if (!opciones[d.correcta])
      return setAviso({
        tipo: "error",
        texto: "Marca cuál opción es la correcta (debe tener texto).",
      })
    // Quita opciones vacías conservando cuál es la correcta.
    const correcta = opciones.slice(0, d.correcta).filter(Boolean).length
    const fila = {
      curso_id: curso.id,
      enunciado: d.enunciado.trim(),
      opciones: llenas,
      correcta,
      ...(editando === "nueva" ? { orden: (lista?.length ?? 0) + 1 } : {}),
    }
    const { error } =
      editando === "nueva"
        ? await aprende.from("preguntas").insert(fila)
        : await aprende.from("preguntas").update(fila).eq("id", editando!)
    if (error) return setAviso({ tipo: "error", texto: mensajeError(error) })
    setAviso({ tipo: "exito", texto: "Pregunta guardada." })
    setEditando(null)
    recargar()
  }

  async function borrar(p: Pregunta) {
    if (!window.confirm("¿Borrar esta pregunta?")) return
    const { error } = await aprende.from("preguntas").delete().eq("id", p.id)
    setAviso(
      error
        ? { tipo: "error", texto: mensajeError(error) }
        : { tipo: "exito", texto: "Pregunta borrada." }
    )
    recargar()
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-sm text-muted-foreground">
          Evaluación final de selección múltiple. Para aprobar se necesita{" "}
          {curso.nota_minima} % (se cambia en «Datos y diseño»). Sin preguntas,
          el curso se aprueba al terminar las lecciones.
        </p>
        {editando === null && (
          <Button type="button" onClick={() => abrir()}>
            <PlusIcon data-icon="inline-start" /> Nueva pregunta
          </Button>
        )}
      </div>
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
      {editando !== null && (
        <form
          onSubmit={guardar}
          noValidate
          className="flex flex-col gap-4 border p-4"
        >
          <div className="space-y-1.5">
            <label htmlFor="pr-enunciado" className={etiqueta}>
              Pregunta
            </label>
            <textarea
              id="pr-enunciado"
              rows={2}
              maxLength={500}
              value={d.enunciado}
              onChange={(e) => setD({ ...d, enunciado: e.target.value })}
              className={`${control} py-2`}
            />
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className={etiqueta}>Opciones · marca la correcta</legend>
            {d.opciones.map((o, i) => (
              <div key={i} className="flex items-center gap-3">
                <input
                  type="radio"
                  name="correcta"
                  checked={d.correcta === i}
                  onChange={() => setD({ ...d, correcta: i })}
                  aria-label={`La opción ${i + 1} es la correcta`}
                  className="size-5 accent-[var(--primary)]"
                />
                <label htmlFor={`pr-op-${i}`} className="sr-only">
                  Opción {i + 1}
                </label>
                <input
                  id={`pr-op-${i}`}
                  value={o}
                  maxLength={200}
                  onChange={(e) =>
                    setD({
                      ...d,
                      opciones: d.opciones.map((x, k) =>
                        k === i ? e.target.value : x
                      ),
                    })
                  }
                  placeholder={`Opción ${i + 1}`}
                  className={control}
                />
              </div>
            ))}
            {d.opciones.length < 6 && (
              <button
                type="button"
                onClick={() => setD({ ...d, opciones: [...d.opciones, ""] })}
                className="w-fit text-sm font-semibold text-primary hover:underline"
              >
                + Agregar opción
              </button>
            )}
          </fieldset>
          <div className="flex gap-2">
            <Button type="submit">
              <CheckIcon data-icon="inline-start" /> Guardar pregunta
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditando(null)}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}
      {lista === null ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : lista.length === 0 ? (
        <p className="border border-dashed p-5 text-sm text-muted-foreground">
          Este curso aún no tiene preguntas.
        </p>
      ) : (
        <ol className="divide-y border">
          {lista.map((p, i) => (
            <li
              key={p.id}
              className="flex flex-wrap items-start gap-3 px-4 py-3"
            >
              <span className="w-7 font-mono text-xs text-muted-foreground">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 flex-1">
                <p className="m-0 text-sm font-semibold">{p.enunciado}</p>
                <ul className="m-0 mt-1 list-none p-0 text-xs text-muted-foreground">
                  {p.opciones.map((o, k) => (
                    <li
                      key={k}
                      className={
                        k === p.correcta
                          ? "font-semibold text-emerald-700 dark:text-emerald-400"
                          : ""
                      }
                    >
                      {k === p.correcta ? "✓ " : "· "}
                      {o}
                    </li>
                  ))}
                </ul>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => abrir(p)}
              >
                <PencilIcon data-icon="inline-start" /> Editar
                <span className="sr-only"> la pregunta {i + 1}</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => borrar(p)}
              >
                <Trash2Icon data-icon="inline-start" /> Borrar
                <span className="sr-only"> la pregunta {i + 1}</span>
              </Button>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

// ——— Datos y diseño ———

function DisenoCurso({
  curso,
  onGuardado,
}: {
  curso: Curso
  onGuardado: () => void
}) {
  const aprende = useAprende()
  const { centro } = useAcceso()
  const [nota, setNota] = useState("")
  const [d, setD] = useState({
    titulo: curso.titulo,
    resumen: curso.resumen,
    descripcion: curso.descripcion ?? "",
    horas: String(curso.horas).replace(".", ","),
    nivel: curso.nivel,
    nota_minima: String(curso.nota_minima),
    publicado: curso.publicado,
  })
  const [estilo, setEstilo] = useState<Estilo>(curso.estilo ?? {})
  const [aviso, setAviso] = useState<AvisoT>(null)
  const [guardando, setGuardando] = useState(false)
  const horas = Number(d.horas.replace(",", "."))

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const notaMin = Number(d.nota_minima)
    if (d.titulo.trim().length < 3)
      return setAviso({ tipo: "error", texto: "Escribe el nombre del curso." })
    if (d.resumen.trim().length < 10)
      return setAviso({
        tipo: "error",
        texto: "Escribe un resumen de al menos 10 caracteres.",
      })
    if (!(horas > 0 && horas <= 200))
      return setAviso({ tipo: "error", texto: "Escribe las horas del curso." })
    if (!(notaMin >= 0 && notaMin <= 100))
      return setAviso({ tipo: "error", texto: "La nota mínima va de 0 a 100." })
    setGuardando(true)
    const limpio = Object.fromEntries(
      Object.entries(estilo).filter(([, v]) =>
        typeof v === "string" ? v.trim() : v
      )
    )
    const { error } = await aprende
      .from("cursos")
      .update({
        titulo: d.titulo.trim(),
        resumen: d.resumen.trim(),
        descripcion: d.descripcion.trim() || null,
        horas,
        nivel: d.nivel,
        nota_minima: notaMin,
        ...(centro ? { publicado: d.publicado } : {}),
        estilo: limpio,
      })
      .eq("id", curso.id)
    setGuardando(false)
    if (error) return setAviso({ tipo: "error", texto: mensajeError(error) })
    setAviso({
      tipo: "exito",
      texto: d.publicado
        ? "Guardado. El curso está publicado en Aprende."
        : "Guardado como borrador.",
    })
    onGuardado()
  }

  /** Cambia el estado de revisión: el aula envía; el Centro aprueba o devuelve. */
  async function revisar(accion: "enviar" | "aprobar" | "devolver") {
    if (accion === "devolver" && nota.trim().length < 5)
      return setAviso({
        tipo: "error",
        texto: "Escribe qué debe corregir el aula antes de devolver el curso.",
      })
    setGuardando(true)
    const cambios =
      accion === "enviar"
        ? { revision: "enviado" }
        : accion === "aprobar"
          ? { publicado: true, nota_revision: null }
          : { revision: "rechazado", nota_revision: nota.trim() }
    const { error } = await aprende
      .from("cursos")
      .update(cambios)
      .eq("id", curso.id)
    setGuardando(false)
    if (error) return setAviso({ tipo: "error", texto: mensajeError(error) })
    setAviso({
      tipo: "exito",
      texto:
        accion === "enviar"
          ? "Enviado. El Centro lo revisará y verás su respuesta aquí."
          : accion === "aprobar"
            ? "Curso aprobado y publicado en Aprende."
            : "Curso devuelto al aula con tu comentario.",
    })
    if (accion === "aprobar") setD((p) => ({ ...p, publicado: true }))
    onGuardado()
  }

  return (
    <form onSubmit={guardar} noValidate className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5 sm:col-span-3">
          <label htmlFor="dcu-titulo" className={etiqueta}>
            Nombre del curso
          </label>
          <input
            id="dcu-titulo"
            maxLength={160}
            value={d.titulo}
            onChange={(e) => setD({ ...d, titulo: e.target.value })}
            className={control}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-3">
          <label htmlFor="dcu-resumen" className={etiqueta}>
            Resumen
          </label>
          <textarea
            id="dcu-resumen"
            rows={2}
            maxLength={300}
            value={d.resumen}
            onChange={(e) => setD({ ...d, resumen: e.target.value })}
            className={`${control} py-2`}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-3">
          <label htmlFor="dcu-desc" className={etiqueta}>
            Descripción y objetivos{" "}
            <span className="font-normal text-muted-foreground">
              (opcional)
            </span>
          </label>
          <textarea
            id="dcu-desc"
            rows={5}
            maxLength={5000}
            value={d.descripcion}
            onChange={(e) => setD({ ...d, descripcion: e.target.value })}
            className={`${control} py-2`}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="dcu-horas" className={etiqueta}>
            Horas
          </label>
          <input
            id="dcu-horas"
            inputMode="decimal"
            value={d.horas}
            onChange={(e) => setD({ ...d, horas: e.target.value })}
            className={control}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="dcu-nivel" className={etiqueta}>
            Nivel
          </label>
          <select
            id="dcu-nivel"
            value={d.nivel}
            onChange={(e) =>
              setD({ ...d, nivel: e.target.value as Curso["nivel"] })
            }
            className={control}
          >
            {Object.entries(NIVELES).map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="dcu-nota" className={etiqueta}>
            Nota mínima para aprobar (%)
          </label>
          <input
            id="dcu-nota"
            inputMode="numeric"
            value={d.nota_minima}
            onChange={(e) =>
              setD({ ...d, nota_minima: e.target.value.replace(/\D/g, "") })
            }
            className={control}
          />
        </div>
      </div>
      {centro && curso.revision === "enviado" && !curso.publicado && (
        <div className="flex flex-col gap-3 border-2 border-sky-600 p-4">
          <p className="m-0 text-sm font-bold">
            Solicitud de publicación
            {curso.ofrecido_por ? ` · ${curso.ofrecido_por}` : ""}
          </p>
          <p className="m-0 text-sm text-muted-foreground">
            Revisa las lecciones y la evaluación. Si está bien, apruébalo; si
            no, devuélvelo con un comentario para el aula.
          </p>
          <label htmlFor="dcu-nota-rev" className={etiqueta}>
            Comentario para el aula (si lo devuelves)
          </label>
          <textarea
            id="dcu-nota-rev"
            rows={3}
            maxLength={1000}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            className={`${control} py-2`}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={guardando}
              onClick={() => revisar("aprobar")}
            >
              <CheckIcon data-icon="inline-start" /> Aprobar y publicar
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={guardando}
              onClick={() => revisar("devolver")}
            >
              <Undo2Icon data-icon="inline-start" /> Devolver al aula
            </Button>
          </div>
        </div>
      )}
      {centro ? (
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 border px-4 text-sm font-semibold">
          <input
            type="checkbox"
            checked={d.publicado}
            onChange={(e) => setD({ ...d, publicado: e.target.checked })}
            className="size-5 accent-[var(--primary)]"
          />
          Publicado en Aprende (cualquier persona con cuenta puede inscribirse)
        </label>
      ) : (
        <div className="flex flex-col gap-3 border p-4">
          <p className="m-0 text-sm">
            <span className="font-semibold">Estado:</span>{" "}
            <span className={estadoCurso(curso).clase}>
              {estadoCurso(curso).texto}
            </span>
          </p>
          {curso.revision === "rechazado" && curso.nota_revision && (
            <Aviso tipo="error">
              Comentario del Centro: {curso.nota_revision}
            </Aviso>
          )}
          {curso.revision === "enviado" ? (
            <p className="m-0 text-sm text-muted-foreground">
              El Centro está revisando el curso. Aún puedes corregirlo.
            </p>
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled={guardando}
              onClick={() => revisar("enviar")}
              className="w-fit"
            >
              <SendIcon data-icon="inline-start" /> Enviar al Centro para
              publicar
            </Button>
          )}
        </div>
      )}
      <div className="border-t pt-5">
        <h3 className="text-base font-bold">
          Diseño de la insignia y el certificado
        </h3>
        <div className="mt-4">
          <EditorEstilo
            valor={estilo}
            onChange={setEstilo}
            titulo={d.titulo}
            tipo="curso"
            horas={horas}
          />
        </div>
      </div>
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
      <Button type="submit" size="lg" disabled={guardando} className="w-fit">
        <CheckIcon data-icon="inline-start" />{" "}
        {guardando ? "Guardando…" : "Guardar curso"}
      </Button>
    </form>
  )
}

// ——— Seguimiento ———

type Fila = {
  user_id: string
  nombre: string | null
  email: string
  inscrito_at: string
  lecciones_hechas: number
  lecciones_total: number
  mejor_puntaje: number | null
  intentos: number
  aprobado: boolean
  codigo: string | null
}

function Seguimiento({ curso }: { curso: Curso }) {
  const aprende = useAprende()
  const [filas, setFilas] = useState<Fila[] | null>(null)
  useEffect(() => {
    let vigente = true
    aprende.rpc("seguimiento_curso", { p_curso: curso.id }).then(({ data }) => {
      if (vigente) setFilas((data as Fila[]) ?? [])
    })
    return () => {
      vigente = false
    }
  }, [aprende, curso.id])

  if (filas === null)
    return <p className="text-sm text-muted-foreground">Cargando…</p>
  const aprobados = filas.filter((f) => f.aprobado).length
  const promedio = filas.length
    ? Math.round(
        (filas.reduce(
          (s, f) =>
            s +
            (f.lecciones_total ? f.lecciones_hechas / f.lecciones_total : 0),
          0
        ) /
          filas.length) *
          100
      )
    : 0

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-3 gap-3">
        {[
          [filas.length, "inscritos"],
          [`${promedio} %`, "avance promedio"],
          [aprobados, "aprobados"],
        ].map(([v, t]) => (
          <div key={t} className="border p-3">
            <dt className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              {t}
            </dt>
            <dd className="m-0 mt-1 text-2xl font-extrabold">{v}</dd>
          </div>
        ))}
      </dl>
      {filas.length === 0 ? (
        <p className="border border-dashed p-5 text-sm text-muted-foreground">
          Todavía nadie se ha inscrito en este curso.
        </p>
      ) : (
        <div className="overflow-x-auto border">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">
              Avance de cada estudiante en {curso.titulo}
            </caption>
            <thead className="text-[10px] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-4 py-2.5">
                  Estudiante
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Avance
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Mejor nota
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Estado
                </th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => {
                const pct = f.lecciones_total
                  ? Math.round((f.lecciones_hechas / f.lecciones_total) * 100)
                  : 0
                return (
                  <tr key={f.user_id} className="border-t align-middle">
                    <td className="px-4 py-3">
                      <span className="block font-semibold">
                        {f.nombre || "Sin nombre"}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {f.email}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-24 bg-muted" aria-hidden="true">
                          <div
                            className="h-2 bg-primary"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs tabular-nums">
                          {f.lecciones_hechas}/{f.lecciones_total}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {f.mejor_puntaje === null ? "—" : `${f.mejor_puntaje} %`}
                      {f.intentos > 1 ? (
                        <span className="text-xs text-muted-foreground">
                          {" "}
                          · {f.intentos} intentos
                        </span>
                      ) : (
                        ""
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {f.aprobado ? (
                        <Link
                          href={`/verificar/${f.codigo}`}
                          className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          Aprobado
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">En curso</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <div>
        <h3 className="mb-3 text-base font-bold">Certificados emitidos</h3>
        <CertificadosEmitidos campo="curso_id" id={curso.id} />
      </div>
    </div>
  )
}
