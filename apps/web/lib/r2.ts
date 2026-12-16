import { createHash, createHmac } from "node:crypto"

// Cloudflare R2 (API compatible con S3): URL firmada para que el navegador suba un archivo
// directo al bucket, sin pasar por el servidor. Firma AWS SigV4 por query string.
// Variables (Vercel): R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET,
// R2_PUBLIC_URL (dominio público del bucket, p. ej. https://pub-….r2.dev).

export function configR2() {
  // Acepta solo el ID o la dirección completa del endpoint (https://<id>.r2.cloudflarestorage.com).
  const cuenta = process.env.R2_ACCOUNT_ID?.trim()
    .replace(/^https?:?\/*/i, "")
    .replace(/\.r2\.cloudflarestorage\.com.*$/i, "")
    .replace(/\/+$/, "")
  const clave = process.env.R2_ACCESS_KEY_ID
  const secreto = process.env.R2_SECRET_ACCESS_KEY
  const bucket = process.env.R2_BUCKET
  const publica = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "")
  if (!cuenta || !clave || !secreto || !bucket || !publica) return null
  return { cuenta, clave, secreto, bucket, publica }
}

const rfc3986 = (s: string) =>
  encodeURIComponent(s).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  )
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex")
const hmac = (k: Buffer | string, s: string) =>
  createHmac("sha256", k).update(s).digest()

/** URL firmada para subir `clave` con PUT durante `segundos`. */
export function urlSubida(
  cfg: NonNullable<ReturnType<typeof configR2>>,
  claveObjeto: string,
  segundos = 600
) {
  const host = `${cfg.cuenta}.r2.cloudflarestorage.com`
  const ruta = `/${cfg.bucket}/${claveObjeto.split("/").map(rfc3986).join("/")}`
  const ahora = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "")
  const fecha = ahora.slice(0, 8)
  const alcance = `${fecha}/auto/s3/aws4_request`

  const query = Object.entries({
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${cfg.clave}/${alcance}`,
    "X-Amz-Date": ahora,
    "X-Amz-Expires": String(segundos),
    "X-Amz-SignedHeaders": "host",
  })
    .map(([k, v]) => `${rfc3986(k)}=${rfc3986(v)}`)
    .sort()
    .join("&")

  const canonica = [
    "PUT",
    ruta,
    query,
    `host:${host}\n`,
    "host",
    "UNSIGNED-PAYLOAD",
  ].join("\n")
  const aFirmar = ["AWS4-HMAC-SHA256", ahora, alcance, sha256(canonica)].join(
    "\n"
  )
  let llave = hmac(`AWS4${cfg.secreto}`, fecha)
  for (const parte of ["auto", "s3", "aws4_request"]) llave = hmac(llave, parte)
  const firma = createHmac("sha256", llave).update(aFirmar).digest("hex")

  return `https://${host}${ruta}?${query}&X-Amz-Signature=${firma}`
}

/** URL pública del objeto. */
export const urlPublica = (
  cfg: NonNullable<ReturnType<typeof configR2>>,
  claveObjeto: string
) => `${cfg.publica}/${claveObjeto.split("/").map(rfc3986).join("/")}`
