import { timingSafeEqual } from 'node:crypto'
import { defaultLocale, isLocale, type Locale } from '../i18n/locales.ts'
import { limiter, visitor } from './limiter.ts'
import { openStore, type PushStore, type Subscriber } from './push-store.ts'
import { deliver, encode, fromBase64Url, type PushMessage, type Vapid } from './webpush.ts'

export interface PushOptions {
  readonly vapid: Vapid | undefined
  readonly adminToken: string | undefined
  readonly siteOrigin: string
  readonly store: () => PushStore
  readonly fetch: typeof fetch
  readonly now: () => number
  readonly maxSubscribers: number
}

export type PushOverrides = Partial<Omit<PushOptions, 'siteOrigin'>>

type Json = Record<string, unknown>
type Translations = Partial<Record<Locale, { title: string; body: string }>>

const isRecord = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value)
const noise = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g
const exactHosts = new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'])
const hostSuffixes = ['.push.services.mozilla.com', '.notify.windows.com', '.push.apple.com']

export function isPushEndpoint(value: string): boolean {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.port !== '' || url.username !== '' || url.password !== '') return false
    const host = url.hostname.toLowerCase()
    return exactHosts.has(host) || hostSuffixes.some((suffix) => host.endsWith(suffix))
  } catch {
    return false
  }
}

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.normalize('NFC').replace(noise, '').trim().slice(0, max) : ''
}

function reply(status: number, body: Json): Response {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
}

