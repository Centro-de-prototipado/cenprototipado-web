"use client"

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
import Link from "next/link"
import { ArrowLeftIcon, ArrowRightIcon, EyeOffIcon, PencilIcon, PlusIcon, ScanFaceIcon, SendIcon, Trash2Icon, XIcon } from "lucide-react"
import { Aviso, BotonPrincipal, BotonSecundario, Campo, mensajeError, useSupabase } from "@cen/auth"
import {
  AREAS,
  COLUMNAS_PROYECTO,
  NIVELES,
  estadoProyecto,
  urlProyecto,
  type ArchivoProyecto,
  type Area,
  type Nivel,
  type Proyecto,
} from "@/lib/proyectos"
import { tipo } from "@/components/ui/tipografia"
import { SubirArchivo } from "@/components/ui/subir-archivo"
import { DifuminarFoto } from "@/components/proyectos/difuminar-foto"
import type { AulaCorta } from "@/components/panel/use-roles"

type Borrador = {
  titulo: string
  resumen: string
  descripcion: string
  area: Area
  nivel: Nivel | ""
  anio: string
  participantes: string
  materiales: string
  enlace: string
  portada_url: string
  galeria: string[]
  video_url: string
  archivos: ArchivoProyecto[]
}

const VACIO: Borrador = {
  titulo: "",
  resumen: "",
  descripcion: "",
  area: "robotica",
  nivel: "",
  anio: String(new Date().getFullYear()),
  participantes: "",
  materiales: "",
  enlace: "",
  portada_url: "",
  galeria: [],
  video_url: "",
  archivos: [],
}

const MAX_FOTOS = 12
const MAX_ARCHIVOS = 10

const control =
  "block w-full border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
const boton =
  "inline-flex min-h-9 items-center gap-1.5 border px-3 text-xs font-semibold hover:bg-accent disabled:opacity-50"

function desdeProyecto(p: Proyecto): Borrador {
  return {
    titulo: p.titulo,
    resumen: p.resumen,
    descripcion: p.descripcion ?? "",
    area: p.area,
    nivel: p.nivel ?? "",
    anio: p.anio ? String(p.anio) : "",
    participantes: p.participantes ?? "",
    materiales: (p.materiales ?? []).join(", "),
    enlace: p.enlace ?? "",
    portada_url: p.portada_url ?? "",
    galeria: p.galeria ?? [],
    video_url: p.video_url ?? "",
    archivos: p.archivos ?? [],
  }
}

function validar(b: Borrador) {
  const e: Partial<Record<keyof Borrador, string>> = {}
  if (b.titulo.trim().length < 3) e.titulo = "Escribe un título de al menos 3 letras."
  if (b.resumen.trim().length < 10) e.resumen = "Escribe un resumen de al menos 10 caracteres."
  if (b.resumen.length > 280) e.resumen = "El resumen admite hasta 280 caracteres."
  if (b.anio && !/^(20[1-9]\d|2100)$/.test(b.anio)) e.anio = "Escribe un año de 4 cifras, por ejemplo 2026."
  if (b.enlace && !/^https?:\/\/\S+$/.test(b.enlace.trim())) e.enlace = "El enlace debe empezar por https://"
  if (b.video_url && !/^https?:\/\/\S+$/.test(b.video_url.trim())) e.video_url = "El enlace del video debe empezar por https://"
  return e
}

