import { describe, expect, test } from 'bun:test'
import { createApplication } from '../src/app.ts'
import { messages } from '../src/i18n/messages.ts'
import type { ContactOverrides } from '../src/server/contact.ts'
import { rot13 } from '../src/server/words.ts'
import { leadingZeroBits } from '../src/shared/pow.ts'

const hook = 'https://discord.com/api/webhooks/123456789/abcDEF_ghi-123'

type Sent = { url: string; body: { allowed_mentions: { parse: string[] }; embeds: { title: string; description: string; footer: { text: string }; fields: { name: string; value: string }[] }[] } }

function setup(extra: ContactOverrides = {}, status = 200) {
  const sent: Sent[] = []
  const fake = (async (input: string | URL | Request, init?: RequestInit) => {
    sent.push({ url: String(input), body: JSON.parse(String(init?.body)) as Sent['body'] })
    return new Response('{}', { status })
  }) as unknown as typeof fetch
  const app = createApplication({
    development: false,
    entry: '/assets/client.js',
    clientDir: 'dist/client',
    publicDir: 'public',
    siteUrl: 'https://thenolle.com',
    contact: { webhook: hook, fetch: fake, secret: 'test-secret-'.repeat(4), bits: 6, minAge: 0, perVisitor: { limit: 20, windowMs: 60_000 }, daily: { limit: 50, windowMs: 86_400_000 }, ...extra }
  })
  return { app, sent }
}

type App = ReturnType<typeof setup>['app']

async function proof(app: App, forwarded = '203.0.113.9'): Promise<{ token: string; nonce: string }> {
  const response = await app.fetch(new Request('https://thenolle.com/api/contact/challenge', { headers: { 'x-forwarded-for': forwarded } }))
  const challenge = (await response.json()) as { token?: string; bits?: number }
  if (challenge.token === undefined || challenge.bits === undefined) throw new Error(`no challenge (${response.status})`)
  const encoder = new TextEncoder()
  for (let nonce = 0; ; nonce += 1) {
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(`${challenge.token}:${nonce}`)))
    if (leadingZeroBits(digest) >= challenge.bits) return { token: challenge.token, nonce: String(nonce) }
  }
}

async function post(app: App, body: Record<string, unknown>, headers: Record<string, string> = {}, solved: Record<string, string> | undefined = undefined): Promise<Response> {
  const attached = solved ?? (await proof(app, headers['x-forwarded-for'] ?? '203.0.113.9'))
  return app.fetch(
    new Request('https://thenolle.com/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.9', ...headers },
      body: JSON.stringify({ ...attached, ...body })
    })
  )
}

const valid = { name: 'Ada', reply: 'ada#0001', message: 'Hello there, I would like to talk about a project.', website: '' }
let counter = 0
const fresh = (): typeof valid => ({ ...valid, message: `${valid.message} Message number ${(counter += 1)}.` })

