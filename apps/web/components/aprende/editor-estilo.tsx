"use client"

import { CheckIcon } from "lucide-react"
import {
  COLORES,
  ICONOS,
  type Color,
  type Estilo,
  type Icono,
} from "@/lib/aprende/estilo"
import { Insignia } from "@/components/aprende/insignia"

const control =
  "block min-h-11 w-full border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
const etiqueta = "block text-sm font-semibold"

/**
 * Diseño de la insignia y el certificado: color, ícono, título corto, firmante y una frase.
 * Muestra la insignia en vivo mientras se edita.
 */
export function EditorEstilo({
  valor,
  onChange,
  titulo,
  tipo,
  horas,
}: {
  valor: Estilo
  onChange: (e: Estilo) => void
  titulo: string
  tipo: "charla" | "curso"
  horas: number
}) {
  const cambiar = <K extends keyof Estilo>(k: K, v: Estilo[K]) =>
    onChange({ ...valor, [k]: v })
  const color = valor.color ?? "cian"
  const icono = valor.icono ?? "engranaje"

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_13rem]">
      <div className="flex flex-col gap-5">
        <fieldset>
          <legend className={etiqueta}>Color</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {(Object.keys(COLORES) as Color[]).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={color === c}
                onClick={() => cambiar("color", c)}
                title={COLORES[c].nombre}
                className="grid size-10 place-items-center border-2 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                style={{
                  background: COLORES[c].principal,
                  borderColor:
                    color === c ? "var(--foreground)" : "transparent",
                }}
              >
                {color === c && (
                  <CheckIcon
                    className="size-5 text-neutral-950"
                    aria-hidden="true"
                  />
                )}
                <span className="sr-only">{COLORES[c].nombre}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="space-y-1.5">
          <label htmlFor="estilo-icono" className={etiqueta}>
            Ícono
          </label>
          <select
            id="estilo-icono"
            value={icono}
            onChange={(e) => cambiar("icono", e.target.value as Icono)}
            className={control}
          >
            {(Object.keys(ICONOS) as Icono[]).map((i) => (
              <option key={i} value={i}>
                {ICONOS[i]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="estilo-titulo" className={etiqueta}>
            Título corto para la insignia{" "}
            <span className="font-normal text-muted-foreground">
              (opcional)
            </span>
          </label>
          <input
            id="estilo-titulo"
            maxLength={48}
            value={valor.titulo_insignia ?? ""}
            onChange={(e) => cambiar("titulo_insignia", e.target.value)}
            placeholder={titulo.slice(0, 48)}
            aria-describedby="estilo-titulo-ayuda"
            className={control}
          />
          <p id="estilo-titulo-ayuda" className="text-xs text-muted-foreground">
            Úsalo si el título es largo: la insignia muestra este texto y el
            certificado el título completo.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="estilo-firmante" className={etiqueta}>
              Firma
            </label>
            <input
              id="estilo-firmante"
              maxLength={80}
              value={valor.firmante ?? ""}
              onChange={(e) => cambiar("firmante", e.target.value)}
              placeholder="Coordinación"
              className={control}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="estilo-cargo" className={etiqueta}>
              Cargo
            </label>
            <input
              id="estilo-cargo"
              maxLength={100}
              value={valor.cargo ?? ""}
              onChange={(e) => cambiar("cargo", e.target.value)}
              placeholder="Centro de Prototipado · UNAL Manizales"
              className={control}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="estilo-mensaje" className={etiqueta}>
            Frase en el certificado{" "}
            <span className="font-normal text-muted-foreground">
              (opcional)
            </span>
          </label>
          <textarea
            id="estilo-mensaje"
            rows={2}
            maxLength={220}
            value={valor.mensaje ?? ""}
            onChange={(e) => cambiar("mensaje", e.target.value)}
            placeholder="Por su participación activa en la jornada de innovación educativa."
            className={`${control} py-2`}
          />
        </div>
      </div>

      <div className="flex flex-col items-center gap-2">
        <span className="text-[11px] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
          Vista previa
        </span>
        <Insignia
          titulo={titulo || "Título"}
          tipo={tipo}
          horas={horas || 1}
          estilo={valor}
          className="w-full max-w-52"
        />
      </div>
    </div>
  )
}
