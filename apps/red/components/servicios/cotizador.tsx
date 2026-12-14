"use client"

import { useMemo, useState, type FormEvent } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { CheckCircle2Icon, FileIcon, MailIcon, MessageCircleIcon, UploadIcon, XIcon } from "lucide-react"
import { Aviso, BotonPrincipal, Campo, mensajeError, useSesion, useSupabase } from "@cen/auth"
import { tipo } from "@/components/ui/tipografia"
import { subirArchivoR2 } from "@/components/ui/subir-archivo"
import { AREA_MAXIMA, SERVICIOS_COTIZABLES, leerStl, servicioPorTipo, type AulaCotizable, type TipoServicio } from "@/lib/cotizador"
import { enlaceWhatsapp, registrarContacto } from "@/lib/contactos"

const MAX_ARCHIVO = 50 * 1024 * 1024
const control =
  "block min-h-11 w-full border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

type Enviada = { aula: AulaCotizable; asunto: string; resumen: string; correoEnviado: boolean }

/**
 * Solicitud de cotización: la persona describe el trabajo, sube su archivo y elige el aula
 * (o el Centro). No se calculan precios: el aula responde por correo con el precio o con
 * la propuesta de convenio. Se puede enviar sin cuenta; adjuntar archivo sí pide sesión.
 */
