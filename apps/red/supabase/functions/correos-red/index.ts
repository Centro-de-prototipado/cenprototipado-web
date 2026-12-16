// Correos automáticos de la Red STEAM (función de Supabase, Deno). Reemplaza a correo-cotizacion.
//
// La página la llama justo después de guardar una solicitud, con { tipo, id }:
//   - tipo "cotizacion": envía la solicitud al correo del aula (o al Centro si el aula no
//     tiene correo), con «Responder a» = la persona. Si la persona tiene sesión y escribió
//     el correo de su cuenta, le llega también una confirmación.
//   - tipo "reunion": envía la solicitud de reunión para montar un aula al correo del Centro.
//   - tipo "rol": avisa a la administración de la red (cuentas con rol admin) que alguien pidió
//     un rol de gestor o de coordinación, para que lo verifique en el panel de Coordinación.
// Sale desde el correo del Centro por SMTP de Gmail.
//
// Se publica con «Verify JWT» DESACTIVADO, porque se puede cotizar y pedir reunión sin cuenta.
// Por eso los frenos están aquí: los destinos salen de la base de datos (nunca del navegador),
// solo se envían solicitudes recién creadas (15 minutos), cada una una sola vez, y hay
// un límite por correo y por hora.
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
const ENTIDADES: Record<string, string> = {
  alcaldia: "Alcaldía", colegio: "Colegio", universidad: "Universidad", empresa: "Empresa", fundacion: "Fundación", otra: "Otra",
}

const VENTANA_MIN = 15 // solo solicitudes creadas hace menos de esto
const MAX_POR_CORREO_HORA = 5
const MAX_POR_HORA = 60

const responder = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...CORS, "Content-Type": "application/json" } })

const esc = (t: unknown) =>
  String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)

const fila = (k: string, v: string | null | undefined) =>
  v ? `<tr><td style="padding:6px 12px 6px 0;color:#555;vertical-align:top">${esc(k)}</td><td style="padding:6px 0">${v}</td></tr>` : ""

const texto = (t: unknown) => (t ? esc(t).replace(/\n/g, "<br>") : null)

