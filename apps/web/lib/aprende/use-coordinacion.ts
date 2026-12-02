"use client"

import { useEffect, useState } from "react"
import { useSesion, useSupabase } from "@cen/auth"

export type AulaGestionada = { id: string; nombre: string }

/**
 * ¿La persona con sesión es coordinación o administración? (roles de red.miembros, los
 * mismos de la Red STEAM) y ¿de qué aulas es gestora? `undefined` mientras se averigua;
 * `null` si no hay sesión.
 */
export function useCoordinacion():
  | { userId: string; esCoordinador: boolean; aulas: AulaGestionada[] }
  | null
  | undefined {
  const sb = useSupabase()
  const sesion = useSesion()
  const userId = sesion?.user.id
  const [estado, setEstado] = useState<{
    para: string
    valor: boolean
    aulas: AulaGestionada[]
  } | null>(null)

  useEffect(() => {
    if (!userId) return
    let vigente = true
    const red = sb.schema("red")
    Promise.all([
      red.rpc("es_coordinador"),
      red.from("miembros").select("aula_id").eq("rol", "gestor"),
    ]).then(async ([coord, miembros]) => {
      const ids = ((miembros.data as { aula_id: string }[]) ?? []).map(
        (m) => m.aula_id
      )
      const { data } = ids.length
        ? await red
            .from("aulas")
            .select("id, nombre")
            .in("id", ids)
            .order("nombre")
        : { data: [] }
      if (vigente)
        setEstado({
          para: userId,
          valor: coord.data === true,
          aulas: (data as AulaGestionada[]) ?? [],
        })
    })
    return () => {
      vigente = false
    }
  }, [sb, userId])

  if (sesion === undefined) return undefined
  if (sesion === null) return null
  if (!estado || estado.para !== sesion.user.id) return undefined
  return {
    userId: sesion.user.id,
    esCoordinador: estado.valor,
    aulas: estado.aulas,
  }
}
