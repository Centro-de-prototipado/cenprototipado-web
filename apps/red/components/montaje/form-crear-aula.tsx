"use client"

import { useState, type FormEvent } from "react"
import { CheckCircle2Icon } from "lucide-react"
import { Aviso, BotonPrincipal, Campo, mensajeError, useSupabase } from "@cen/auth"
import { tipo } from "@/components/ui/tipografia"

export const TIPOS_ENTIDAD = {
  alcaldia: "Alcaldía o gobernación",
  colegio: "Colegio o institución educativa",
  universidad: "Universidad o institución de educación superior",
  empresa: "Empresa",
  fundacion: "Fundación u organización social",
  otra: "Otra",
} as const

type TipoEntidad = keyof typeof TIPOS_ENTIDAD

const control =
  "block min-h-11 w-full border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

const VACIO = {
  nombre: "",
  cargo: "",
  entidad: "",
  tipo_entidad: "" as TipoEntidad | "",
  municipio: "",
  departamento: "Caldas",
  correo: "",
  telefono: "",
  objetivo: "",
  disponibilidad: "",
  sitio: "", // trampa para robots: las personas no la ven
}

/** Formulario público para pedir una reunión con el Centro y montar un aula STEAM. */
export function FormCrearAula() {
  const sb = useSupabase()
  const [d, setD] = useState(VACIO)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [enviada, setEnviada] = useState(false)
  const cambiar = (k: keyof typeof VACIO) => (e: { target: { value: string } }) => setD((x) => ({ ...x, [k]: e.target.value }))

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setAviso(null)
    const n: Record<string, string> = {}
    if (d.nombre.trim().length < 2) n.nombre = "Escribe tu nombre."
    if (d.entidad.trim().length < 2) n.entidad = "Escribe el nombre de la entidad."
    if (!d.tipo_entidad) n.tipo_entidad = "Elige el tipo de entidad."
    if (d.municipio.trim().length < 2) n.municipio = "Escribe el municipio."
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.correo.trim())) n.correo = "Escribe un correo válido."
    if (d.telefono && !/^\+?[0-9 ]{7,20}$/.test(d.telefono.trim())) n.telefono = "Escribe solo números."
    setErrores(n)
    if (Object.keys(n).length) {
      document.getElementById(`m-${Object.keys(n)[0]}`)?.focus()
      return
    }
    if (d.sitio) return setEnviada(true)
    setEnviando(true)
    // El id se crea aquí porque sin cuenta no se puede leer la fila después de guardarla.
    const id = crypto.randomUUID()
    const { error } = await sb
      .schema("red")
      .from("solicitudes_aula")
      .insert({
        id,
        nombre: d.nombre.trim(),
        cargo: d.cargo.trim() || null,
        entidad: d.entidad.trim(),
        tipo_entidad: d.tipo_entidad,
        municipio: d.municipio.trim(),
        departamento: d.departamento.trim() || "Caldas",
        correo: d.correo.trim().toLowerCase(),
        telefono: d.telefono.trim() || null,
        objetivo: d.objetivo.trim() || null,
        disponibilidad: d.disponibilidad.trim() || null,
      })
    if (error) {
      setEnviando(false)
      return setAviso(mensajeError(error))
    }
    // Aviso por correo al Centro. Si falla, la solicitud igual quedó en el panel de Coordinación.
    await sb.functions.invoke("correos-red", { body: { tipo: "reunion", id } }).catch(() => null)
    setEnviando(false)
    setEnviada(true)
  }

  if (enviada)
    return (
      <div role="status" className="iso-panel flex max-w-2xl flex-col gap-3 p-6">
        <CheckCircle2Icon className="size-8 text-emerald-600" aria-hidden="true" />
        <h2 className={tipo.h3}>Recibimos tu solicitud</h2>
        <p className="m-0 text-sm text-muted-foreground">
          El equipo del Centro de Prototipado te escribirá a <strong>{d.correo}</strong> para acordar la reunión.
        </p>
      </div>
    )

  return (
    <form onSubmit={enviar} noValidate className="iso-panel grid gap-4 p-6 sm:grid-cols-2">
      <Campo id="m-nombre" etiqueta="Tu nombre" autoComplete="name" value={d.nombre} onChange={cambiar("nombre")} error={errores.nombre} />
      <Campo id="m-cargo" etiqueta="Cargo (opcional)" autoComplete="organization-title" value={d.cargo} onChange={cambiar("cargo")} />
      <Campo id="m-entidad" etiqueta="Entidad" autoComplete="organization" value={d.entidad} onChange={cambiar("entidad")} error={errores.entidad} />
      <div className="space-y-1.5">
        <label htmlFor="m-tipo_entidad" className="block text-sm font-semibold">
          Tipo de entidad
        </label>
        <select
          id="m-tipo_entidad"
          value={d.tipo_entidad}
          onChange={cambiar("tipo_entidad")}
          aria-invalid={errores.tipo_entidad ? true : undefined}
          aria-describedby={errores.tipo_entidad ? "m-tipo_entidad-error" : undefined}
          className={control}
        >
          <option value="">Elige una opción</option>
          {Object.entries(TIPOS_ENTIDAD).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        {errores.tipo_entidad && (
          <p id="m-tipo_entidad-error" className="text-sm text-destructive-foreground">
            {errores.tipo_entidad}
          </p>
        )}
      </div>
      <Campo id="m-municipio" etiqueta="Municipio" autoComplete="address-level2" value={d.municipio} onChange={cambiar("municipio")} error={errores.municipio} />
      <Campo id="m-departamento" etiqueta="Departamento" autoComplete="address-level1" value={d.departamento} onChange={cambiar("departamento")} />
      <Campo id="m-correo" etiqueta="Correo" type="email" autoComplete="email" spellCheck={false} value={d.correo} onChange={cambiar("correo")} error={errores.correo} />
      <Campo id="m-telefono" etiqueta="Celular (opcional)" type="tel" autoComplete="tel" inputMode="tel" value={d.telefono} onChange={cambiar("telefono")} error={errores.telefono} />
      <div className="space-y-1.5 sm:col-span-2">
        <label htmlFor="m-objetivo" className="block text-sm font-semibold">
          ¿Para qué quieren el aula? (opcional)
        </label>
        <textarea
          id="m-objetivo"
          rows={4}
          maxLength={2000}
          value={d.objetivo}
          onChange={cambiar("objetivo")}
          placeholder="A quién atendería, si ya tienen un espacio, presupuesto aproximado, fuente de financiación…"
          className="block w-full border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>
      <div className="sm:col-span-2">
        <Campo
          id="m-disponibilidad"
          etiqueta="¿Cuándo te queda bien la reunión? (opcional)"
          placeholder="Martes o jueves en la mañana, virtual"
          value={d.disponibilidad}
          onChange={cambiar("disponibilidad")}
        />
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="m-sitio">No llenar</label>
        <input id="m-sitio" tabIndex={-1} autoComplete="off" value={d.sitio} onChange={cambiar("sitio")} />
      </div>
      <p className="m-0 text-xs text-muted-foreground sm:col-span-2">
        Usamos estos datos solo para contactarte sobre el montaje del aula (Ley 1581 de 2012).
      </p>
      {aviso && (
        <div className="sm:col-span-2">
          <Aviso tipo="error">{aviso}</Aviso>
        </div>
      )}
      <div className="sm:col-span-2">
        <BotonPrincipal type="submit" disabled={enviando} className="w-auto">
          {enviando ? "Enviando…" : "Solicitar reunión"}
        </BotonPrincipal>
      </div>
    </form>
  )
}