const plantilla = (titulo: string, intro: string, tabla: string) => `<div style="font-family:Arial,sans-serif;color:#111;max-width:620px">
  <h2 style="margin:0 0 8px">${titulo}</h2><p>${intro}</p>
  <table style="border-collapse:collapse;font-size:15px">${tabla}</table>
  <p style="color:#777;font-size:13px;margin-top:24px">Red STEAM de Caldas · Centro de Prototipado, Universidad Nacional de Colombia, sede Manizales</p></div>`

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS })
  if (req.method !== "POST") return responder({ error: "Método no permitido" }, 405)

  const usuarioSmtp = Deno.env.get("SMTP_USER")
  const claveSmtp = Deno.env.get("SMTP_PASS")
  if (!usuarioSmtp || !claveSmtp) return responder({ error: "Falta configurar el correo del Centro" }, 500)

  let tipo = ""
  let id = ""
  try {
    const b = await req.json()
    tipo = String(b?.tipo ?? "")
    id = String(b?.id ?? "")
  } catch {
    /* cuerpo vacío */
  }
  const tabla =
    tipo === "cotizacion" ? "cotizaciones" : tipo === "reunion" ? "solicitudes_aula" : tipo === "rol" ? "solicitudes_rol" : null
  const idValido = tipo === "rol" ? /^\d{1,18}$/.test(id) : /^[0-9a-f-]{36}$/i.test(id)
  if (!tabla || !idValido) return responder({ error: "Solicitud no válida" }, 400)

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    db: { schema: "red" },
    auth: { persistSession: false },
  })

  const { data: s, error: errLeer } = await sb.from(tabla).select("*").eq("id", id).maybeSingle()
  if (errLeer) return responder({ error: "No se pudo leer la solicitud" }, 500)
  if (!s) return responder({ error: "Solicitud no encontrada" }, 404)
  if (s.notificada_at) return responder({ ok: true, yaEnviada: true })
  if (Date.now() - new Date(s.created_at).getTime() > VENTANA_MIN * 60_000) return responder({ error: "Solicitud vencida" }, 410)

  // Límites por hora (contra el uso como máquina de correos basura).
  const haceUnaHora = new Date(Date.now() - 3_600_000).toISOString()
  const [{ count: porCorreo }, { count: total }] = await Promise.all([
    tipo === "rol"
      ? sb.from(tabla).select("id", { count: "exact", head: true }).eq("user_id", s.user_id).gte("notificada_at", haceUnaHora)
      : sb.from(tabla).select("id", { count: "exact", head: true }).eq("correo", s.correo).gte("notificada_at", haceUnaHora),
    sb.from(tabla).select("id", { count: "exact", head: true }).gte("notificada_at", haceUnaHora),
  ])
  if ((porCorreo ?? 0) >= MAX_POR_CORREO_HORA || (total ?? 0) >= MAX_POR_HORA) {
    await sb.from(tabla).update({ notificacion_error: "Límite de correos por hora" }).eq("id", id)
    return responder({ error: "Límite de correos por hora" }, 429)
  }

  // Marca primero, para que dos llamadas seguidas no manden dos correos.
  const { data: marcada } = await sb
    .from(tabla)
    .update({ notificada_at: new Date().toISOString(), notificacion_error: null })
    .eq("id", id)
    .is("notificada_at", null)
    .select("id")
  if (!marcada?.length) return responder({ ok: true, yaEnviada: true })

  const transporte = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465, // Supabase bloquea el 587; el 465 (SSL) sí sale.
    secure: true,
    auth: { user: usuarioSmtp, pass: claveSmtp },
  })
  const remitente = `"Red STEAM de Caldas" <${usuarioSmtp}>`
  const correoValido = /^[^@\s<>"',;]+@[^@\s<>"',;]+\.[^@\s<>"',;]+$/.test(String(s.correo))
  const responderA = correoValido ? `"${String(s.nombre).replace(/["<>\r\n]/g, "")}" <${s.correo}>` : undefined

  try {
    if (tipo === "cotizacion") {
      const { data: aula } = await sb.from("aulas").select("nombre, correo").eq("id", s.aula_id).maybeSingle()
      const nombreAula = aula?.nombre ?? "el aula"
      const servicio = SERVICIOS[s.servicio] ?? s.servicio
      const medidas = [s.ancho_mm, s.alto_mm, s.fondo_mm].filter(Boolean).join(" × ")
      const entidad = (s.detalles as Record<string, unknown> | null)?.entidad as string | undefined
      const datos = [
        fila("Servicio", esc(servicio)),
        fila("Material", s.material ? esc(s.material) : null),
        fila("Medidas", medidas ? `${esc(medidas)} mm` : null),
        fila("Cantidad", String(s.cantidad)),
        fila("Archivo", s.archivo_url ? `<a href="${esc(s.archivo_url)}">${esc(s.archivo_nombre ?? "Descargar archivo")}</a>` : null),
        fila("Detalles", texto(s.mensaje)),
        fila("Nombre", esc(s.nombre) + (entidad ? ` (${esc(entidad)})` : "")),
        fila("Correo", `<a href="mailto:${esc(s.correo)}">${esc(s.correo)}</a>`),
        fila("Celular", s.telefono ? esc(s.telefono) : null),
      ].join("")

      await transporte.sendMail({
        from: remitente,
        to: aula?.correo || usuarioSmtp,
        replyTo: responderA,
        subject: `Solicitud de cotización: ${servicio} · ${s.nombre}`,
        html: plantilla(
          "Nueva solicitud de cotización",
          `Llegó una solicitud para <strong>${esc(nombreAula)}</strong> desde la Red STEAM. Responde este correo para escribirle directamente a la persona con el precio o la propuesta de convenio.`,
          datos
        ),
      })

      // Confirmación solo a cuentas, y solo si escribió el correo de su cuenta (así no se
      // puede usar para mandar correos a terceros).
      if (s.user_id && correoValido) {
        const { data: u } = await sb.auth.admin.getUserById(s.user_id)
        if (u?.user?.email && u.user.email.toLowerCase() === String(s.correo).toLowerCase()) {
          await transporte.sendMail({
            from: remitente,
            to: s.correo,
            subject: `Recibimos tu solicitud: ${servicio}`,
            html: plantilla(
              `Tu solicitud llegó a ${esc(nombreAula)}`,
              `Hola ${esc(s.nombre)}, el aula revisará lo que necesitas y te responderá a este correo con el precio o la propuesta de convenio. Este es el resumen de lo que enviaste:`,
              datos
            ),
          })
        }
      }
    } else if (tipo === "rol") {
      const [{ data: u }, { data: perfil }, { data: aula }, { data: admins }] = await Promise.all([
        sb.auth.admin.getUserById(s.user_id),
        sb.schema("public").from("perfiles").select("nombre").eq("id", s.user_id).maybeSingle(),
        s.aula_id ? sb.from("aulas").select("nombre").eq("id", s.aula_id).maybeSingle() : Promise.resolve({ data: null }),
        sb.from("miembros").select("user_id").eq("rol", "admin"),
      ])
      const correos = (
        await Promise.all((admins ?? []).map(async (a) => (await sb.auth.admin.getUserById(a.user_id)).data?.user?.email))
      ).filter((c): c is string => !!c)
      const correoPersona = u?.user?.email ?? ""
      const nombre = perfil?.nombre || correoPersona
      const rolTexto = s.rol === "gestor" ? `Gestor de aula · ${aula?.nombre ?? ""}` : "Coordinación de la red"
      await transporte.sendMail({
        from: remitente,
        to: correos.length ? correos : usuarioSmtp,
        replyTo: correoPersona ? `"${String(nombre).replace(/["<>\r\n]/g, "")}" <${correoPersona}>` : undefined,
        subject: `Solicitud de rol: ${rolTexto} · ${nombre}`,
        html: plantilla(
          "Nueva solicitud de rol",
          "Una persona registrada en la Red STEAM pide un rol. Verifica quién es y apruébala o recházala en el panel de Coordinación: <a href=\"https://red-steam-caldas.pages.dev/coordinacion\">red-steam-caldas.pages.dev/coordinacion</a>.",
          [
            fila("Nombre", esc(nombre)),
            fila("Correo", correoPersona ? `<a href="mailto:${esc(correoPersona)}">${esc(correoPersona)}</a>` : null),
            fila("Rol", esc(rolTexto)),
            fila("Cargo", s.cargo ? esc(s.cargo) : null),
            fila("Mensaje", texto(s.mensaje)),
          ].join("")
        ),
      })
    } else {
      await transporte.sendMail({
        from: remitente,
        to: usuarioSmtp,
        replyTo: responderA,
        subject: `Solicitud de reunión para un aula STEAM · ${s.entidad} (${s.municipio})`,
        html: plantilla(
          "Nueva solicitud de reunión",
          "Alguien quiere montar un aula STEAM y pide una reunión con el Centro. Responde este correo para escribirle directamente. También está en el panel de Coordinación.",
          [
            fila("Nombre", esc(s.nombre) + (s.cargo ? ` · ${esc(s.cargo)}` : "")),
            fila("Entidad", `${esc(s.entidad)} (${esc(ENTIDADES[s.tipo_entidad] ?? s.tipo_entidad)})`),
            fila("Municipio", `${esc(s.municipio)}, ${esc(s.departamento)}`),
            fila("Correo", `<a href="mailto:${esc(s.correo)}">${esc(s.correo)}</a>`),
            fila("Celular", s.telefono ? esc(s.telefono) : null),
            fila("Objetivo", texto(s.objetivo)),
            fila("Disponibilidad", texto(s.disponibilidad)),
          ].join("")
        ),
      })
    }
    return responder({ ok: true })
  } catch (e) {
    // Se deja libre para poder reintentar y se guarda el motivo.
    await sb
      .from(tabla)
      .update({ notificada_at: null, notificacion_error: String(e instanceof Error ? e.message : e).slice(0, 300) })
      .eq("id", id)
    return responder({ error: "No se pudo enviar el correo" }, 502)
  }
})
