import type { Locale } from '../i18n/locales.ts'
import { messages } from '../i18n/messages.ts'
import { createChallenge } from './challenge.ts'
import { resolveLocale } from './language.ts'
import { limiter, visitor, type RateRule } from './limiter.ts'
import { moderate } from './moderation.ts'

export interface ContactOptions {
  readonly webhook: string | undefined
  readonly siteOrigin: string
  readonly fetch: typeof fetch
  readonly now: () => number
  readonly perVisitor: RateRule
  readonly daily: RateRule
  readonly overall: RateRule
  readonly strikes: RateRule
  readonly secret: string
  readonly bits: number
  readonly minAge: number
  readonly maxAge: number
}

export type ContactOverrides = Partial<Omit<ContactOptions, 'siteOrigin'>>

type Failure = 'invalid' | 'rate' | 'unavailable' | 'language' | 'personal' | 'spam' | 'blocked' | 'script' | 'challenge'
type Outcome = { status: number; failure: Failure | undefined }
type Fields = { name: string; reply: string; message: string; trap: string; token: unknown; nonce: unknown }

const maxBody = 8192
const day = 24 * 60 * 60_000
const webhookPattern = /^https:\/\/(?:(?:canary|ptb)\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/
const noise = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

function clean(value: string, max: number): string {
  return value.normalize('NFC').replace(noise, '').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max)
}

const escapeHtml = (value: string): string => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const inline = (value: string): string => (value === '' ? '—' : `\`${value.replaceAll('`', "'")}\``)

function fieldsFrom(data: Record<string, unknown>): Fields {
  const text = (key: string): string => (typeof data[key] === 'string' ? data[key] : '')
  return { name: text('name'), reply: text('reply'), message: text('message'), trap: text('website'), token: data['token'], nonce: data['nonce'] }
}

function acknowledgement(locale: Locale, outcome: Outcome): Response {
  const text = messages[locale].contact.form
  const key = outcome.failure === 'challenge' ? 'invalid' : outcome.failure
  const message = escapeHtml(key === undefined ? text.sent : text[key])
  const html = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta name="color-scheme" content="dark"><title>${message}</title><link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/site.css"></head><body><main class="wrap notice"><p class="lead">${message}</p><p><a class="btn" href="/">${escapeHtml(text.back)}</a></p></main></body></html>`
  return new Response(html, { status: outcome.status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } })
}

function createStrikes(rule: RateRule, now: () => number) {
  const log = new Map<string, number[]>()
  const recent = (key: string): number[] => {
    const time = now()
    const list = (log.get(key) ?? []).filter((hit) => time - hit < rule.windowMs)
    log.set(key, list)
    return list
  }
  return {
    blocked: (key: string): boolean => recent(key).length >= rule.limit,
    add(key: string): void {
      recent(key).push(now())
      if (log.size > 2000) for (const other of log.keys()) if (recent(other).length === 0) log.delete(other)
    }
  }
}

