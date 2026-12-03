"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowRightIcon, CalculatorIcon, GraduationCapIcon, MessageCircleIcon } from "lucide-react"
import { useSupabase } from "@cen/auth"
import { tipo } from "@/components/ui/tipografia"
import { SERVICIOS_COTIZABLES, type AulaCotizable, type TipoServicio } from "@/lib/cotizador"
import { enlaceWhatsapp, registrarContacto } from "@/lib/contactos"
import { CENTRO_URL } from "@/lib/site-config"

const control =
  "block min-h-11 w-full border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

/** Catálogo de la Red: qué hace cada aula, filtrable por servicio y municipio. */
export function CatalogoServicios({ aulas }: { aulas: AulaCotizable[] }) {
  const sb = useSupabase()
  const [servicio, setServicio] = useState<TipoServicio | "">("")
  const [municipio, setMunicipio] = useState("")
  const municipios = useMemo(() => [...new Set(aulas.map((a) => a.municipio))].sort((a, b) => a.localeCompare(b, "es")), [aulas])
  const lista = aulas.filter((a) => (!servicio || a.servicios.includes(servicio)) && (!municipio || a.municipio === municipio))

  return (
    <div className="flex flex-col gap-10">
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SERVICIOS_COTIZABLES.map((s) => {
          const cuantas = aulas.filter((a) => a.servicios.includes(s.tipo)).length
          return (
            <li key={s.tipo} className="iso-panel flex flex-col p-5">
              <p className={tipo.etiqueta}>{cuantas} aulas</p>
              <p className={`mt-1.5 ${tipo.h3}`}>{s.nombre}</p>
              <p className={`mt-1.5 ${tipo.textoTarjeta}`}>{s.descripcion}</p>
              {s.materiales.length > 0 && (
                <p className="mt-3 text-xs">
                  <span className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase">Materiales · </span>
                  {s.materiales.map((m) => m.nombre).join(", ")}
                </p>
              )}
              <Link href={`/cotizar?servicio=${s.tipo}`} className="text-link mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold">
                <CalculatorIcon className="size-4" aria-hidden="true" /> {s.calcula ? "Calcular precio" : "Pedir cotización"}
              </Link>
            </li>
          )
        })}
      </ul>

      <section aria-labelledby="donde-titulo" className="flex flex-col gap-4">
        <h2 id="donde-titulo" className={tipo.h3}>
          ¿Dónde lo hacen?
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:max-w-2xl">
          <div className="space-y-1.5">
            <label htmlFor="f-servicio" className="block text-sm font-semibold">
              Servicio
            </label>
            <select id="f-servicio" value={servicio} onChange={(e) => setServicio(e.target.value as TipoServicio | "")} className={control}>
              <option value="">Todos</option>
              {SERVICIOS_COTIZABLES.map((s) => (
                <option key={s.tipo} value={s.tipo}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="f-municipio" className="block text-sm font-semibold">
              Municipio
            </label>
            <select id="f-municipio" value={municipio} onChange={(e) => setMunicipio(e.target.value)} className={control}>
              <option value="">Todos</option>
              {municipios.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </div>
        </div>
        <p role="status" className="text-sm text-muted-foreground">
          {lista.length} {lista.length === 1 ? "aula" : "aulas"}
        </p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((a) => {
            const wa = enlaceWhatsapp(a.whatsapp, `Hola, escribo desde la Red STEAM de Caldas sobre los servicios del ${a.nombre}.`)
            return (
              <li key={a.id} className="iso-panel flex flex-col gap-2 p-4">
                <span className={tipo.etiqueta}>{a.municipio}</span>
                <Link href={`/aulas/${a.slug}`} className={`${tipo.h3} hover:underline`}>
                  {a.nombre}
                </Link>
                <ul className="flex flex-wrap gap-1.5">
                  {a.servicios.map((t) => (
                    <li key={t} className="border px-2 py-0.5 text-xs">
                      {SERVICIOS_COTIZABLES.find((s) => s.tipo === t)?.nombre}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <Link
                    href={`/cotizar?aula=${a.slug}${servicio ? `&servicio=${servicio}` : ""}`}
                    className="inline-flex min-h-10 items-center gap-1.5 border px-3 text-xs font-semibold hover:bg-accent"
                  >
                    <CalculatorIcon className="size-4" aria-hidden="true" /> Cotizar
                  </Link>
                  {wa && (
                    <a
                      href={wa}
                      onClick={() => registrarContacto(sb, a.id, "whatsapp", "catalogo")}
                      className="inline-flex min-h-10 items-center gap-1.5 bg-[#25d366] px-3 text-xs font-semibold text-neutral-950"
                    >
                      <MessageCircleIcon className="size-4" aria-hidden="true" /> WhatsApp
                    </a>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

type CursoCatalogo = { slug: string; titulo: string; resumen: string | null; horas: number; ofrecido_por: string | null }

/** Cursos publicados en Aprende (sitio del Centro), con el aula que los ofrece. */
export function CursosRed() {
  const sb = useSupabase()
  const [cursos, setCursos] = useState<CursoCatalogo[] | null>(null)

  useEffect(() => {
    let vigente = true
    sb.schema("aprende")
      .from("cursos")
      .select("slug, titulo, resumen, horas, ofrecido_por")
      .eq("publicado", true)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (vigente) setCursos((data as CursoCatalogo[]) ?? [])
      })
    return () => {
      vigente = false
    }
  }, [sb])

  if (cursos === null) return <p className="mt-6 text-sm text-muted-foreground">Cargando cursos…</p>
  if (cursos.length === 0) return <p className="mt-6 border border-dashed p-6 text-muted-foreground">Pronto habrá cursos publicados.</p>
  return (
    <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {cursos.map((c) => (
        <li key={c.slug}>
          <a href={`${CENTRO_URL}/aprende/cursos/${c.slug}`} className="iso-panel group flex h-full flex-col gap-1.5 p-4">
            <span className={tipo.etiqueta}>
              {c.ofrecido_por ?? "Centro de Prototipado"} · {c.horas} h
            </span>
            <span className={`flex items-start gap-2 ${tipo.h3}`}>
              <GraduationCapIcon className="mt-0.5 size-4 shrink-0 text-link" aria-hidden="true" />
              {c.titulo}
            </span>
            {c.resumen && <span className={tipo.textoTarjeta}>{c.resumen}</span>}
            <span className="text-link mt-auto inline-flex items-center gap-1 pt-2 text-xs font-semibold">
              Ver curso <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
