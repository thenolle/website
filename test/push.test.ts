import { describe, expect, test } from 'bun:test'
import { createApplication } from '../src/app.ts'
import { isPushEndpoint, type PushOverrides } from '../src/server/push.ts'
import { openStore } from '../src/server/push-store.ts'
import { concat, encode, encrypt, fromBase64Url, generateVapid, toBase64Url, vapidAuthorization } from '../src/server/webpush.ts'

const ecdh = { name: 'ECDH', namedCurve: 'P-256' } as const
const token = 'a'.repeat(40)

const rfc = {
  plaintext: 'When I grow up, I want to be a watermelon',
  auth: 'BTBZMqHH6r4Tts7J_aSIgg',
  uaPublic: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
  asPublic: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
  asPrivate: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
  salt: 'DGv6ra1nlYgDCS1FRnbzlw',
  body:
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27ml' +
    'mlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPT' +
    'pK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN'
}

async function hkdf(salt: Uint8Array<ArrayBuffer>, ikm: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, length: number): Promise<Uint8Array<ArrayBuffer>> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8))
}

type Receiver = Awaited<ReturnType<typeof receiver>>

async function receiver(endpoint: string) {
  const pair = await crypto.subtle.generateKey(ecdh, true, ['deriveBits'])
  const publicRaw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))
  const auth = crypto.getRandomValues(new Uint8Array(16))
  return { endpoint, pair, publicRaw, auth, json: { endpoint, keys: { p256dh: toBase64Url(publicRaw), auth: toBase64Url(auth) } } }
}

/** An independent implementation of the receiving side of RFC 8291. */
async function open(body: Uint8Array<ArrayBuffer>, who: Receiver): Promise<Record<string, string>> {
  const salt = body.slice(0, 16)
  const asPublic = body.slice(21, 21 + (body[20] ?? 0))
  const asKey = await crypto.subtle.importKey('raw', asPublic, ecdh, false, [])
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey }, who.pair.privateKey, 256))
  const ikm = await hkdf(who.auth, secret, concat(encode('WebPush: info\0'), who.publicRaw, asPublic), 32)
  const cek = await hkdf(salt, ikm, encode('Content-Encoding: aes128gcm\0'), 16)
  const nonce = await hkdf(salt, ikm, encode('Content-Encoding: nonce\0'), 12)
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt'])
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, aes, body.slice(21 + asPublic.length)))
  expect(plain.at(-1)).toBe(2)
  return JSON.parse(new TextDecoder().decode(plain.slice(0, -1))) as Record<string, string>
}

async function setup(extra: PushOverrides = {}, statusFor: (url: string) => number = () => 201) {
  const vapid = await generateVapid('https://thenolle.com')
  const store = openStore(':memory:')
  const requests: { url: string; headers: Headers; body: Uint8Array<ArrayBuffer> }[] = []
  const fake = (async (input: string | URL | Request, init?: RequestInit) => {
    requests.push({ url: String(input), headers: new Headers(init?.headers), body: init?.body as Uint8Array<ArrayBuffer> })
    return new Response(null, { status: statusFor(String(input)) })
  }) as unknown as typeof fetch
  const app = createApplication({
    development: false,
    entry: '/assets/client.js',
    clientDir: 'dist/client',
    publicDir: 'public',
    siteUrl: 'https://thenolle.com',
    push: { vapid, adminToken: token, store: () => store, fetch: fake, ...extra }
  })
  return { app, store, requests, vapid }
}

type App = Awaited<ReturnType<typeof setup>>['app']

