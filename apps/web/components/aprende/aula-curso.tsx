"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ArrowRightIcon,
  AwardIcon,
  CheckCircle2Icon,
  CircleIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  LinkIcon,
  ListChecksIcon,
  LogInIcon,
  PlayCircleIcon,
} from "lucide-react"
import {
  Aviso,
  CuentaProvider,
  mensajeError,
  useConfigCuenta,
  useSesion,
  useSupabase,
} from "@cen/auth"
import {
  esArchivoVideo,
  idYoutube,
  type Curso,
  type Leccion,
} from "@/lib/aprende/cursos"
import type { Tema } from "@/lib/aprende/cursos-publicos"
import { urlCertificadoPdf } from "@/lib/aprende/credenciales"
import { configCuenta } from "@/lib/cuenta-config"
import { Markdown } from "@/components/ui/markdown"
import { YouTubeFacade } from "@/components/ui/youtube-facade"
import { Button } from "@/components/ui/button"

const ICONO = {
  video: PlayCircleIcon,
  texto: FileTextIcon,
  enlace: LinkIcon,
} as const

type PropsAula = { curso: Curso; temario: Tema[] }

/** Aula del curso: inscripción, lecciones con avance y evaluación final. */
export function AulaCurso(props: PropsAula) {
  return (
    <CuentaProvider config={configCuenta}>
      <AulaConCuenta {...props} />
    </CuentaProvider>
  )
}

function AulaConCuenta({ curso, temario }: PropsAula) {
  const sesion = useSesion()
  const { rutas } = useConfigCuenta()
  const ruta = usePathname()

  if (sesion === undefined)
    return <p className="text-sm text-muted-foreground">Cargando…</p>
  if (sesion === null)
    return (
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <Temario temario={temario} />
        <div className="h-fit border p-5">
          <p className="m-0 font-semibold">
            Es gratis. Solo necesitas tu cuenta del Centro.
          </p>
          <p className="mt-1 mb-4 text-sm text-muted-foreground">
            La misma cuenta sirve en la Red STEAM.
          </p>
          <Link href={`${rutas.ingresar}?next=${encodeURIComponent(ruta)}`}>
            <Button size="lg" className="w-full">
              <LogInIcon data-icon="inline-start" /> Ingresa para inscribirte
            </Button>
          </Link>
        </div>
      </div>
    )
  return (
    <Aula
      key={sesion.user.id}
      curso={curso}
      temario={temario}
      userId={sesion.user.id}
    />
  )
}

function Temario({ temario }: { temario: Tema[] }) {
  return (
    <section aria-labelledby="temario-titulo">
      <h2 id="temario-titulo" className="text-lg font-bold">
        Contenido del curso
      </h2>
      {temario.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Las lecciones se publican pronto.
        </p>
      ) : (
        <ol className="mt-3 divide-y border">
          {temario.map((t, i) => {
            const Icono = ICONO[t.tipo]
            return (
              <li key={i} className="flex items-center gap-3 px-4 py-3 text-sm">
                <Icono
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <span className="flex-1">{t.titulo}</span>
                {t.minutos ? (
                  <span className="text-xs text-muted-foreground">
                    {t.minutos} min
                  </span>
                ) : null}
              </li>
            )
          })}
          <li className="flex items-center gap-3 px-4 py-3 text-sm font-semibold">
            <ListChecksIcon
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            Evaluación final y certificado
          </li>
        </ol>
      )}
    </section>
  )
}

type Estado = {
  inscrito: boolean
  lecciones: Leccion[]
  vistas: Set<string>
  codigo: string | null
  mejor: number | null
}