/** Proyectos de un aula: lista con su estado y formulario para crear, editar y enviar al Centro. */
export function GestionProyectos({ aula }: { aula: AulaCorta }) {
  const sb = useSupabase()
  const red = useMemo(() => sb.schema("red"), [sb])
  const [proyectos, setProyectos] = useState<Proyecto[] | null>(null)
  const [editando, setEditando] = useState<"nuevo" | string | null>(null)
  const [borrador, setBorrador] = useState<Borrador>(VACIO)
  const [errores, setErrores] = useState<Partial<Record<keyof Borrador, string>>>({})
  const [aviso, setAviso] = useState<{ tipo: "exito" | "error"; texto: string } | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [difuminando, setDifuminando] = useState<number | null>(null)

  const leer = useCallback(
    () => red.from("proyectos").select(COLUMNAS_PROYECTO).eq("aula_id", aula.id).order("created_at", { ascending: false }),
    [red, aula.id]
  )
  const recargar = useCallback(async () => {
    const { data } = await leer()
    setProyectos((data as unknown as Proyecto[]) ?? [])
  }, [leer])

  useEffect(() => {
    let vigente = true
    leer().then(({ data }) => {
      if (vigente) setProyectos((data as unknown as Proyecto[]) ?? [])
    })
    return () => {
      vigente = false
    }
  }, [leer])

  const cambiar = <K extends keyof Borrador>(campo: K, valor: Borrador[K]) => setBorrador((b) => ({ ...b, [campo]: valor }))
  const actual = editando && editando !== "nuevo" ? proyectos?.find((p) => p.id === editando) : undefined

  function abrir(p?: Proyecto) {
    setEditando(p ? p.id : "nuevo")
    setBorrador(p ? desdeProyecto(p) : VACIO)
    setErrores({})
    setAviso(null)
  }

  async function guardar(enviar: boolean) {
    const nuevos = validar(borrador)
    setErrores(nuevos)
    if (Object.keys(nuevos).length) {
      document.getElementById(`p-${Object.keys(nuevos)[0]}`)?.focus()
      return
    }
    if (
      actual?.publicado &&
      !window.confirm("Este proyecto está publicado. Al guardar los cambios se oculta hasta que el Centro los apruebe. ¿Continuar?")
    )
      return
    // La base exige enlaces completos (https://…): las rutas cortas del sitio se completan con su dominio.
    const completa = (u: string) => new URL(u, window.location.origin).href
    const galeria = borrador.galeria.map(completa)
    const materiales = [...new Set(borrador.materiales.split(",").map((m) => m.trim()).filter(Boolean))].slice(0, 15)
    const fila = {
      aula_id: aula.id,
      titulo: borrador.titulo.trim(),
      resumen: borrador.resumen.trim(),
      descripcion: borrador.descripcion.trim() || null,
      area: borrador.area,
      nivel: borrador.nivel || null,
      anio: borrador.anio ? Number(borrador.anio) : null,
      participantes: borrador.participantes.trim() || null,
      materiales,
      enlace: borrador.enlace.trim() || null,
      portada_url: borrador.portada_url ? completa(borrador.portada_url) : galeria[0] || null,
      galeria,
      video_url: borrador.video_url.trim() || null,
      archivos: borrador.archivos,
      ...(enviar ? { revision: "enviado" } : {}),
    }
    setGuardando(true)
    const { error } =
      editando === "nuevo" ? await red.from("proyectos").insert(fila) : await red.from("proyectos").update(fila).eq("id", editando!)
    setGuardando(false)
    if (error) return setAviso({ tipo: "error", texto: mensajeError(error) })
    setAviso({
      tipo: "exito",
      texto:
        enviar || actual?.publicado
          ? "Proyecto enviado al Centro. Aparecerá en la red cuando lo aprueben."
          : "Proyecto guardado como borrador. Envíalo al Centro cuando esté listo.",
    })
    setEditando(null)
    recargar()
  }

  async function enviar(p: Proyecto) {
    const { error } = await red.from("proyectos").update({ revision: "enviado" }).eq("id", p.id)
    setAviso(error ? { tipo: "error", texto: mensajeError(error) } : { tipo: "exito", texto: `«${p.titulo}» se envió al Centro para revisión.` })
    recargar()
  }

  async function ocultar(p: Proyecto) {
    const { error } = await red.from("proyectos").update({ publicado: false }).eq("id", p.id)
    setAviso(
      error
        ? { tipo: "error", texto: mensajeError(error) }
        : { tipo: "exito", texto: `«${p.titulo}» quedó oculto. Para volver a mostrarlo, envíalo de nuevo al Centro.` }
    )
    recargar()
  }

  async function borrar(p: Proyecto) {
    if (!window.confirm(`¿Borrar el proyecto «${p.titulo}»? No se puede deshacer.`)) return
    const { error } = await red.from("proyectos").delete().eq("id", p.id)
    setAviso(error ? { tipo: "error", texto: mensajeError(error) } : { tipo: "exito", texto: `Se borró «${p.titulo}».` })
    recargar()
  }

  function moverFoto(i: number, delta: number) {
    const g = [...borrador.galeria]
    const j = i + delta
    if (j < 0 || j >= g.length) return
    ;[g[i], g[j]] = [g[j], g[i]]
    cambiar("galeria", g)
  }

  return (
    <section aria-labelledby="proyectos-titulo" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="proyectos-titulo" className={tipo.h3}>
            Proyectos del aula
          </h2>
          <p className={`mt-1 ${tipo.textoTarjeta}`}>
            Cuando un proyecto esté listo, envíalo al Centro. Al aprobarlo se ve en la página del aula y en la galería de la red.
          </p>
        </div>
        {editando === null && (
          <BotonPrincipal type="button" onClick={() => abrir()} className="w-auto">
            <PlusIcon className="size-4" aria-hidden="true" /> Nuevo proyecto
          </BotonPrincipal>
        )}
      </div>

      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}

      {editando !== null && (
        <form
          onSubmit={(e: FormEvent<HTMLFormElement>) => {
            e.preventDefault()
            guardar(false)
          }}
          noValidate
          className="iso-panel flex flex-col gap-5 p-5"
          aria-label={editando === "nuevo" ? "Nuevo proyecto" : "Editar proyecto"}
        >
          <p className="m-0 font-bold">{editando === "nuevo" ? "Nuevo proyecto" : "Editar proyecto"}</p>
          {actual?.revision === "rechazado" && actual.nota_revision && (
            <Aviso tipo="error">Comentario del Centro: {actual.nota_revision}</Aviso>
          )}

          <Campo id="p-titulo" etiqueta="Título" value={borrador.titulo} onChange={(e) => cambiar("titulo", e.target.value)} error={errores.titulo} maxLength={120} />
          <div className="space-y-1.5">
            <label htmlFor="p-resumen" className="block text-sm font-semibold">
              Resumen
            </label>
            <textarea
              id="p-resumen"
              rows={2}
              maxLength={280}
              value={borrador.resumen}
              onChange={(e) => cambiar("resumen", e.target.value)}
              aria-invalid={errores.resumen ? true : undefined}
              aria-describedby="p-resumen-ayuda"
              className={`${control} min-h-20 py-2`}
            />
            <p id="p-resumen-ayuda" className={errores.resumen ? "text-sm text-destructive-foreground" : "text-xs text-muted-foreground"}>
              {errores.resumen ?? `Una o dos frases. ${borrador.resumen.length}/280`}
            </p>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="p-descripcion" className="block text-sm font-semibold">
              Descripción <span className="font-normal text-muted-foreground">(opcional)</span>
            </label>
            <textarea
              id="p-descripcion"
              rows={6}
              maxLength={5000}
              value={borrador.descripcion}
              onChange={(e) => cambiar("descripcion", e.target.value)}
              className={`${control} py-2`}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="p-area" className="block text-sm font-semibold">
                Área
              </label>
              <select id="p-area" value={borrador.area} onChange={(e) => cambiar("area", e.target.value as Area)} className={`${control} min-h-11`}>
                {Object.entries(AREAS).map(([valor, texto]) => (
                  <option key={valor} value={valor}>
                    {texto}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="p-nivel" className="block text-sm font-semibold">
                Nivel educativo
              </label>
              <select id="p-nivel" value={borrador.nivel} onChange={(e) => cambiar("nivel", e.target.value as Nivel | "")} className={`${control} min-h-11`}>
                <option value="">Sin indicar</option>
                {Object.entries(NIVELES).map(([valor, texto]) => (
                  <option key={valor} value={valor}>
                    {texto}
                  </option>
                ))}
              </select>
            </div>
            <Campo id="p-anio" etiqueta="Año" inputMode="numeric" value={borrador.anio} onChange={(e) => cambiar("anio", e.target.value)} error={errores.anio} />
          </div>

          <Campo
            id="p-materiales"
            etiqueta="Materiales y equipos (opcional)"
            ayuda="Separados por comas. Por ejemplo: impresora 3D, Arduino, cartón."
            value={borrador.materiales}
            onChange={(e) => cambiar("materiales", e.target.value)}
            maxLength={400}
          />
          <div className="space-y-1.5">
            <label htmlFor="p-participantes" className="block text-sm font-semibold">
              Participantes <span className="font-normal text-muted-foreground">(opcional)</span>
            </label>
            <textarea
              id="p-participantes"
              rows={2}
              maxLength={500}
              value={borrador.participantes}
              onChange={(e) => cambiar("participantes", e.target.value)}
              className={`${control} py-2`}
              aria-describedby="p-participantes-ayuda"
            />
            <p id="p-participantes-ayuda" className="text-xs text-muted-foreground">
              Por ejemplo: «Estudiantes de grado 10 con la docente Ana Pérez». Evita datos personales de menores.
            </p>
          </div>

          {/* Fotos */}
          <fieldset className="flex flex-col gap-3 border p-4">
            <legend className="px-1 text-sm font-semibold">Fotos (hasta {MAX_FOTOS})</legend>
            <p className="m-0 text-xs text-muted-foreground">
              La primera foto es la portada. Con el botón de la cara puedes difuminar rostros u otros datos de cada foto.
            </p>
            {borrador.galeria.length > 0 && (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {borrador.galeria.map((url, i) => (
                  <li key={url} className="flex flex-col gap-1.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={`Foto ${i + 1}`} className="aspect-video w-full border object-cover" />
                    <div className="flex gap-1">
                      <button type="button" onClick={() => moverFoto(i, -1)} disabled={i === 0} className={boton} aria-label={`Mover la foto ${i + 1} antes`}>
                        <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moverFoto(i, 1)}
                        disabled={i === borrador.galeria.length - 1}
                        className={boton}
                        aria-label={`Mover la foto ${i + 1} después`}
                      >
                        <ArrowRightIcon className="size-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDifuminando(i)}
                        className={`${boton} ml-auto`}
                        aria-label={`Difuminar partes de la foto ${i + 1}`}
                        title="Difuminar caras u otros datos"
                      >
                        <ScanFaceIcon className="size-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => cambiar("galeria", borrador.galeria.filter((u) => u !== url))}
                        className={boton}
                        aria-label={`Quitar la foto ${i + 1}`}
                      >
                        <XIcon className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    {i === 0 && <span className="text-[11px] font-semibold text-muted-foreground">Portada</span>}
                  </li>
                ))}
              </ul>
            )}
            {difuminando !== null && borrador.galeria[difuminando] && (
              <DifuminarFoto
                url={borrador.galeria[difuminando]}
                onCerrar={() => setDifuminando(null)}
                onListo={(nueva) =>
                  setBorrador((b) => {
                    const g = [...b.galeria]
                    const vieja = g[difuminando]
                    g[difuminando] = nueva
                    return { ...b, galeria: g, portada_url: b.portada_url === vieja ? "" : b.portada_url }
                  })
                }
              />
            )}
            <SubirArchivo
              carpeta="proyectos"
              aceptar="image/jpeg,image/png,image/webp"
              texto="Subir fotos (JPG, PNG o WebP)"
              varios
              deshabilitado={borrador.galeria.length >= MAX_FOTOS}
              onSubido={(a) =>
                setBorrador((b) => (b.galeria.length >= MAX_FOTOS ? b : { ...b, galeria: [...b.galeria, a.url], portada_url: "" }))
              }
            />
          </fieldset>

          {/* Video */}
          <fieldset className="flex flex-col gap-3 border p-4">
            <legend className="px-1 text-sm font-semibold">Video (opcional)</legend>
            <Campo
              id="p-video_url"
              etiqueta="Enlace de YouTube o del video subido"
              type="url"
              inputMode="url"
              placeholder="https://…"
              value={borrador.video_url}
              onChange={(e) => cambiar("video_url", e.target.value)}
              error={errores.video_url}
            />
            <SubirArchivo
              carpeta="proyectos"
              aceptar="video/mp4,video/webm,video/quicktime"
              texto="Subir video (MP4 o WebM, hasta 1 GB)"
              onSubido={(a) => cambiar("video_url", a.url)}
            />
          </fieldset>

          {/* Archivos */}
          <fieldset className="flex flex-col gap-3 border p-4">
            <legend className="px-1 text-sm font-semibold">Archivos para replicar el proyecto (opcional)</legend>
            <p className="m-0 text-xs text-muted-foreground">Planos, código, modelos STL, guías en PDF… hasta {MAX_ARCHIVOS} archivos.</p>
            {borrador.archivos.length > 0 && (
              <ul className="divide-y border text-sm">
                {borrador.archivos.map((a) => (
                  <li key={a.url} className="flex items-center gap-2 px-3 py-2">
                    <span className="min-w-0 flex-1 truncate">{a.nombre}</span>
                    <button
                      type="button"
                      onClick={() => cambiar("archivos", borrador.archivos.filter((x) => x.url !== a.url))}
                      className={boton}
                      aria-label={`Quitar ${a.nombre}`}
                    >
                      <XIcon className="size-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <SubirArchivo
              carpeta="proyectos"
              texto="Subir archivos"
              varios
              deshabilitado={borrador.archivos.length >= MAX_ARCHIVOS}
              onSubido={(a) =>
                setBorrador((b) =>
                  b.archivos.length >= MAX_ARCHIVOS ? b : { ...b, archivos: [...b.archivos, { nombre: a.nombre.slice(0, 120), url: a.url }] }
                )
              }
            />
          </fieldset>

          <Campo
            id="p-enlace"
            etiqueta="Otro enlace (opcional)"
            type="url"
            inputMode="url"
            placeholder="https://…"
            ayuda="Página, repositorio o carpeta con más información."
            value={borrador.enlace}
            onChange={(e) => cambiar("enlace", e.target.value)}
            error={errores.enlace}
          />

          <div className="flex flex-wrap gap-2">
            <BotonPrincipal type="button" disabled={guardando} className="w-auto" onClick={() => guardar(true)}>
              <SendIcon className="size-4" aria-hidden="true" /> {guardando ? "Guardando…" : "Guardar y enviar al Centro"}
            </BotonPrincipal>
            <BotonSecundario type="submit" disabled={guardando} className="w-auto">
              Guardar borrador
            </BotonSecundario>
            <BotonSecundario type="button" onClick={() => setEditando(null)} className="w-auto">
              Cancelar
            </BotonSecundario>
          </div>
        </form>
      )}

      {proyectos === null ? (
        <p className="text-sm text-muted-foreground">Cargando proyectos…</p>
      ) : proyectos.length === 0 ? (
        editando === null && <p className="border border-dashed p-5 text-sm text-muted-foreground">Esta aula todavía no tiene proyectos.</p>
      ) : (
        <ul className="divide-y border">
          {proyectos.map((p) => {
            const estado = estadoProyecto(p)
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <Link href={urlProyecto(p.id)} className="font-semibold hover:underline">
                    {p.titulo}
                  </Link>
                  <p className="m-0 text-xs text-muted-foreground">
                    {AREAS[p.area]}
                    {p.anio ? ` · ${p.anio}` : ""} · <span className={estado.clase}>{estado.texto}</span>
                    {p.destacado && " · Destacado"}
                  </p>
                  {p.revision === "rechazado" && p.nota_revision && (
                    <p className="m-0 mt-1 text-xs text-red-700 dark:text-red-300">Centro: {p.nota_revision}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => abrir(p)} className={boton}>
                    <PencilIcon className="size-4" aria-hidden="true" /> Editar<span className="sr-only"> «{p.titulo}»</span>
                  </button>
                  {!p.publicado && p.revision !== "enviado" && (
                    <button type="button" onClick={() => enviar(p)} className={boton}>
                      <SendIcon className="size-4" aria-hidden="true" /> Enviar al Centro<span className="sr-only"> «{p.titulo}»</span>
                    </button>
                  )}
                  {p.publicado && (
                    <button type="button" onClick={() => ocultar(p)} className={boton}>
                      <EyeOffIcon className="size-4" aria-hidden="true" /> Ocultar<span className="sr-only"> «{p.titulo}»</span>
                    </button>
                  )}
                  <button type="button" onClick={() => borrar(p)} className={`${boton} hover:bg-red-500/10`}>
                    <Trash2Icon className="size-4" aria-hidden="true" /> Borrar<span className="sr-only"> «{p.titulo}»</span>
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