function post(app: App, path: string, body: unknown, headers: Record<string, string> = {}): Promise<Response> {
  return app.fetch(
    new Request(`https://thenolle.com${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.9', ...headers },
      body: JSON.stringify(body)
    })
  )
}

const admin = { authorization: `Bearer ${token}` }

describe('encryption (RFC 8291)', () => {
  test('reproduces the RFC example byte for byte', async () => {
    const raw = fromBase64Url(rfc.asPublic)
    const privateKey = await crypto.subtle.importKey(
      'jwk',
      { kty: 'EC', crv: 'P-256', x: toBase64Url(raw.slice(1, 33)), y: toBase64Url(raw.slice(33, 65)), d: rfc.asPrivate, ext: true },
      ecdh,
      true,
      ['deriveBits']
    )
    const publicKey = await crypto.subtle.importKey('raw', raw, ecdh, true, [])
    const body = await encrypt(encode(rfc.plaintext), { p256dh: rfc.uaPublic, auth: rfc.auth }, { ephemeral: { privateKey, publicKey }, salt: fromBase64Url(rfc.salt) })
    expect(toBase64Url(body)).toBe(rfc.body)
  })

  test('random output is different every time and has the expected size', async () => {
    const who = await receiver('https://fcm.googleapis.com/fcm/send/x')
    const a = await encrypt(encode('hello'), who.json.keys)
    const b = await encrypt(encode('hello'), who.json.keys)
    expect(toBase64Url(a)).not.toBe(toBase64Url(b))
    expect(a.length).toBe(86 + 5 + 1 + 16)
  })

  test('refuses payloads above the limit', async () => {
    const who = await receiver('https://fcm.googleapis.com/fcm/send/x')
    await expect(encrypt(new Uint8Array(3994), who.json.keys)).rejects.toThrow()
  })
})

describe('VAPID', () => {
  test('the header carries a valid ES256 signature for the push service origin', async () => {
    const vapid = await generateVapid('https://thenolle.com')
    const now = Date.UTC(2026, 10, 30, 12)
    const header = await vapidAuthorization('https://fcm.googleapis.com/fcm/send/abc', vapid, now)
    const match = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(header)
    if (match === null) throw new Error(`unexpected header ${header}`)
    const [, head, claims, signature, key] = match as unknown as [string, string, string, string, string]
    expect(key).toBe(vapid.publicKey)
    const decoded = JSON.parse(new TextDecoder().decode(fromBase64Url(claims))) as { aud: string; sub: string; exp: number }
    expect(decoded).toEqual({ aud: 'https://fcm.googleapis.com', sub: 'https://thenolle.com', exp: now / 1000 + 43200 })
    const verifier = await crypto.subtle.importKey('raw', fromBase64Url(key), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, verifier, fromBase64Url(signature), encode(`${head}.${claims}`))).toBe(true)
  })
})

describe('push endpoints', () => {
  test('only real push services are accepted', () => {
    for (const ok of [
      'https://fcm.googleapis.com/fcm/send/abc',
      'https://updates.push.services.mozilla.com/wpush/v2/abc',
      'https://web.push.apple.com/abc',
      'https://wns2-par02p.notify.windows.com/w/?token=abc'
    ]) {
      expect(isPushEndpoint(ok)).toBe(true)
    }
    for (const bad of [
      'http://fcm.googleapis.com/fcm/send/abc',
      'https://fcm.googleapis.com.evil.example/x',
      'https://evil.example/fcm.googleapis.com',
      'https://127.0.0.1/x',
      'https://localhost/x',
      'https://fcm.googleapis.com:8443/x',
      'https://user:pass@fcm.googleapis.com/x',
      'not a url'
    ]) {
      expect(isPushEndpoint(bad)).toBe(false)
    }
  })
})

describe('push routes', () => {
  test('the public key is served only when push is configured', async () => {
    const configured = await setup()
    const response = await configured.app.fetch(new Request('https://thenolle.com/api/push/key'))
    expect(await response.json()).toEqual({ key: configured.vapid.publicKey })
    const missing = await setup({ vapid: undefined })
    expect((await missing.app.fetch(new Request('https://thenolle.com/api/push/key'))).status).toBe(503)
  })

  test('stores a valid subscription with its language and replaces it on repeat', async () => {
    const { app, store } = await setup()
    const who = await receiver('https://fcm.googleapis.com/fcm/send/abc')
    expect((await post(app, '/api/push/subscribe', { subscription: who.json, locale: 'fr' })).status).toBe(201)
    expect((await post(app, '/api/push/subscribe', { subscription: who.json, locale: 'en' })).status).toBe(201)
    expect(store.count()).toBe(1)
    expect(store.all()[0]?.locale).toBe('en')
  })

  test('rejects forged endpoints, bad keys, wrong types and other origins', async () => {
    const { app, store } = await setup()
    const who = await receiver('https://fcm.googleapis.com/fcm/send/abc')
    const evil = { ...who.json, endpoint: 'https://127.0.0.1/hook' }
    const badKey = { ...who.json, keys: { p256dh: toBase64Url(new Uint8Array(65)), auth: who.json.keys.auth } }
    const shortAuth = { ...who.json, keys: { p256dh: who.json.keys.p256dh, auth: 'AAAA' } }
    for (const subscription of [evil, badKey, shortAuth]) expect((await post(app, '/api/push/subscribe', { subscription })).status).toBe(422)
    expect((await post(app, '/api/push/subscribe', { subscription: who.json }, { 'content-type': 'text/plain' })).status).toBe(415)
    expect((await post(app, '/api/push/subscribe', { subscription: who.json }, { origin: 'https://evil.example' })).status).toBe(403)
    expect(store.count()).toBe(0)
  })

  test('limits subscriptions per visitor', async () => {
    const { app } = await setup()
    const who = await receiver('https://fcm.googleapis.com/fcm/send/abc')
    const statuses: number[] = []
    for (let index = 0; index < 11; index += 1) statuses.push((await post(app, '/api/push/subscribe', { subscription: who.json })).status)
    expect(statuses.slice(0, 10).every((status) => status === 201)).toBe(true)
    expect(statuses[10]).toBe(429)
  })

  test('unsubscribing removes the subscriber', async () => {
    const { app, store } = await setup()
    const who = await receiver('https://fcm.googleapis.com/fcm/send/abc')
    await post(app, '/api/push/subscribe', { subscription: who.json })
    expect((await post(app, '/api/push/unsubscribe', { endpoint: who.endpoint })).status).toBe(200)
    expect(store.count()).toBe(0)
  })

  test('broadcasting needs the admin token, and the endpoint hides itself when unconfigured', async () => {
    const { app } = await setup()
    expect((await post(app, '/api/push/send', { title: 'Hi', body: 'There' })).status).toBe(401)
    expect((await post(app, '/api/push/send', { title: 'Hi', body: 'There' }, { authorization: 'Bearer nope' })).status).toBe(401)
    const hidden = await setup({ adminToken: undefined })
    expect((await post(hidden.app, '/api/push/send', { title: 'Hi', body: 'There' }, admin)).status).toBe(404)
    const short = await setup({ adminToken: 'short' })
    expect((await post(short.app, '/api/push/send', { title: 'Hi', body: 'There' }, { authorization: 'Bearer short' })).status).toBe(404)
  })

  test('delivers an encrypted notification in each subscriber language', async () => {
    const { app, requests, vapid } = await setup()
    const english = await receiver('https://fcm.googleapis.com/fcm/send/english')
    const french = await receiver('https://updates.push.services.mozilla.com/wpush/v2/french')
    await post(app, '/api/push/subscribe', { subscription: english.json, locale: 'en' })
    await post(app, '/api/push/subscribe', { subscription: french.json, locale: 'fr' })

    const response = await post(
      app,
      '/api/push/send',
      { title: 'New project', body: 'Scantling is public', url: 'https://thenolle.com/#projects', translations: { fr: { title: 'Nouveau projet', body: 'Scantling est public' } } },
      admin
    )
    expect(await response.json()).toEqual({ ok: true, total: 2, sent: 2, gone: 0, failed: 0 })
    expect(requests).toHaveLength(2)

    const byUrl = new Map(requests.map((request) => [request.url, request]))
    const first = byUrl.get(english.endpoint)
    const second = byUrl.get(french.endpoint)
    if (first === undefined || second === undefined) throw new Error('a delivery is missing')
    expect(first.headers.get('content-encoding')).toBe('aes128gcm')
    expect(first.headers.get('ttl')).toBe('86400')
    expect(first.headers.get('authorization')).toStartWith('vapid t=')
    expect(first.headers.get('authorization')).toContain(`k=${vapid.publicKey}`)
    expect(await open(first.body, english)).toEqual({ title: 'New project', body: 'Scantling is public', url: '/#projects', tag: 'update' })
    expect(await open(second.body, french)).toEqual({ title: 'Nouveau projet', body: 'Scantling est public', url: '/#projects', tag: 'update' })
  })

  test('foreign links fall back to the home page, and expired subscriptions are removed', async () => {
    const gone = 'https://fcm.googleapis.com/fcm/send/gone'
    const { app, store, requests } = await setup({}, (url) => (url === gone ? 410 : 201))
    const alive = await receiver('https://fcm.googleapis.com/fcm/send/alive')
    const dead = await receiver(gone)
    await post(app, '/api/push/subscribe', { subscription: alive.json })
    await post(app, '/api/push/subscribe', { subscription: dead.json })
    const response = await post(app, '/api/push/send', { title: 'Hi', body: 'There', url: 'https://evil.example/phish' }, admin)
    expect(await response.json()).toEqual({ ok: true, total: 2, sent: 1, gone: 1, failed: 0 })
    expect(store.count()).toBe(1)
    const request = requests.find((entry) => entry.url === alive.endpoint)
    if (request === undefined) throw new Error('missing delivery')
    expect((await open(request.body, alive))['url']).toBe('/')
  })
})