function equal(a: string, b: string): boolean {
  const left = encode(a)
  const right = encode(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

export function createPush(siteOrigin: string, overrides: PushOverrides = {}) {
  const publicKey = process.env['VAPID_PUBLIC_KEY']
  const privateKey = process.env['VAPID_PRIVATE_KEY']
  let opened: PushStore | undefined
  const options: PushOptions = {
    vapid: publicKey !== undefined && privateKey !== undefined && publicKey !== '' && privateKey !== '' ? { publicKey, privateKey, subject: process.env['VAPID_SUBJECT'] || siteOrigin } : undefined,
    adminToken: process.env['PUSH_ADMIN_TOKEN'],
    siteOrigin,
    store: () => (opened ??= openStore('.data/push.sqlite')),
    fetch: globalThis.fetch,
    now: Date.now,
    maxSubscribers: 5000,
    ...overrides
  }

  const allowSubscribe = limiter({ limit: 10, windowMs: 3_600_000 }, options.now)
  const allowAdmin = limiter({ limit: 20, windowMs: 60_000 }, options.now)

  function crossSite(request: Request): boolean {
    const origin = request.headers.get('origin')
    const site = request.headers.get('sec-fetch-site')
    return (origin !== null && origin !== options.siteOrigin) || (site !== null && site !== 'same-origin' && site !== 'none')
  }

  async function readJson(request: Request, max: number): Promise<Json | Response> {
    if (crossSite(request)) return reply(403, { ok: false })
    if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) return reply(415, { ok: false })
    if (Number(request.headers.get('content-length') ?? 0) > max) return reply(413, { ok: false })
    const raw = await request.text()
    if (raw.length > max) return reply(413, { ok: false })
    try {
      const data: unknown = JSON.parse(raw)
      return isRecord(data) ? data : reply(400, { ok: false })
    } catch {
      return reply(400, { ok: false })
    }
  }

  async function validKeys(p256dh: unknown, auth: unknown): Promise<{ p256dh: string; auth: string } | undefined> {
    if (typeof p256dh !== 'string' || typeof auth !== 'string') return undefined
    try {
      const key = fromBase64Url(p256dh)
      if (key.length !== 65 || key[0] !== 4 || fromBase64Url(auth).length !== 16) return undefined
      await crypto.subtle.importKey('raw', key, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
      return { p256dh, auth }
    } catch {
      return undefined
    }
  }

  function key(): Response {
    if (options.vapid === undefined) return reply(503, { ok: false })
    return Response.json({ key: options.vapid.publicKey }, { headers: { 'cache-control': 'public, max-age=3600' } })
  }

  async function subscribe(request: Request): Promise<Response> {
    if (options.vapid === undefined) return reply(503, { ok: false })
    const data = await readJson(request, 4096)
    if (data instanceof Response) return data
    if (!allowSubscribe(visitor(request))) return reply(429, { ok: false })
    const subscription = data['subscription']
    const keys = isRecord(subscription) ? subscription['keys'] : undefined
    const endpoint = isRecord(subscription) ? subscription['endpoint'] : undefined
    if (typeof endpoint !== 'string' || endpoint.length > 1024 || !isPushEndpoint(endpoint) || !isRecord(keys)) return reply(422, { ok: false })
    const valid = await validKeys(keys['p256dh'], keys['auth'])
    if (valid === undefined) return reply(422, { ok: false })
    const store = options.store()
    if (store.count() >= options.maxSubscribers) return reply(503, { ok: false })
    const locale = typeof data['locale'] === 'string' && isLocale(data['locale']) ? data['locale'] : defaultLocale
    store.upsert({ endpoint, p256dh: valid.p256dh, auth: valid.auth, locale })
    return reply(201, { ok: true })
  }

  async function unsubscribe(request: Request): Promise<Response> {
    if (options.vapid === undefined) return reply(503, { ok: false })
    const data = await readJson(request, 2048)
    if (data instanceof Response) return data
    if (typeof data['endpoint'] === 'string') options.store().remove(data['endpoint'])
    return reply(200, { ok: true })
  }

  function target(raw: unknown): string {
    if (typeof raw !== 'string' || raw === '') return '/'
    if (raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('\\')) return raw
    try {
      const url = new URL(raw)
      return url.origin === options.siteOrigin ? `${url.pathname}${url.search}${url.hash}` : '/'
    } catch {
      return '/'
    }
  }

  function translations(value: unknown): Translations | undefined {
    if (value === undefined) return {}
    if (!isRecord(value)) return undefined
    const result: Translations = {}
    for (const [code, entry] of Object.entries(value)) {
      if (!isLocale(code) || !isRecord(entry)) return undefined
      const title = text(entry['title'], 80)
      const body = text(entry['body'], 240)
      if (title === '' || body === '') return undefined
      result[code] = { title, body }
    }
    return result
  }

  async function send(request: Request): Promise<Response> {
    const vapid = options.vapid
    const token = options.adminToken
    if (vapid === undefined || token === undefined || token.length < 32) return reply(404, { ok: false })
    if (!allowAdmin(visitor(request))) return reply(429, { ok: false })
    if (!equal(request.headers.get('authorization') ?? '', `Bearer ${token}`)) return reply(401, { ok: false })
    const data = await readJson(request, 8192)
    if (data instanceof Response) return data
    const title = text(data['title'], 80)
    const body = text(data['body'], 240)
    const extra = translations(data['translations'])
    if (title === '' || body === '' || extra === undefined) return reply(422, { ok: false })
    const url = target(data['url'])
    const tag = text(data['tag'], 40) || 'update'
    const store = options.store()
    const subscribers = store.all()
    const result = { sent: 0, gone: 0, failed: 0 }
    let next = 0
    async function worker(): Promise<void> {
      for (; ;) {
        const subscriber: Subscriber | undefined = subscribers[next]
        next += 1
        if (subscriber === undefined) return
        const own = isLocale(subscriber.locale) ? extra?.[subscriber.locale] : undefined
        const message: PushMessage = { title: own?.title ?? title, body: own?.body ?? body, url, tag }
        const outcome = await deliver(subscriber, message, vapid as Vapid, options.fetch, options.now()).catch((error: unknown) => {
          console.warn('[push] delivery failed', error)
          return 'failed' as const
        })
        result[outcome] += 1
        if (outcome === 'gone') store.remove(subscriber.endpoint)
      }
    }
    await Promise.all(Array.from({ length: Math.min(8, subscribers.length) }, worker))
    return reply(200, { ok: true, total: subscribers.length, ...result })
  }

  return { key, subscribe, unsubscribe, send }
}