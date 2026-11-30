export type Bytes = Uint8Array<ArrayBuffer>

export interface Vapid {
  readonly publicKey: string
  readonly privateKey: string
  readonly subject: string
}

export interface PushTarget {
  readonly endpoint: string
  readonly p256dh: string
  readonly auth: string
}

export type PushMessage = { title: string; body: string; url: string; tag: string }
export type PushResult = 'sent' | 'gone' | 'failed'

const encoder = new TextEncoder()
const ecdh = { name: 'ECDH', namedCurve: 'P-256' } as const

export const encode = (value: string): Bytes => encoder.encode(value)

export function concat(...parts: readonly Uint8Array[]): Bytes {
  const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0))
  let at = 0
  for (const part of parts) {
    out.set(part, at)
    at += part.length
  }
  return out
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

export function fromBase64Url(value: string): Bytes {
  const base64 = value.replaceAll('-', '+').replaceAll('_', '/')
  return Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')), (char) => char.charCodeAt(0))
}

async function hkdf(salt: Uint8Array<ArrayBuffer>, ikm: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, length: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8))
}

export async function encrypt(payload: Uint8Array<ArrayBuffer>, target: Pick<PushTarget, 'p256dh' | 'auth'>, options: { readonly ephemeral?: CryptoKeyPair; readonly salt?: Bytes } = {}): Promise<Bytes> {
  if (payload.length > 3993) throw new Error('A push payload cannot exceed 3993 bytes')
  const uaPublic = fromBase64Url(target.p256dh)
  const authSecret = fromBase64Url(target.auth)
  const pair = options.ephemeral ?? (await crypto.subtle.generateKey(ecdh, true, ['deriveBits']))
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, ecdh, false, [])
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, pair.privateKey, 256))
  const ikm = await hkdf(authSecret, secret, concat(encode('WebPush: info\0'), uaPublic, asPublic), 32)
  const salt = options.salt ?? crypto.getRandomValues(new Uint8Array(16))
  const cek = await hkdf(salt, ikm, encode('Content-Encoding: aes128gcm\0'), 16)
  const nonce = await hkdf(salt, ikm, encode('Content-Encoding: nonce\0'), 12)
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt'])
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, concat(payload, Uint8Array.of(2))))
  const header = new Uint8Array(21)
  header.set(salt, 0)
  new DataView(header.buffer).setUint32(16, 4096)
  header[20] = asPublic.length
  return concat(header, asPublic, cipher)
}

export async function generateVapid(subject: string): Promise<Vapid> {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey)
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))
  if (jwk.d === undefined) throw new Error('The private key could not be exported')
  return { publicKey: toBase64Url(raw), privateKey: jwk.d, subject }
}

export async function vapidAuthorization(endpoint: string, vapid: Vapid, now: number): Promise<string> {
  const raw = fromBase64Url(vapid.publicKey)
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: toBase64Url(raw.slice(1, 33)), y: toBase64Url(raw.slice(33, 65)), d: vapid.privateKey }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const header = toBase64Url(encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))
  const claims = toBase64Url(encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: vapid.subject })))
  const signed = `${header}.${claims}`
  const signature = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, encode(signed)))
  return `vapid t=${signed}.${toBase64Url(signature)}, k=${vapid.publicKey}`
}

export async function deliver(target: PushTarget, message: PushMessage, vapid: Vapid, send: typeof fetch, now: number, ttl = 86_400): Promise<PushResult> {
  const body = await encrypt(encode(JSON.stringify(message)), target)
  const response = await send(target.endpoint, {
    method: 'POST',
    headers: {
      authorization: await vapidAuthorization(target.endpoint, vapid, now),
      'content-encoding': 'aes128gcm',
      'content-type': 'application/octet-stream',
      ttl: String(ttl),
      urgency: 'normal'
    },
    body,
    signal: AbortSignal.timeout(8000),
    redirect: 'error'
  })
  if (response.status === 404 || response.status === 410) return 'gone'
  return response.ok ? 'sent' : 'failed'
}