import type { SupabaseClient } from "@supabase/supabase-js"

/** Guarda un clic en «WhatsApp» o «Correo» de un aula (sin datos personales). No bloquea. */
export function registrarContacto(
  sb: SupabaseClient,
  aulaId: string,
  canal: "whatsapp" | "correo",
  origen: "aula" | "catalogo" | "cotizador"
) {
  void sb
    .schema("red")
    .from("contactos")
    .insert({ aula_id: aulaId, canal, origen })
    .then(() => undefined)
}

/** Enlace de WhatsApp con un mensaje listo. */
export function enlaceWhatsapp(numero: string | null, texto: string) {
  const limpio = numero?.replace(/\D/g, "")
  if (!limpio) return null
  return `https://wa.me/${limpio.length === 10 ? `57${limpio}` : limpio}?text=${encodeURIComponent(texto)}`
}