describe('contact', () => {
  test('forwards a valid message in a code block without pings or the address', async () => {
    const { app, sent } = setup()
    const response = await post(app, { ...valid, message: 'Hi @everyone, are you free this week?' })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
    expect(sent).toHaveLength(1)
    expect(sent[0]?.url).toBe(`${hook}?wait=true`)
    expect(sent[0]?.body.allowed_mentions.parse).toEqual([])
    expect(sent[0]?.body.embeds?.[0]?.description).toBe('```\nHi @everyone, are you free this week?\n```')
    expect(sent[0]?.body.embeds?.[0]?.title).toMatch(/^New message #[0-9a-f]{8}$/)
    expect(JSON.stringify(sent[0]?.body)).not.toContain('203.0.113.9')
  })

  test('a filled honeypot looks successful but sends nothing', async () => {
    const { app, sent } = setup()
    const response = await post(app, { ...valid, website: 'https://spam.example' }, {}, {})
    expect(response.status).toBe(200)
    expect(sent).toHaveLength(0)
  })

  test('rejects messages that are too short or too long, and oversized bodies', async () => {
    const { app, sent } = setup()
    for (const message of ['hey', 'x'.repeat(2001)]) {
      const response = await post(app, { ...valid, message })
      expect(response.status).toBe(422)
      expect(await response.json()).toEqual({ ok: false, error: 'invalid' })
    }
    expect((await post(app, { ...valid, message: 'x'.repeat(9000) })).status).toBe(413)
    expect(sent).toHaveLength(0)
  })

  test('strips control and direction-override characters', async () => {
    const { app, sent } = setup()
    await post(app, { ...valid, message: 'hello\u0000 world\u202E, nice to meet you' })
    expect(sent[0]?.body.embeds?.[0]?.description).toBe('```\nhello world, nice to meet you\n```')
  })

  test('limits each visitor, the day and the whole site', async () => {
    let now = 0
    const visitor = setup({ perVisitor: { limit: 2, windowMs: 60_000 }, now: () => now })
    expect((await post(visitor.app, fresh())).status).toBe(200)
    expect((await post(visitor.app, fresh())).status).toBe(200)
    const blocked = await post(visitor.app, fresh())
    expect(blocked.status).toBe(429)
    expect(await blocked.json()).toEqual({ ok: false, error: 'rate' })
    expect((await post(visitor.app, fresh(), { 'x-forwarded-for': '198.51.100.7' })).status).toBe(200)
    now = 61_000
    expect((await post(visitor.app, fresh())).status).toBe(200)

    const daily = setup({ daily: { limit: 1, windowMs: 86_400_000 } })
    expect((await post(daily.app, fresh())).status).toBe(200)
    expect((await post(daily.app, fresh())).status).toBe(429)

    const site = setup({ overall: { limit: 1, windowMs: 60_000 } })
    expect((await post(site.app, fresh())).status).toBe(200)
    expect((await post(site.app, fresh(), { 'x-forwarded-for': '198.51.100.7' })).status).toBe(429)
  })

  test('reports an unavailable service when the webhook is missing, forged or failing', async () => {
    expect((await post(setup({ webhook: undefined }).app, fresh())).status).toBe(503)
    const forged = setup({ webhook: 'https://evil.example/api/webhooks/1/token' })
    expect((await post(forged.app, fresh())).status).toBe(503)
    expect(forged.sent).toHaveLength(0)
    const response = await post(setup({}, 500).app, fresh())
    expect(response.status).toBe(502)
    expect(await response.json()).toEqual({ ok: false, error: 'unavailable' })
  })

  test('refuses other origins', async () => {
    const { app, sent } = setup()
    expect((await post(app, fresh(), { origin: 'https://evil.example' })).status).toBe(403)
    expect((await post(app, fresh(), { 'sec-fetch-site': 'cross-site' })).status).toBe(403)
    expect((await post(app, fresh(), { origin: 'https://thenolle.com' })).status).toBe(200)
    expect(sent).toHaveLength(1)
  })

  test('is not available through GET', async () => {
    expect((await setup().app.fetch(new Request('https://thenolle.com/api/contact'))).status).toBe(405)
  })
})

describe('contact: proof of work', () => {
  test('refuses a missing, forged or wrong proof', async () => {
    const { app, sent } = setup()
    for (const solved of [{}, { token: 'a.b.c.d', nonce: '1' }]) {
      const response = await post(app, fresh(), {}, solved)
      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({ ok: false, error: 'challenge' })
    }
    const real = await proof(app)
    expect((await post(app, fresh(), {}, { token: real.token, nonce: String(Number(real.nonce) + 1) })).status).toBe(400)
    expect(sent).toHaveLength(0)
  })

  test('a solution works once', async () => {
    const { app, sent } = setup()
    const solved = await proof(app)
    expect((await post(app, fresh(), {}, solved)).status).toBe(200)
    expect((await post(app, fresh(), {}, solved)).status).toBe(400)
    expect(sent).toHaveLength(1)
  })

  test('cannot be redeemed too early or too late', async () => {
    let now = 1_000_000
    const { app } = setup({ minAge: 4000, maxAge: 60_000, now: () => now })
    const early = await proof(app)
    expect((await post(app, fresh(), {}, early)).status).toBe(400)
    now += 5000
    expect((await post(app, fresh(), {}, early)).status).toBe(200)
    const late = await proof(app)
    now += 61_000
    expect((await post(app, fresh(), {}, late)).status).toBe(400)
  })

  test('challenges are served only to this site and are rate limited', async () => {
    const { app } = setup()
    const challenge = (headers: Record<string, string>): Promise<Response> =>
      app.fetch(new Request('https://thenolle.com/api/contact/challenge', { headers: { 'x-forwarded-for': '203.0.113.50', ...headers } }))
    expect((await challenge({ 'sec-fetch-site': 'cross-site' })).status).toBe(403)
    let last = 200
    for (let index = 0; index < 25; index += 1) last = (await challenge({})).status
    expect(last).toBe(429)
  })
})

describe('contact: moderation', () => {
  test('rejects bad language, personal data and spam with a reason, and sends nothing', async () => {
    const { app, sent } = setup({ strikes: { limit: 50, windowMs: 86_400_000 } })
    const cases: readonly (readonly [string, string])[] = [
      [`what the ${rot13('shpx')} is this`, 'language'],
      ['Reach me at ada@example.com about the project.', 'personal'],
      ['Check github.com/a and gitlab.com/b please', 'spam']
    ]
    for (const [message, error] of cases) {
      const response = await post(app, { ...valid, message })
      expect(response.status).toBe(422)
      expect(await response.json()).toEqual({ ok: false, error })
    }
    expect(sent).toHaveLength(0)
  })

  test('three rejected messages block the visitor for a day, and only that visitor', async () => {
    let now = 0
    const { app, sent } = setup({ now: () => now })
    const rude = { ...valid, message: `you are a ${rot13('onfgneq')} honestly` }
    for (let index = 0; index < 3; index += 1) expect((await post(app, rude)).status).toBe(422)
    const blocked = await post(app, fresh())
    expect(blocked.status).toBe(429)
    expect(await blocked.json()).toEqual({ ok: false, error: 'blocked' })
    expect((await post(app, fresh(), { 'x-forwarded-for': '198.51.100.7' })).status).toBe(200)
    now = 86_400_001
    expect((await post(app, fresh())).status).toBe(200)
    expect(sent).toHaveLength(2)
  })

  test('a repeated message looks accepted but is delivered once', async () => {
    const { app, sent } = setup()
    const message = { ...valid, message: 'Exactly the same hello again and again, thanks.' }
    expect((await post(app, message)).status).toBe(200)
    expect((await post(app, message, { 'x-forwarded-for': '198.51.100.7' })).status).toBe(200)
    expect(sent).toHaveLength(1)
  })

  test('a plain form post without JavaScript gets a localized explanation and sends nothing', async () => {
    const { app, sent } = setup()
    const response = await app.fetch(
      new Request('https://thenolle.com/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: 'lang=fr', 'x-forwarded-for': '203.0.113.9' },
        body: new URLSearchParams({ message: 'Bonjour, parlons de votre projet.' }).toString()
      })
    )
    const html = await response.text()
    expect(response.status).toBe(400)
    expect(html).toContain('<html lang="fr"')
    expect(html).toContain(messages.fr.contact.form.script.slice(0, 20))
    expect(sent).toHaveLength(0)
  })
})