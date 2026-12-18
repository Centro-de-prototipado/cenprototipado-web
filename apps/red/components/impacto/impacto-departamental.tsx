import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"
import { Contador } from "@/components/ui/animaciones"
import { Antetitulo, tipo } from "@/components/ui/tipografia"
import {
  AULAS_INSTALADAS,
  AULAS_POR_VIGENCIA,
  AVANCE_META,
  CIFRAS_IMPACTO,
  FUENTES,
  META_AULAS,
} from "@/lib/impacto-departamental"

const COLOR_VIGENCIA: Record<string, string> = {
  "2024": "bg-primary",
  "2025": "bg-primary/60",
  "2026": "bg-muted-foreground/25",
}

/**
 * Impacto del programa Aulas STEAM en Caldas: cifras grandes y avance de la meta departamental.
 * `compacto` es la tarjeta de la portada (con enlace a /impacto); sin él se muestra completo, con fuentes.
 */
export function ImpactoDepartamental({
  compacto = false,
}: {
  compacto?: boolean
}) {
  const avance = AVANCE_META.toLocaleString("es-CO")
  return (
    <div className="iso-panel flex flex-col gap-8 p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Antetitulo>Impacto en Caldas</Antetitulo>
          <h2 id={compacto ? "impacto-titulo" : undefined} className={tipo.h2}>
            {compacto
              ? "Lo que ya logramos"
              : "Avance del programa Aulas STEAM"}
          </h2>
          <p className={`m-0 max-w-[60ch] ${tipo.textoTarjeta}`}>
            Una aula STEAM por municipio, financiada con la Estampilla Pro
            Universidad (Ordenanza 961 de 2023) y ejecutada por la Universidad
            Nacional, sede Manizales.
          </p>
        </div>
        {compacto && (
          <Link
            href="/impacto"
            className="inline-flex min-h-11 items-center gap-2 border px-4 text-sm font-semibold hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            Ver todo el impacto{" "}
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </Link>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-px border bg-border lg:grid-cols-3">
        {CIFRAS_IMPACTO.map((c) => (
          <div key={c.texto} className="flex flex-col gap-1 bg-card p-5">
            <dt className="sr-only">{c.texto}</dt>
            <dd className={`m-0 ${tipo.cifra}`}>
              <Contador
                valor={`${String(c.valor).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}${c.sufijo ?? ""}`}
              />
            </dd>
            <dd className={`m-0 ${tipo.rotulo}`}>{c.texto}</dd>
            {c.detalle && (
              <dd className="m-0 text-xs text-muted-foreground">{c.detalle}</dd>
            )}
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className={tipo.h3}>Meta: {META_AULAS} aulas</h3>
          <p className="m-0 text-sm">
            <strong className="tabular-nums">{avance} %</strong>{" "}
            <span className="text-muted-foreground">
              ({AULAS_INSTALADAS} de {META_AULAS} instaladas)
            </span>
          </p>
        </div>
        <div
          role="img"
          aria-label={`${AULAS_INSTALADAS} de ${META_AULAS} aulas instaladas: ${AULAS_POR_VIGENCIA.map((v) => `${v.aulas} en ${v.vigencia} (${v.estado})`).join(", ")}`}
          className="flex h-4 w-full overflow-hidden border"
        >
          {AULAS_POR_VIGENCIA.map((v) => (
            <span
              key={v.vigencia}
              className={COLOR_VIGENCIA[v.vigencia]}
              style={{ width: `${(v.aulas / META_AULAS) * 100}%` }}
            />
          ))}
        </div>
        <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 text-xs text-muted-foreground">
          {AULAS_POR_VIGENCIA.map((v) => (
            <li key={v.vigencia} className="inline-flex items-center gap-1.5">
              <span
                className={`inline-block size-2.5 ${COLOR_VIGENCIA[v.vigencia]}`}
                aria-hidden="true"
              />
              {v.vigencia}: {v.aulas}{" "}
              {v.estado === "instalada"
                ? v.aulas === 1
                  ? "instalada"
                  : "instaladas"
                : "por instalar"}
            </li>
          ))}
        </ul>
      </div>

      <p className="m-0 border-t pt-4 text-xs text-muted-foreground">
        Fuentes: {FUENTES.tablero}; {FUENTES.dama}.
        {!compacto &&
          " Cuando dos fuentes no coinciden, se usa la más reciente."}
      </p>
    </div>
  )
}