async function digestOf(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(digest).slice(0, 8)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function createContact(siteOrigin: string, overrides: ContactOverrides = {}) {
  const options: ContactOptions = {
    webhook: process.env['DISCORD_WEBHOOK_URL'],
    siteOrigin,
    fetch: globalThis.fetch,
    now: Date.now,
    perVisitor: { limit: 2, windowMs: 10 * 60_000 },
    daily: { limit: 5, windowMs: day },
    overall: { limit: 20, windowMs: 60 * 60_000 },
    strikes: { limit: 3, windowMs: day },
    secret: process.env['CONTACT_SECRET'] ?? `${crypto.randomUUID()}${crypto.randomUUID()}`,
    bits: 14,
    minAge: 4000,
    maxAge: 30 * 60_000,
    ...overrides
  }
  const allowVisitor = limiter(options.perVisitor, options.now)
  const allowDaily = limiter(options.daily, options.now)
  const allowOverall = limiter(options.overall, options.now)
  const allowChallenge = limiter({ limit: 20, windowMs: 10 * 60_000 }, options.now)
  const strikes = createStrikes(options.strikes, options.now)
  const challenge = createChallenge(options)
  const salt = crypto.randomUUID()
  const seen = new Map<string, number>()

  const fingerprint = async (ip: string): Promise<string> => (await digestOf(`${salt}:${ip}`)).slice(0, 8)

  async function readFields(request: Request): Promise<Fields | 'large' | undefined> {
    const raw = await request.text()
    if (raw.length > maxBody) return 'large'
    try {
      const data: unknown = JSON.parse(raw)
      return isRecord(data) ? fieldsFrom(data) : undefined
    } catch {
      return undefined
    }
  }

  async function run(request: Request, locale: Locale): Promise<Outcome> {
    const origin = request.headers.get('origin')
    const site = request.headers.get('sec-fetch-site')
    if ((origin !== null && origin !== options.siteOrigin) || (site !== null && site !== 'same-origin' && site !== 'none')) return { status: 403, failure: 'invalid' }
    if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) return { status: 400, failure: 'script' }
    if (Number(request.headers.get('content-length') ?? 0) > maxBody) return { status: 413, failure: 'invalid' }
    const ip = visitor(request)
    if (strikes.blocked(ip)) return { status: 429, failure: 'blocked' }
    const fields = await readFields(request)
    if (fields === 'large') return { status: 413, failure: 'invalid' }
    if (fields === undefined) return { status: 400, failure: 'invalid' }
    if (fields.trap !== '') return { status: 200, failure: undefined }
    if ((await challenge.verify(fields.token, fields.nonce)) !== 'ok') return { status: 400, failure: 'challenge' }
    if (!allowVisitor(ip) || !allowDaily(ip) || !allowOverall('all')) return { status: 429, failure: 'rate' }

    const message = clean(fields.message, 5000)
    if (message.length < 5 || message.length > 2000) return { status: 422, failure: 'invalid' }
    const name = clean(fields.name, 60)
    const reply = clean(fields.reply, 120)

    const verdict = moderate({ name, reply, message })
    if (!verdict.ok) {
      strikes.add(ip)
      console.info('[contact] rejected', verdict.reason, verdict.rule, await fingerprint(ip))
      return { status: 422, failure: verdict.reason }
    }

    const time = options.now()
    const remembered = await digestOf(message.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]+/gu, ''))
    for (const [other, until] of seen) if (until <= time) seen.delete(other)
    if (seen.has(remembered)) return { status: 200, failure: undefined }

    const webhook = options.webhook
    if (webhook === undefined || !webhookPattern.test(webhook)) return { status: 503, failure: 'unavailable' }
    const id = crypto.randomUUID().slice(0, 8)
    const body = {
      username: 'thenolle.com',
      allowed_mentions: { parse: [] as string[] },
      embeds: [
        {
          title: `New message #${id}`,
          description: `\`\`\`\n${message.replaceAll('```', "'''")}\n\`\`\``,
          color: 0xf2c4cf,
          fields: [
            { name: 'Name', value: inline(name), inline: true },
            { name: 'Reply via', value: inline(reply), inline: true },
            { name: 'Language', value: locale, inline: true }
          ],
          footer: { text: `visitor ${await fingerprint(ip)} · checks passed` },
          timestamp: new Date(time).toISOString()
        }
      ]
    }
    try {
      const response = await options.fetch(`${webhook}?wait=true`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(5000)
      })
      if (!response.ok) {
        console.warn('[contact] Discord answered', response.status)
        return { status: 502, failure: 'unavailable' }
      }
    } catch (error) {
      console.warn('[contact] the webhook request failed', error)
      return { status: 502, failure: 'unavailable' }
    }
    seen.set(remembered, time + day)
    return { status: 200, failure: undefined }
  }

  async function submit(request: Request): Promise<Response> {
    const locale = resolveLocale(request, '')
    const outcome = await run(request, locale)
    if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) return acknowledgement(locale, outcome)
    return Response.json({ ok: outcome.failure === undefined, error: outcome.failure }, { status: outcome.status, headers: { 'cache-control': 'no-store' } })
  }

  async function issueChallenge(request: Request): Promise<Response> {
    const site = request.headers.get('sec-fetch-site')
    const headers = { 'cache-control': 'no-store' }
    if (site !== null && site !== 'same-origin' && site !== 'none') return Response.json({ ok: false }, { status: 403, headers })
    if (!allowChallenge(visitor(request))) return Response.json({ ok: false, error: 'rate' }, { status: 429, headers })
    return Response.json(await challenge.issue(), { headers })
  }

  return { submit, challenge: issueChallenge }
}