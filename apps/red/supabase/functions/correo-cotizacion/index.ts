// Envía por correo una solicitud de cotización de la Red STEAM (función de Supabase, Deno).
//
// La página la llama justo después de guardar la solicitud en red.cotizaciones, con el id.
// Manda la solicitud al correo del aula (Responder a = la persona que la pidió) y una
// confirmación a la persona. Sale desde el correo del Centro por SMTP de Gmail.
//
// Seguridad: pide sesión (Verify JWT activado), solo envía solicitudes de quien llama
// y cada una una sola vez (columna notificada_at). Los destinos salen de la base de datos,
// nunca del navegador.
//
// Secretos (Edge Functions → Secrets): SMTP_USER (correo del Centro) y SMTP_PASS
// (contraseña de aplicación). SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY ya vienen dados.

import { createClient } from "jsr:@supabase/supabase-js@2"
import nodemailer from "npm:nodemailer@6.9.16"

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}

const SERVICIOS: Record<string, string> = {
  impresion3d: "Impresión 3D",
  laser: "Corte y grabado láser",
  cnc: "Fresado CNC y circuitos impresos",
  electronica: "Prototipado electrónico y soldadura",
  escaneo: "Escaneo 3D",
}

const responder = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...CORS, "Content-Type": "application/json" } })

const esc = (t: unknown) =>
  String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)

const fila = (k: string, v: string | null) =>
  v ? `<tr><td style="padding:6px 12px 6px 0;color:#555;vertical-align:top">${esc(k)}</td><td style="padding:6px 0">${v}</td></tr>` : ""

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS })
  if (req.method !== "POST") return responder({ error: "Método no permitido" }, 405)

  const usuarioSmtp = Deno.env.get("SMTP_USER")
  const claveSmtp = Deno.env.get("SMTP_PASS")
  if (!usuarioSmtp || !claveSmtp) return responder({ error: "Falta configurar el correo del Centro" }, 500)

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    db: { schema: "red" },
    auth: { persistSession: false },
  })

  // Quién llama.
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "")
  const { data: u } = await sb.auth.getUser(token)
  if (!u?.user) return responder({ error: "Inicia sesión" }, 401)

  let id = ""
  try {
    id = String((await req.json())?.id ?? "")
  } catch {
    /* cuerpo vacío */
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return responder({ error: "Solicitud no válida" }, 400)

  const { data: c } = await sb
    .from("cotizaciones")
    .select("id, user_id, aula_id, servicio, material, ancho_mm, alto_mm, fondo_mm, cantidad, detalles, archivo_url, archivo_nombre, mensaje, nombre, correo, telefono, notificada_at, created_at")
    .eq("id", id)
    .maybeSingle()
  if (!c || c.user_id !== u.user.id) return responder({ error: "Solicitud no encontrada" }, 404)
  if (c.notificada_at) return responder({ ok: true, yaEnviada: true })

  // Marca primero, para que dos llamadas seguidas no manden dos correos.
  const { data: marcada } = await sb
    .from("cotizaciones")
    .update({ notificada_at: new Date().toISOString(), notificacion_error: null })
    .eq("id", id)
    .is("notificada_at", null)
    .select("id")
  if (!marcada?.length) return responder({ ok: true, yaEnviada: true })

  const { data: aula } = await sb.from("aulas").select("nombre, correo").eq("id", c.aula_id).maybeSingle()
  const destino = aula?.correo || usuarioSmtp
  const nombreAula = aula?.nombre ?? "el aula"
  const servicio = SERVICIOS[c.servicio] ?? c.servicio
  const medidas = [c.ancho_mm, c.alto_mm, c.fondo_mm].filter(Boolean).join(" × ")
  const entidad = (c.detalles as Record<string, unknown> | null)?.entidad as string | undefined

  const tabla = `<table style="border-collapse:collapse;font-size:15px">
    ${fila("Servicio", esc(servicio))}
    ${fila("Material", c.material ? esc(c.material) : null)}
    ${fila("Medidas", medidas ? `${esc(medidas)} mm` : null)}
    ${fila("Cantidad", String(c.cantidad))}
    ${fila("Archivo", c.archivo_url ? `<a href="${esc(c.archivo_url)}">${esc(c.archivo_nombre ?? "Descargar archivo")}</a>` : null)}
    ${fila("Detalles", c.mensaje ? esc(c.mensaje).replace(/\n/g, "<br>") : null)}
    ${fila("Nombre", esc(c.nombre) + (entidad ? ` (${esc(entidad)})` : ""))}
    ${fila("Correo", `<a href="mailto:${esc(c.correo)}">${esc(c.correo)}</a>`)}
    ${fila("Celular", c.telefono ? esc(c.telefono) : null)}
  </table>`

  const pie = `<p style="color:#777;font-size:13px;margin-top:24px">Red STEAM de Caldas · Centro de Prototipado, Universidad Nacional de Colombia, sede Manizales</p>`

  const transporte = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465, // Supabase bloquea el 587; el 465 (SSL) sí sale.
    secure: true,
    auth: { user: usuarioSmtp, pass: claveSmtp },
  })
  const remitente = `"Red STEAM de Caldas" <${usuarioSmtp}>`

  try {
    await transporte.sendMail({
      from: remitente,
      to: destino,
      replyTo: `"${c.nombre.replace(/"/g, "")}" <${c.correo}>`,
      subject: `Solicitud de cotización: ${servicio} · ${c.nombre}`,
      html: `<div style="font-family:Arial,sans-serif;color:#111;max-width:620px">
        <h2 style="margin:0 0 8px">Nueva solicitud de cotización</h2>
        <p>Llegó una solicitud para <strong>${esc(nombreAula)}</strong> desde la Red STEAM.
        Responde este correo para escribirle directamente a la persona con el precio o la propuesta de convenio.</p>
        ${tabla}${pie}</div>`,
    })
    await transporte.sendMail({
      from: remitente,
      to: c.correo,
      subject: `Recibimos tu solicitud: ${servicio}`,
      html: `<div style="font-family:Arial,sans-serif;color:#111;max-width:620px">
        <h2 style="margin:0 0 8px">Tu solicitud llegó a ${esc(nombreAula)}</h2>
        <p>Hola ${esc(c.nombre)}, el aula revisará lo que necesitas y te responderá a este correo con el precio
        o la propuesta de convenio. Este es el resumen de lo que enviaste:</p>
        ${tabla}${pie}</div>`,
    })
    return responder({ ok: true })
  } catch (e) {
    // Se deja libre para poder reintentar y se guarda el motivo.
    await sb
      .from("cotizaciones")
      .update({ notificada_at: null, notificacion_error: String(e instanceof Error ? e.message : e).slice(0, 300) })
      .eq("id", id)
    return responder({ error: "No se pudo enviar el correo" }, 502)
  }
})
