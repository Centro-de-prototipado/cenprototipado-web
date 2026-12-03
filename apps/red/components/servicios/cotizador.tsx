"use client"

import { useMemo, useState, type FormEvent } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { CheckCircle2Icon, FileIcon, MessageCircleIcon, UploadIcon, XIcon } from "lucide-react"
import { Aviso, BotonPrincipal, Campo, mensajeError, useSesion, useSupabase } from "@cen/auth"
import { tipo } from "@/components/ui/tipografia"
import { subirArchivoR2 } from "@/components/ui/subir-archivo"
import {
  AREA_MAXIMA,
  SERVICIOS_COTIZABLES,
  estimar,
  leerStl,
  pesos,
  servicioPorTipo,
  type AulaCotizable,
  type TipoServicio,
} from "@/lib/cotizador"
import { enlaceWhatsapp, registrarContacto } from "@/lib/contactos"


const MAX_ARCHIVO = 50 * 1024 * 1024
const control =
  "block min-h-11 w-full border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

type Enviada = { aula: AulaCotizable; resumen: string }

/** Cotizador: el cálculo es libre; enviar la solicitud al aula pide iniciar sesión. */
export function Cotizador({ aulas }: { aulas: AulaCotizable[] }) {
  const params = useSearchParams()
  const sb = useSupabase()
  const sesion = useSesion()

  const inicialServicio = SERVICIOS_COTIZABLES.find((s) => s.tipo === params.get("servicio"))?.tipo ?? "impresion3d"
  const inicialAula = aulas.find((a) => a.slug === params.get("aula"))
  const [servicio, setServicio] = useState<TipoServicio>(inicialAula && !inicialAula.servicios.includes(inicialServicio) ? (inicialAula.servicios[0] ?? inicialServicio) : inicialServicio)
  const def = servicioPorTipo(servicio)
  const [material, setMaterial] = useState(def.materiales[0]?.id ?? "")
  const [medidas, setMedidas] = useState({ ancho: "", alto: "", fondo: "" })
  const [cantidad, setCantidad] = useState("1")
  const [relleno, setRelleno] = useState("20")
  const [modo, setModo] = useState<"corte" | "grabado">("corte")
  const [archivo, setArchivo] = useState<File | null>(null)
  const [volumen, setVolumen] = useState<number | null>(null)
  const [lecturaArchivo, setLecturaArchivo] = useState<string | null>(null)
  const [aulaId, setAulaId] = useState(inicialAula?.id ?? "")
  const [datos, setDatos] = useState<{ nombre: string; correo: string | null; telefono: string; mensaje: string }>({ nombre: "", correo: null, telefono: "", mensaje: "" })
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [enviada, setEnviada] = useState<Enviada | null>(null)

  // Mientras la persona no lo cambie, el correo es el de su cuenta.
  const correo = datos.correo ?? sesion?.user.email ?? ""

  const disponibles = useMemo(() => aulas.filter((a) => a.servicios.includes(servicio)), [aulas, servicio])
  const aula = disponibles.find((a) => a.id === aulaId) ?? null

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
        setLecturaArchivo(`Leímos el modelo: ${m.ancho} × ${m.alto} × ${m.fondo} mm y ${m.volumenCm3.toFixed(1)} cm³.`)
      } else setLecturaArchivo("No pudimos leer las medidas del STL. Escríbelas a mano.")
    }
  }

  const num = (v: string) => Number(v.replace(",", ".")) || 0
  const estimado = estimar({
    servicio,
    material,
    ancho: num(medidas.ancho),
    alto: num(medidas.alto),
    fondo: num(medidas.fondo),
    cantidad: num(cantidad),
    relleno: num(relleno),
    modo,
    volumenCm3: volumen,
  })
  const mat = def.materiales.find((m) => m.id === material)
  const maxima = AREA_MAXIMA[servicio]

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setAviso(null)
    const nuevos: Record<string, string> = {}
    if (!aula) nuevos.aula = "Elige el aula que hará el trabajo."
    if (datos.nombre.trim().length < 2) nuevos.nombre = "Escribe tu nombre."
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo.trim())) nuevos.correo = "Escribe un correo válido."
    if (datos.telefono && !/^\+?[0-9 ]{7,20}$/.test(datos.telefono.trim())) nuevos.telefono = "Escribe solo números."
    if (!def.calcula && datos.mensaje.trim().length < 10) nuevos.mensaje = "Cuéntale al aula qué necesitas."
    if (def.calcula && !archivo && datos.mensaje.trim().length < 10) nuevos.mensaje = "Sube el archivo o describe la pieza."
    setErrores(nuevos)
    if (Object.keys(nuevos).length) {
      document.getElementById(`c-${Object.keys(nuevos)[0]}`)?.focus()
      return
    }
    if (!aula) return
    setEnviando(true)
    try {
      const { data } = await sb.auth.getSession()
      const token = data.session?.access_token
      if (!token) throw new Error("Inicia sesión de nuevo.")
      const subido = archivo ? await subirArchivoR2(archivo, "cotizaciones", token) : null
      const fila = {
        aula_id: aula.id,
        servicio,
        material: mat?.nombre ?? null,
        ancho_mm: num(medidas.ancho) || null,
        alto_mm: num(medidas.alto) || null,
        fondo_mm: servicio === "impresion3d" ? num(medidas.fondo) || null : null,
        cantidad: Math.max(1, Math.floor(num(cantidad)) || 1),
        detalles: servicio === "impresion3d" ? { relleno: num(relleno), volumen_cm3: volumen } : servicio === "laser" ? { modo } : {},
        archivo_url: subido?.url ?? null,
        archivo_nombre: subido?.nombre ?? null,
        estimado_min: estimado?.min ?? null,
        estimado_max: estimado?.max ?? null,
        horas_estimadas: estimado?.horas ?? null,
        mensaje: datos.mensaje.trim() || null,
        nombre: datos.nombre.trim(),
        correo: correo.trim().toLowerCase(),
        telefono: datos.telefono.trim() || null,
      }
      const { error } = await sb.schema("red").from("cotizaciones").insert(fila)
      if (error) throw new Error(mensajeError(error))
      const resumen = [
        `Hola, envié una cotización desde la Red STEAM al ${aula.nombre}.`,
        `Servicio: ${def.nombre}${mat ? ` en ${mat.nombre}` : ""}.`,
        fila.cantidad > 1 ? `Cantidad: ${fila.cantidad}.` : "",
        estimado ? `Estimado: ${pesos(estimado.min)} a ${pesos(estimado.max)}.` : "",
        `Mi nombre es ${fila.nombre}.`,
      ]
        .filter(Boolean)
        .join(" ")
      setEnviada({ aula, resumen })
    } catch (err) {
      setAviso(err instanceof Error ? err.message : "No se pudo enviar la cotización.")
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
          El aula revisará el archivo y te confirmará el precio final y la fecha de entrega. Puedes ver el estado en{" "}
          <Link href="/cuenta" className="text-link font-semibold underline">
            Mi cuenta
          </Link>
          .
        </p>
        {wa && (
          <a
            href={wa}
            onClick={() => registrarContacto(sb, enviada.aula.id, "whatsapp", "cotizador")}
            className="inline-flex min-h-11 w-fit items-center gap-2 bg-[#25d366] px-4 font-semibold text-neutral-950"
          >
            <MessageCircleIcon className="size-5" aria-hidden="true" /> Avisar al aula por WhatsApp
          </a>
        )}
        <button type="button" onClick={() => setEnviada(null)} className="text-link w-fit text-sm font-semibold underline">
          Hacer otra cotización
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
                <input type="radio" name="servicio" value={s.tipo} checked={servicio === s.tipo} onChange={() => cambiarServicio(s.tipo)} className="mt-1 accent-[var(--primary)]" />
                <span>
                  <span className="block font-semibold">{s.nombre}</span>
                  <span className={`mt-1 block ${tipo.textoTarjeta}`}>{s.descripcion}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-3 text-sm font-semibold">2. Tu archivo y las medidas</legend>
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
              {errores.archivo || `Formatos: ${def.archivos.replaceAll(",", " ")}. Hasta 50 MB. El archivo solo se sube al enviar la solicitud.`}
            </p>
            {lecturaArchivo && <p className="text-sm text-link">{lecturaArchivo}</p>}
          </div>

          {def.calcula && (
            <div className="grid gap-4 sm:grid-cols-2">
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
              <Campo id="c-cantidad" etiqueta="Cantidad de piezas" type="number" inputMode="numeric" min={1} max={500} value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
              <Campo id="c-ancho" etiqueta="Ancho (mm)" type="number" inputMode="decimal" min={1} value={medidas.ancho} onChange={(e) => setMedidas((m) => ({ ...m, ancho: e.target.value }))} />
              <Campo id="c-alto" etiqueta={servicio === "impresion3d" ? "Largo (mm)" : "Alto (mm)"} type="number" inputMode="decimal" min={1} value={medidas.alto} onChange={(e) => setMedidas((m) => ({ ...m, alto: e.target.value }))} />
              {servicio === "impresion3d" ? (
                <>
                  <Campo id="c-fondo" etiqueta="Alto (mm)" type="number" inputMode="decimal" min={1} value={medidas.fondo} onChange={(e) => setMedidas((m) => ({ ...m, fondo: e.target.value }))} />
                  <div className="space-y-1.5">
                    <label htmlFor="c-relleno" className="block text-sm font-semibold">
                      Relleno: {relleno} %
                    </label>
                    <input id="c-relleno" type="range" min={10} max={100} step={5} value={relleno} onChange={(e) => setRelleno(e.target.value)} className="w-full accent-[var(--primary)]" />
                    <p className="text-xs text-muted-foreground">20 % sirve para casi todo. Más relleno, más resistente y más caro.</p>
                  </div>
                </>
              ) : (
                servicio === "laser" && (
                  <div className="space-y-1.5">
                    <span className="block text-sm font-semibold">Trabajo</span>
                    <div className="flex gap-4">
                      {(["corte", "grabado"] as const).map((m) => (
                        <label key={m} className="inline-flex min-h-11 items-center gap-2 text-sm">
                          <input type="radio" name="modo" checked={modo === m} onChange={() => setModo(m)} className="accent-[var(--primary)]" />
                          {m === "corte" ? "Corte" : "Grabado"}
                        </label>
                      ))}
                    </div>
                  </div>
                )
              )}
              {maxima && (
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  Área máxima de la máquina: {maxima.x} × {maxima.y}
                  {maxima.z ? ` × ${maxima.z}` : ""} mm.
                </p>
              )}
            </div>
          )}
        </fieldset>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-3 text-sm font-semibold">3. Aula y tus datos</legend>
          <div className="space-y-1.5">
            <label htmlFor="c-aula" className="block text-sm font-semibold">
              Aula que hará el trabajo
            </label>
            <select
              id="c-aula"
              value={aula?.id ?? ""}
              onChange={(e) => setAulaId(e.target.value)}
              aria-invalid={errores.aula ? true : undefined}
              aria-describedby={errores.aula ? "c-aula-error" : undefined}
              className={control}
            >
              <option value="">Elige un aula ({disponibles.length} ofrecen este servicio)</option>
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
          {sesion === null ? (
            <div className="iso-panel flex flex-col gap-3 p-5">
              <p className="m-0 text-sm">Para enviar la solicitud al aula inicia sesión o crea una cuenta gratis. El cálculo lo puedes hacer sin cuenta.</p>
              <Link
                href={`/ingresar?next=${encodeURIComponent("/cotizar")}`}
                className="inline-flex min-h-11 w-fit items-center bg-primary px-5 font-semibold text-neutral-950"
              >
                Iniciar sesión para enviar
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo id="c-nombre" etiqueta="Tu nombre" autoComplete="name" value={datos.nombre} onChange={(e) => setDatos((d) => ({ ...d, nombre: e.target.value }))} error={errores.nombre} />
              <Campo id="c-correo" etiqueta="Correo" type="email" autoComplete="email" spellCheck={false} value={correo} onChange={(e) => setDatos((d) => ({ ...d, correo: e.target.value }))} error={errores.correo} />
              <Campo id="c-telefono" etiqueta="Celular (opcional)" type="tel" autoComplete="tel" inputMode="tel" value={datos.telefono} onChange={(e) => setDatos((d) => ({ ...d, telefono: e.target.value }))} error={errores.telefono} />
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="c-mensaje" className="block text-sm font-semibold">
                  {def.calcula ? "Detalles (opcional)" : "¿Qué necesitas?"}
                </label>
                <textarea
                  id="c-mensaje"
                  rows={3}
                  maxLength={2000}
                  value={datos.mensaje}
                  onChange={(e) => setDatos((d) => ({ ...d, mensaje: e.target.value }))}
                  aria-invalid={errores.mensaje ? true : undefined}
                  aria-describedby={errores.mensaje ? "c-mensaje-error" : undefined}
                  placeholder="Color, para cuándo lo necesitas, para qué es…"
                  className="block w-full border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                />
                {errores.mensaje && (
                  <p id="c-mensaje-error" className="text-sm text-destructive-foreground">
                    {errores.mensaje}
                  </p>
                )}
              </div>
            </div>
          )}
        </fieldset>
      </div>

      <aside aria-labelledby="estimado-titulo" className="iso-panel flex flex-col gap-4 p-6 lg:sticky lg:top-24">
        <h2 id="estimado-titulo" className={tipo.etiqueta}>
          Precio estimado
        </h2>
        {!def.calcula ? (
          <p className="m-0 text-sm text-muted-foreground">Este servicio no tiene cálculo automático. El aula te dará el precio según lo que describas.</p>
        ) : estimado ? (
          <>
            <p className={`m-0 ${tipo.cifra}`} aria-live="polite">
              {pesos(estimado.min)} – {pesos(estimado.max)}
            </p>
            <p className="m-0 text-sm text-muted-foreground">
              Unas {estimado.horas} h de máquina. Entrega habitual: 3 a 5 días hábiles.
            </p>
            <ul className="m-0 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
              {estimado.detalle.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
            {estimado.avisos.map((a) => (
              <Aviso key={a} tipo="error">
                {a}
              </Aviso>
            ))}
          </>
        ) : (
          <p className="m-0 text-sm text-muted-foreground">Sube el archivo o escribe las medidas para ver el precio.</p>
        )}
        <p className="m-0 border-t pt-3 text-xs text-muted-foreground">
          Es un valor de referencia. El precio final lo confirma el aula al revisar tu archivo.
        </p>
        {aviso && <Aviso tipo="error">{aviso}</Aviso>}
        {sesion && (
          <BotonPrincipal type="submit" disabled={enviando}>
            {enviando ? "Enviando…" : "Enviar solicitud al aula"}
          </BotonPrincipal>
        )}
      </aside>
    </form>
  )
}