function Aula({
  curso,
  temario,
  userId,
}: {
  curso: Curso
  temario: Tema[]
  userId: string
}) {
  const sb = useSupabase()
  const aprende = useMemo(() => sb.schema("aprende"), [sb])
  const [e, setE] = useState<Estado | null>(null)
  const [actual, setActual] = useState<string | "evaluacion" | null>(null)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async (): Promise<Estado> => {
    const [ins, lec, cred, int] = await Promise.all([
      aprende
        .from("inscripciones")
        .select("curso_id")
        .eq("curso_id", curso.id)
        .eq("user_id", userId)
        .maybeSingle(),
      aprende
        .from("lecciones")
        .select("*")
        .eq("curso_id", curso.id)
        .order("orden")
        .order("created_at"),
      aprende
        .from("credenciales")
        .select("codigo")
        .eq("curso_id", curso.id)
        .eq("user_id", userId)
        .maybeSingle(),
      aprende
        .from("intentos")
        .select("puntaje")
        .eq("curso_id", curso.id)
        .eq("user_id", userId)
        .order("puntaje", { ascending: false })
        .limit(1),
    ])
    const lecciones = (lec.data as Leccion[]) ?? []
    const ids = lecciones.map((l) => l.id)
    const pr = ids.length
      ? await aprende
          .from("progreso")
          .select("leccion_id")
          .eq("user_id", userId)
          .in("leccion_id", ids)
      : { data: [] }
    return {
      inscrito: !!ins.data,
      lecciones,
      vistas: new Set(
        ((pr.data as { leccion_id: string }[]) ?? []).map((p) => p.leccion_id)
      ),
      codigo: (cred.data as { codigo: string } | null)?.codigo ?? null,
      mejor: (int.data as { puntaje: number }[] | null)?.[0]?.puntaje ?? null,
    }
  }, [aprende, curso.id, userId])

  useEffect(() => {
    let vigente = true
    cargar().then((nuevo) => {
      if (!vigente) return
      setE(nuevo)
      // Abre la primera lección sin ver.
      setActual(
        (a) =>
          a ??
          nuevo.lecciones.find((l) => !nuevo.vistas.has(l.id))?.id ??
          nuevo.lecciones[0]?.id ??
          "evaluacion"
      )
    })
    return () => {
      vigente = false
    }
  }, [cargar])

  async function inscribirme() {
    setError(null)
    const { error } = await aprende
      .from("inscripciones")
      .insert({ curso_id: curso.id, user_id: userId })
    if (error) return setError(mensajeError(error))
    const nuevo = await cargar()
    setE(nuevo)
    setActual(nuevo.lecciones[0]?.id ?? "evaluacion")
  }

  async function marcar(l: Leccion, vista: boolean) {
    if (!e) return
    const vistas = new Set(e.vistas)
    if (vista) vistas.add(l.id)
    else vistas.delete(l.id)
    setE({ ...e, vistas })
    const { error } = vista
      ? await aprende
          .from("progreso")
          .upsert(
            { user_id: userId, leccion_id: l.id },
            { ignoreDuplicates: true }
          )
      : await aprende
          .from("progreso")
          .delete()
          .eq("user_id", userId)
          .eq("leccion_id", l.id)
    if (error) setError(mensajeError(error))
  }

  if (e === null)
    return <p className="text-sm text-muted-foreground">Cargando…</p>

  if (!e.inscrito)
    return (
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <Temario temario={temario} />
        <div className="flex h-fit flex-col gap-3 border p-5">
          <p className="m-0 font-semibold">¿Empezamos?</p>
          <p className="m-0 text-sm text-muted-foreground">
            Al inscribirte se guarda tu avance y puedes presentar la evaluación
            cuando termines.
          </p>
          {error && <Aviso tipo="error">{error}</Aviso>}
          <Button size="lg" onClick={inscribirme}>
            Inscribirme gratis <ArrowRightIcon data-icon="inline-end" />
          </Button>
        </div>
      </div>
    )

  const total = e.lecciones.length
  const hechas = e.lecciones.filter((l) => e.vistas.has(l.id)).length
  const pct = total ? Math.round((hechas / total) * 100) : 100
  const leccion = e.lecciones.find((l) => l.id === actual) ?? null
  const indice = leccion ? e.lecciones.indexOf(leccion) : -1

  return (
    <div className="grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <nav
        aria-label="Lecciones del curso"
        className="h-fit border lg:sticky lg:top-24"
      >
        <div className="border-b p-4">
          <p className="m-0 text-sm font-semibold">Tu avance</p>
          <div
            className="mt-2 h-2 bg-muted"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Avance del curso"
          >
            <div
              className="h-2 bg-primary transition-[width]"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="m-0 mt-1 text-xs text-muted-foreground">
            {hechas} de {total} lecciones · {pct} %
          </p>
        </div>
        <ol className="m-0 list-none p-0">
          {e.lecciones.map((l, i) => {
            const vista = e.vistas.has(l.id)
            return (
              <li key={l.id}>
                <button
                  type="button"
                  onClick={() => setActual(l.id)}
                  aria-current={actual === l.id ? "step" : undefined}
                  className="flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left text-sm hover:bg-muted aria-[current=step]:bg-muted aria-[current=step]:font-semibold"
                >
                  {vista ? (
                    <CheckCircle2Icon
                      className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                      aria-label="Vista"
                    />
                  ) : (
                    <CircleIcon
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-label="Pendiente"
                    />
                  )}
                  <span className="flex-1">
                    {i + 1}. {l.titulo}
                  </span>
                </button>
              </li>
            )
          })}
          <li className="border-t">
            <button
              type="button"
              onClick={() => setActual("evaluacion")}
              aria-current={actual === "evaluacion" ? "step" : undefined}
              className="flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left text-sm font-semibold hover:bg-muted aria-[current=step]:bg-muted"
            >
              {e.codigo ? (
                <AwardIcon
                  className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <ListChecksIcon
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              Evaluación final
            </button>
          </li>
        </ol>
      </nav>

      <div className="min-w-0">
        {error && (
          <div className="mb-4">
            <Aviso tipo="error">{error}</Aviso>
          </div>
        )}
        {e.codigo && <Aprobado codigo={e.codigo} />}
        {leccion ? (
          <article className="flex flex-col gap-5">
            <header>
              <p className="m-0 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                Lección {indice + 1} de {total}
                {leccion.minutos ? ` · ${leccion.minutos} min` : ""}
              </p>
              <h2 className="m-0 mt-1 text-2xl font-extrabold">
                {leccion.titulo}
              </h2>
            </header>
            {leccion.tipo === "video" &&
              (idYoutube(leccion.url) ? (
                <YouTubeFacade
                  videoId={idYoutube(leccion.url)!}
                  title={leccion.titulo}
                  className="aspect-video w-full"
                />
              ) : esArchivoVideo(leccion.url) ? (
                <video
                  key={leccion.id}
                  src={leccion.url!}
                  controls
                  preload="metadata"
                  playsInline
                  className="aspect-video w-full bg-black"
                >
                  <a href={leccion.url!}>Descargar el video</a>
                </video>
              ) : (
                <a
                  href={leccion.url ?? "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-primary underline"
                >
                  Ver el video{" "}
                  <ExternalLinkIcon
                    className="inline size-4"
                    aria-hidden="true"
                  />
                </a>
              ))}
            {leccion.contenido && (
              <Markdown className="max-w-[70ch]">{leccion.contenido}</Markdown>
            )}
            {leccion.tipo === "enlace" && leccion.url && (
              <a
                href={leccion.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 w-fit items-center gap-2 border px-4 text-sm font-semibold hover:bg-muted"
              >
                <ExternalLinkIcon className="size-4" aria-hidden="true" /> Abrir
                el recurso
              </a>
            )}
            <div className="flex flex-wrap gap-3 border-t pt-5">
              {e.vistas.has(leccion.id) ? (
                <Button
                  variant="outline"
                  onClick={() => marcar(leccion, false)}
                >
                  <CheckCircle2Icon data-icon="inline-start" /> Vista ·
                  desmarcar
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    marcar(leccion, true)
                    setActual(e.lecciones[indice + 1]?.id ?? "evaluacion")
                  }}
                >
                  <CheckCircle2Icon data-icon="inline-start" /> Marcar como
                  vista y seguir
                </Button>
              )}
              {e.vistas.has(leccion.id) && (
                <Button
                  variant="outline"
                  onClick={() =>
                    setActual(e.lecciones[indice + 1]?.id ?? "evaluacion")
                  }
                >
                  Siguiente <ArrowRightIcon data-icon="inline-end" />
                </Button>
              )}
            </div>
          </article>
        ) : (
          <Evaluacion
            curso={curso}
            faltan={total - hechas}
            mejor={e.mejor}
            aprobado={!!e.codigo}
            onTerminado={async () => setE(await cargar())}
          />
        )}
      </div>
    </div>
  )
}

function Aprobado({ codigo }: { codigo: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 border border-emerald-500/40 bg-emerald-500/10 p-4">
      <AwardIcon
        className="size-6 text-emerald-700 dark:text-emerald-300"
        aria-hidden="true"
      />
      <p className="m-0 flex-1 text-sm font-semibold">
        ¡Aprobaste el curso! Tu certificado ya está listo.
      </p>
      <a
        href={urlCertificadoPdf(codigo)}
        className="inline-flex min-h-9 items-center gap-1.5 border bg-background px-3 text-xs font-semibold hover:bg-muted"
      >
        <DownloadIcon className="size-4" aria-hidden="true" /> PDF
      </a>
      <Link
        href={`/verificar/${codigo}`}
        className="inline-flex min-h-9 items-center gap-1.5 border bg-background px-3 text-xs font-semibold hover:bg-muted"
      >
        <ExternalLinkIcon className="size-4" aria-hidden="true" /> Insignia y
        LinkedIn
      </Link>
    </div>
  )
}

type PreguntaEval = {
  id: string
  orden: number
  enunciado: string
  opciones: string[]
}
type Resultado = {
  puntaje: number
  aprobado: boolean
  codigo: string | null
  faltan_lecciones: number
}

function Evaluacion({
  curso,
  faltan,
  mejor,
  aprobado,
  onTerminado,
}: {
  curso: Curso
  faltan: number
  mejor: number | null
  aprobado: boolean
  onTerminado: () => void
}) {
  const sb = useSupabase()
  const aprende = useMemo(() => sb.schema("aprende"), [sb])
  const [preguntas, setPreguntas] = useState<PreguntaEval[] | null>(null)
  const [respuestas, setRespuestas] = useState<Record<string, number>>({})
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    let vigente = true
    aprende.rpc("evaluacion", { p_curso: curso.id }).then(({ data }) => {
      if (vigente) setPreguntas((data as PreguntaEval[]) ?? [])
    })
    return () => {
      vigente = false
    }
  }, [aprende, curso.id])

  async function enviar(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (!preguntas) return
    const sinResponder = preguntas.findIndex(
      (p) => respuestas[p.id] === undefined
    )
    if (sinResponder >= 0)
      return setError(`Te falta responder la pregunta ${sinResponder + 1}.`)
    setError(null)
    setEnviando(true)
    const { data, error } = await aprende.rpc("enviar_evaluacion", {
      p_curso: curso.id,
      p_respuestas: respuestas,
    })
    setEnviando(false)
    if (error) return setError(mensajeError(error))
    const r = (data as Resultado[])[0]
    setResultado(r)
    if (r.aprobado) setRespuestas({})
    onTerminado()
  }

  if (preguntas === null)
    return <p className="text-sm text-muted-foreground">Cargando evaluación…</p>

  return (
    <section aria-labelledby="eval-titulo" className="flex flex-col gap-5">
      <header>
        <h2 id="eval-titulo" className="m-0 text-2xl font-extrabold">
          Evaluación final
        </h2>
        <p className="m-0 mt-1 text-sm text-muted-foreground">
          {preguntas.length
            ? `${preguntas.length} preguntas. Apruebas con ${curso.nota_minima} % y puedes intentarlo las veces que quieras.`
            : "Este curso no tiene preguntas: se aprueba al terminar todas las lecciones."}
          {mejor !== null ? ` Tu mejor nota: ${mejor} %.` : ""}
        </p>
      </header>

      {faltan > 0 && (
        <Aviso tipo="error">
          Te {faltan === 1 ? "falta 1 lección" : `faltan ${faltan} lecciones`}{" "}
          por ver. Puedes practicar la evaluación, pero el certificado se emite
          cuando termines todas.
        </Aviso>
      )}

      {resultado && (
        <div
          role="status"
          className={`border p-4 ${resultado.aprobado ? "border-emerald-500/40 bg-emerald-500/10" : "border-amber-500/40 bg-amber-500/10"}`}
        >
          <p className="m-0 text-lg font-extrabold">
            Obtuviste {resultado.puntaje} %
          </p>
          <p className="m-0 text-sm">
            {resultado.aprobado
              ? resultado.codigo
                ? "¡Aprobaste! Tu certificado quedó emitido."
                : "¡Aprobaste! Termina las lecciones pendientes y vuelve a enviar para recibir el certificado."
              : `Necesitas ${curso.nota_minima} %. Repasa las lecciones e inténtalo de nuevo.`}
          </p>
        </div>
      )}

      {!aprobado && (
        <form onSubmit={enviar} noValidate className="flex flex-col gap-6">
          {preguntas.map((p, i) => (
            <fieldset key={p.id} className="border p-4">
              <legend className="px-1 text-sm font-semibold">
                {i + 1}. {p.enunciado}
              </legend>
              <div className="mt-2 flex flex-col gap-1">
                {p.opciones.map((o, k) => (
                  <label
                    key={k}
                    className="flex min-h-11 cursor-pointer items-center gap-3 px-2 text-sm hover:bg-muted"
                  >
                    <input
                      type="radio"
                      name={p.id}
                      checked={respuestas[p.id] === k}
                      onChange={() =>
                        setRespuestas({ ...respuestas, [p.id]: k })
                      }
                      className="size-5 accent-[var(--primary)]"
                    />
                    {o}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {error && <Aviso tipo="error">{error}</Aviso>}
          <Button type="submit" size="lg" disabled={enviando} className="w-fit">
            {enviando
              ? "Calificando…"
              : preguntas.length
                ? "Enviar respuestas"
                : "Pedir mi certificado"}
          </Button>
        </form>
      )}
    </section>
  )
}