export function Cotizador({ aulas }: { aulas: AulaCotizable[] }) {
  const params = useSearchParams()
  const sb = useSupabase()
  const sesion = useSesion()

  const inicialServicio = SERVICIOS_COTIZABLES.find((s) => s.tipo === params.get("servicio"))?.tipo ?? "impresion3d"
  const inicialAula = aulas.find((a) => a.slug === params.get("aula"))
  const [servicio, setServicio] = useState<TipoServicio>(
    inicialAula && !inicialAula.servicios.includes(inicialServicio) ? (inicialAula.servicios[0] ?? inicialServicio) : inicialServicio
  )
  const def = servicioPorTipo(servicio)
  const [material, setMaterial] = useState(def.materiales[0]?.id ?? "")
  const [medidas, setMedidas] = useState({ ancho: "", alto: "", fondo: "" })
  const [cantidad, setCantidad] = useState("1")
  const [archivo, setArchivo] = useState<File | null>(null)
  const [volumen, setVolumen] = useState<number | null>(null)
  const [lecturaArchivo, setLecturaArchivo] = useState<string | null>(null)
  const [aulaId, setAulaId] = useState(inicialAula?.id ?? "")
  const [datos, setDatos] = useState<{ nombre: string; correo: string | null; telefono: string; entidad: string; mensaje: string }>({
    nombre: "",
    correo: null,
    telefono: "",
    entidad: "",
    mensaje: "",
  })
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [enviada, setEnviada] = useState<Enviada | null>(null)

  // Mientras la persona no lo cambie, el correo es el de su cuenta.
  const correo = datos.correo ?? sesion?.user.email ?? ""

  const disponibles = useMemo(() => aulas.filter((a) => a.servicios.includes(servicio)), [aulas, servicio])
  const aula = disponibles.find((a) => a.id === aulaId) ?? null
  const mat = def.materiales.find((m) => m.id === material)
  const maxima = AREA_MAXIMA[servicio]

  function cambiarServicio(t: TipoServicio) {
    setServicio(t)
    setMaterial(servicioPorTipo(t).materiales[0]?.id ?? "")
    setArchivo(null)
    setVolumen(null)
    setLecturaArchivo(null)
  }

  async function elegirArchivo(f: File | null) {
    setVolumen(null)
    setLecturaArchivo(null)
    setErrores((e) => ({ ...e, archivo: "" }))
    if (!f) return setArchivo(null)
    if (f.size > MAX_ARCHIVO) {
      setArchivo(null)
      return setErrores((e) => ({ ...e, archivo: "El archivo debe pesar menos de 50 MB." }))
    }
    setArchivo(f)
    if (servicio === "impresion3d" && /\.stl$/i.test(f.name)) {
      const m = leerStl(await f.arrayBuffer())
      if (m) {
        setMedidas({ ancho: String(m.ancho), alto: String(m.alto), fondo: String(m.fondo) })
        setVolumen(m.volumenCm3)
        setLecturaArchivo(`Leímos el modelo: ${m.ancho} × ${m.alto} × ${m.fondo} mm.`)
      } else setLecturaArchivo("No pudimos leer las medidas del STL. Escríbelas a mano.")
    }
  }

  const num = (v: string) => Number(v.replace(",", ".")) || 0

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setAviso(null)
    const nuevos: Record<string, string> = {}
    if (!aula) nuevos.aula = "Elige el aula a la que le pides la cotización."
    if (datos.nombre.trim().length < 2) nuevos.nombre = "Escribe tu nombre."
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo.trim())) nuevos.correo = "Escribe un correo válido."
    if (datos.telefono && !/^\+?[0-9 ]{7,20}$/.test(datos.telefono.trim())) nuevos.telefono = "Escribe solo números."
    if (!archivo && datos.mensaje.trim().length < 10) nuevos.mensaje = "Cuéntale al aula qué necesitas."
    setErrores(nuevos)
    if (Object.keys(nuevos).length) {
      document.getElementById(`c-${Object.keys(nuevos)[0]}`)?.focus()
      return
    }
    if (!aula) return
    setEnviando(true)
    try {
      let subido = null
      if (archivo) {
        const { data } = await sb.auth.getSession()
        const token = data.session?.access_token
        if (!token) throw new Error("Para adjuntar el archivo inicia sesión de nuevo.")
        subido = await subirArchivoR2(archivo, "cotizaciones", token)
      }
      const entidad = datos.entidad.trim()
      const fila = {
        id: crypto.randomUUID(),
        aula_id: aula.id,
        servicio,
        material: mat?.nombre ?? null,
        ancho_mm: def.medidas ? num(medidas.ancho) || null : null,
        alto_mm: def.medidas ? num(medidas.alto) || null : null,
        fondo_mm: servicio === "impresion3d" ? num(medidas.fondo) || null : null,
        cantidad: Math.max(1, Math.floor(num(cantidad)) || 1),
        detalles: { ...(volumen ? { volumen_cm3: Math.round(volumen * 10) / 10 } : {}), ...(entidad ? { entidad } : {}) },
        archivo_url: subido?.url ?? null,
        archivo_nombre: subido?.nombre ?? null,
        mensaje: datos.mensaje.trim() || null,
        nombre: datos.nombre.trim(),
        correo: correo.trim().toLowerCase(),
        telefono: datos.telefono.trim() || null,
      }
      // El id se crea aquí porque sin cuenta no se puede leer la fila después de guardarla.
      const { error } = await sb.schema("red").from("cotizaciones").insert(fila)
      if (error) throw new Error(mensajeError(error))
      // El correo al aula sale desde el Centro. Si falla, la solicitud igual quedó guardada.
      const envio = await sb.functions.invoke("correos-red", { body: { tipo: "cotizacion", id: fila.id } }).catch(() => null)
      const correoEnviado = !!envio && !envio.error
      const medidasTexto = [fila.ancho_mm, fila.alto_mm, fila.fondo_mm].filter(Boolean).join(" × ")
      const resumen = [
        `Hola, envié una solicitud de cotización desde la Red STEAM al ${aula.nombre}.`,
        `Servicio: ${def.nombre}${mat ? ` en ${mat.nombre}` : ""}.`,
        medidasTexto ? `Medidas: ${medidasTexto} mm.` : "",
        fila.cantidad > 1 ? `Cantidad: ${fila.cantidad}.` : "",
        subido ? `Archivo: ${subido.url}` : "",
        fila.mensaje ? `Detalles: ${fila.mensaje}` : "",
        `Mi nombre es ${fila.nombre}${entidad ? ` (${entidad})` : ""}. Correo: ${fila.correo}${fila.telefono ? `, celular: ${fila.telefono}` : ""}.`,
      ]
        .filter(Boolean)
        .join("\n")
      setEnviada({ aula, asunto: `Solicitud de cotización: ${def.nombre}`, resumen, correoEnviado })
    } catch (err) {
      setAviso(err instanceof Error ? err.message : "No se pudo enviar la solicitud.")
    } finally {
      setEnviando(false)
    }
  }

  if (enviada) {
    const wa = enlaceWhatsapp(enviada.aula.whatsapp, enviada.resumen)
    return (
      <div className="iso-panel flex max-w-2xl flex-col gap-4 p-6">
        <CheckCircle2Icon className="size-8 text-emerald-600" aria-hidden="true" />
        <h2 className={tipo.h3}>Tu solicitud llegó al {enviada.aula.nombre}</h2>
        <p className="m-0 text-sm text-muted-foreground">
          El aula revisará lo que necesitas y te responderá al correo <strong>{correo}</strong> con el precio o la propuesta de
          convenio. {enviada.correoEnviado && "Ya le enviamos tu solicitud por correo. "}
          {sesion && (
            <>
              También puedes ver el estado en{" "}
              <Link href="/cuenta" className="text-link font-semibold underline">
                Mi cuenta
              </Link>
              .
            </>
          )}
        </p>
        {(wa || (!enviada.correoEnviado && enviada.aula.correo)) && (
          <>
            <p className="m-0 text-sm">Si quieres, avísale también directamente:</p>
            <div className="flex flex-wrap gap-2">
              {wa && (
                <a
                  href={wa}
                  onClick={() => registrarContacto(sb, enviada.aula.id, "whatsapp", "cotizador")}
                  className="inline-flex min-h-11 items-center gap-2 bg-[#25d366] px-4 font-semibold text-neutral-950"
                >
                  <MessageCircleIcon className="size-5" aria-hidden="true" /> WhatsApp
                </a>
              )}
              {!enviada.correoEnviado && enviada.aula.correo && (
                <a
                  href={`mailto:${enviada.aula.correo}?subject=${encodeURIComponent(enviada.asunto)}&body=${encodeURIComponent(enviada.resumen)}`}
                  onClick={() => registrarContacto(sb, enviada.aula.id, "correo", "cotizador")}
                  className="inline-flex min-h-11 items-center gap-2 border px-4 font-semibold hover:bg-accent"
                >
                  <MailIcon className="size-5" aria-hidden="true" /> Correo
                </a>
              )}
            </div>
          </>
        )}
        <button type="button" onClick={() => setEnviada(null)} className="text-link w-fit text-sm font-semibold underline">
          Hacer otra solicitud
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={enviar} noValidate className="grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-start">
      <div className="flex flex-col gap-8">
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-sm font-semibold">1. ¿Qué necesitas?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {SERVICIOS_COTIZABLES.map((s) => (
              <label
                key={s.tipo}
                className="iso-panel flex cursor-pointer gap-3 p-4 has-[:checked]:border-primary has-[:checked]:ring-2 has-[:checked]:ring-primary/40"
              >
                <input
                  type="radio"
                  name="servicio"
                  value={s.tipo}
                  checked={servicio === s.tipo}
                  onChange={() => cambiarServicio(s.tipo)}
                  className="mt-1 accent-[var(--primary)]"
                />
                <span>
                  <span className="block font-semibold">{s.nombre}</span>
                  <span className={`mt-1 block ${tipo.textoTarjeta}`}>{s.descripcion}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-3 text-sm font-semibold">2. Tu archivo y los detalles</legend>
          {sesion === null ? (
            <p className="m-0 text-sm text-muted-foreground">
              Para adjuntar tu archivo{" "}
              <Link href={`/ingresar?next=${encodeURIComponent("/cotizar")}`} className="text-link font-semibold underline">
                inicia sesión
              </Link>
              . También puedes enviar la solicitud sin cuenta: describe el trabajo y el aula te pedirá el archivo por correo.
            </p>
          ) : (
          <div className="space-y-2">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 border px-4 text-sm font-semibold hover:bg-accent">
              <UploadIcon className="size-4" aria-hidden="true" />
              {archivo ? "Cambiar archivo" : "Elegir archivo"}
              <input
                id="c-archivo"
                type="file"
                accept={def.archivos}
                className="sr-only"
                onChange={(e) => elegirArchivo(e.target.files?.[0] ?? null)}
                aria-describedby="c-archivo-ayuda"
              />
            </label>
            {archivo && (
              <p className="flex items-center gap-2 text-sm">
                <FileIcon className="size-4 text-link" aria-hidden="true" />
                <span className="break-all">{archivo.name}</span>
                <button type="button" onClick={() => elegirArchivo(null)} className="inline-flex size-8 items-center justify-center hover:bg-accent">
                  <XIcon className="size-4" aria-hidden="true" />
                  <span className="sr-only">Quitar archivo</span>
                </button>
              </p>
            )}
            <p id="c-archivo-ayuda" className={errores.archivo ? "text-sm text-destructive-foreground" : "text-xs text-muted-foreground"}>
              {errores.archivo || `Opcional. Formatos: ${def.archivos.replaceAll(",", " ")}. Hasta 50 MB.`}
            </p>
            {lecturaArchivo && <p className="text-sm text-link">{lecturaArchivo}</p>}
          </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {def.materiales.length > 0 && (
              <div className="space-y-1.5">
                <label htmlFor="c-material" className="block text-sm font-semibold">
                  Material
                </label>
                <select id="c-material" value={material} onChange={(e) => setMaterial(e.target.value)} className={control}>
                  {def.materiales.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre}
                    </option>
                  ))}
                </select>
                {mat?.nota && <p className="text-xs text-muted-foreground">{mat.nota}</p>}
              </div>
            )}
            <Campo
              id="c-cantidad"
              etiqueta="Cantidad"
              type="number"
              inputMode="numeric"
              min={1}
              max={500}
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
            />
            {def.medidas && (
              <>
                <Campo
                  id="c-ancho"
                  etiqueta="Ancho (mm, opcional)"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  value={medidas.ancho}
                  onChange={(e) => setMedidas((m) => ({ ...m, ancho: e.target.value }))}
                />
                <Campo
                  id="c-alto"
                  etiqueta={servicio === "impresion3d" ? "Largo (mm, opcional)" : "Alto (mm, opcional)"}
                  type="number"
                  inputMode="decimal"
                  min={1}
                  value={medidas.alto}
                  onChange={(e) => setMedidas((m) => ({ ...m, alto: e.target.value }))}
                />
                {servicio === "impresion3d" && (
                  <Campo
                    id="c-fondo"
                    etiqueta="Alto (mm, opcional)"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    value={medidas.fondo}
                    onChange={(e) => setMedidas((m) => ({ ...m, fondo: e.target.value }))}
                  />
                )}
              </>
            )}
            {maxima && (
              <p className="text-xs text-muted-foreground sm:col-span-2">
                Tamaño máximo de la máquina: {maxima.x} × {maxima.y}
                {maxima.z ? ` × ${maxima.z}` : ""} mm. Piezas más grandes se hacen por partes.
              </p>
            )}
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="c-mensaje" className="block text-sm font-semibold">
                Cuéntale al aula qué necesitas
              </label>
              <textarea
                id="c-mensaje"
                rows={4}
                maxLength={2000}
                value={datos.mensaje}
                onChange={(e) => setDatos((d) => ({ ...d, mensaje: e.target.value }))}
                aria-invalid={errores.mensaje ? true : undefined}
                aria-describedby={errores.mensaje ? "c-mensaje-error" : undefined}
                placeholder="Para qué es, color, para cuándo lo necesitas, si es para un colegio o un proyecto…"
                className="block w-full border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              />
              {errores.mensaje && (
                <p id="c-mensaje-error" className="text-sm text-destructive-foreground">
                  {errores.mensaje}
                </p>
              )}
            </div>
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-3 text-sm font-semibold">3. ¿A quién se la envías?</legend>
          <div className="space-y-1.5">
            <label htmlFor="c-aula" className="block text-sm font-semibold">
              Aula o Centro
            </label>
            <select
              id="c-aula"
              value={aula?.id ?? ""}
              onChange={(e) => setAulaId(e.target.value)}
              aria-invalid={errores.aula ? true : undefined}
              aria-describedby={errores.aula ? "c-aula-error" : undefined}
              className={control}
            >
              <option value="">Elige ({disponibles.length} reciben este servicio)</option>
              {disponibles.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre} · {a.municipio}
                </option>
              ))}
            </select>
            {errores.aula && (
              <p id="c-aula-error" className="text-sm text-destructive-foreground">
                {errores.aula}
              </p>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
              <Campo
                id="c-nombre"
                etiqueta="Tu nombre"
                autoComplete="name"
                value={datos.nombre}
                onChange={(e) => setDatos((d) => ({ ...d, nombre: e.target.value }))}
                error={errores.nombre}
              />
              <Campo
                id="c-correo"
                etiqueta="Correo para la respuesta"
                type="email"
                autoComplete="email"
                spellCheck={false}
                value={correo}
                onChange={(e) => setDatos((d) => ({ ...d, correo: e.target.value }))}
                error={errores.correo}
              />
              <Campo
                id="c-telefono"
                etiqueta="Celular (opcional)"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                value={datos.telefono}
                onChange={(e) => setDatos((d) => ({ ...d, telefono: e.target.value }))}
                error={errores.telefono}
              />
              <Campo
                id="c-entidad"
                etiqueta="Empresa, colegio o entidad (opcional)"
                autoComplete="organization"
                value={datos.entidad}
                onChange={(e) => setDatos((d) => ({ ...d, entidad: e.target.value }))}
              />
            </div>
        </fieldset>
      </div>

      <aside aria-labelledby="como-titulo" className="iso-panel flex flex-col gap-4 p-6 lg:sticky lg:top-24">
        <h2 id="como-titulo" className={tipo.etiqueta}>
          Cómo funciona
        </h2>
        <ol className="m-0 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
          <li>Describe el trabajo y, si lo tienes, sube el archivo.</li>
          <li>Elige el aula más cercana o el Centro de Prototipado.</li>
          <li>El aula revisa tu solicitud y te responde por correo con el precio, o con la propuesta de convenio si aplica.</li>
        </ol>
        {aula && (
          <p className="m-0 border-t pt-3 text-sm">
            Se enviará a <strong>{aula.nombre}</strong>.
          </p>
        )}
        {aviso && <Aviso tipo="error">{aviso}</Aviso>}
        {sesion !== undefined && (
          <BotonPrincipal type="submit" disabled={enviando}>
            {enviando ? "Enviando…" : "Enviar solicitud"}
          </BotonPrincipal>
        )}
      </aside>
    </form>
  )
}
