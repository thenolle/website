import type { Locale } from '../i18n/locales.ts'
import { messages } from '../i18n/messages.ts'
import { resolveLocale } from './language.ts'

export interface RateRule {
  readonly limit: number
  readonly windowMs: number
}

export interface ContactOptions {
  readonly webhook: string | undefined
  readonly siteOrigin: string
  readonly fetch: typeof fetch
  readonly now: () => number
  readonly perVisitor: RateRule
  readonly overall: RateRule
}

export type ContactOverrides = Partial<Omit<ContactOptions, 'siteOrigin'>>

type Failure = 'invalid' | 'rate' | 'unavailable'
type Outcome = { status: number; failure: Failure | undefined }
type Fields = { name: string; reply: string; message: string; trap: string }

const maxBody = 8192
const webhookPattern = /^https:\/\/(?:(?:canary|ptb)\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/
const noise = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

function clean(value: string, max: number): string {
  return value.normalize('NFC').replace(noise, '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max)
}

function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

function fieldsFrom(get: (key: string) => unknown): Fields {
  const text = (key: string): string => {
    const value = get(key)
    return typeof value === 'string' ? value : ''
  }
  return { name: text('name'), reply: text('reply'), message: text('message'), trap: text('website') }
}

function limiter(rule: RateRule, now: () => number): (key: string) => boolean {
  const hits = new Map<string, number[]>()
  return (key) => {
    const time = now()
    const recent = (hits.get(key) ?? []).filter((hit) => time - hit < rule.windowMs)
    if (recent.length >= rule.limit) {
      hits.set(key, recent)
      return false
    }
    recent.push(time)
    hits.set(key, recent)
    if (hits.size > 2000) {
      for (const [other, times] of hits) if (times.every((hit) => time - hit >= rule.windowMs)) hits.delete(other)
    }
    return true
  }
}

function visitor(request: Request): string {
  const last = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim()
  return last === undefined || last === '' ? 'local' : last
}

function acknowledgement(locale: Locale, outcome: Outcome): Response {
  const text = messages[locale].contact.form
  const message = escapeHtml(outcome.failure === undefined ? text.sent : text[outcome.failure])
  const html = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta name="color-scheme" content="dark"><title>${message}</title><link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/site.css"></head><body><main class="wrap notice"><p class="lead">${message}</p><p><a class="btn" href="/">${escapeHtml(text.back)}</a></p></main></body></html>`
  return new Response(html, { status: outcome.status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } })
}

export function createContact(siteOrigin: string, overrides: ContactOverrides = {}): (request: Request) => Promise<Response> {
  const options: ContactOptions = {
    webhook: process.env['DISCORD_WEBHOOK_URL'],
    siteOrigin,
    fetch: globalThis.fetch,
    now: Date.now,
    perVisitor: { limit: 3, windowMs: 10 * 60_000 },
    overall: { limit: 20, windowMs: 60 * 60_000 },
    ...overrides
  }
  const allowVisitor = limiter(options.perVisitor, options.now)
  const allowOverall = limiter(options.overall, options.now)
  const salt = crypto.randomUUID()

  async function fingerprint(ip: string): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${ip}`))
    return [...new Uint8Array(digest).slice(0, 4)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  }

  async function readFields(request: Request, json: boolean): Promise<Fields | 'large' | undefined> {
    const raw = await request.text()
    if (raw.length > maxBody) return 'large'
    if (!json) {
      const params = new URLSearchParams(raw)
      return fieldsFrom((key) => params.get(key) ?? '')
    }
    try {
      const data: unknown = JSON.parse(raw)
      return isRecord(data) ? fieldsFrom((key) => data[key]) : undefined
    } catch {
      return undefined
    }
  }

  async function run(request: Request, json: boolean, locale: Locale): Promise<Outcome> {
    const origin = request.headers.get('origin')
    const site = request.headers.get('sec-fetch-site')
    if ((origin !== null && origin !== options.siteOrigin) || (site !== null && site !== 'same-origin' && site !== 'none')) return { status: 403, failure: 'invalid' }
    if (Number(request.headers.get('content-length') ?? 0) > maxBody) return { status: 413, failure: 'invalid' }
    const fields = await readFields(request, json)
    if (fields === 'large') return { status: 413, failure: 'invalid' }
    if (fields === undefined) return { status: 400, failure: 'invalid' }
    if (fields.trap !== '') return { status: 200, failure: undefined }
    const message = clean(fields.message, 5000)
    if (message.length < 5 || message.length > 2000) return { status: 422, failure: 'invalid' }
    const name = clean(fields.name, 60)
    const reply = clean(fields.reply, 120)
    const ip = visitor(request)
    if (!allowVisitor(ip) || !allowOverall('all')) return { status: 429, failure: 'rate' }
    const webhook = options.webhook
    if (webhook === undefined || !webhookPattern.test(webhook)) return { status: 503, failure: 'unavailable' }
    const id = crypto.randomUUID().slice(0, 8)
    const body = {
      username: 'thenolle.com',
      allowed_mentions: { parse: [] as string[] },
      embeds: [
        {
          title: `New message #${id}`,
          description: message,
          color: 0xf2c4cf,
          fields: [
            { name: 'Name', value: name === '' ? '—' : name, inline: true },
            { name: 'Reply via', value: reply === '' ? '—' : reply, inline: true },
            { name: 'Language', value: locale, inline: true }
          ],
          footer: { text: `visitor ${await fingerprint(ip)}` },
          timestamp: new Date(options.now()).toISOString()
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
    return { status: 200, failure: undefined }
  }

  return async (request) => {
    const json = (request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')
    const locale = resolveLocale(request, '')
    const outcome = await run(request, json, locale)
    if (!json) return acknowledgement(locale, outcome)
    return Response.json(
      { ok: outcome.failure === undefined, error: outcome.failure },
      { status: outcome.status, headers: { 'cache-control': 'no-store' } }
    )
  }
}