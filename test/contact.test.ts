import { describe, expect, test } from 'bun:test'
import { createApplication } from '../src/app.ts'
import { messages } from '../src/i18n/messages.ts'
import type { ContactOverrides } from '../src/server/contact.ts'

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
    contact: { webhook: hook, fetch: fake, ...extra }
  })
  return { app, sent }
}

function post(app: ReturnType<typeof setup>['app'], body: unknown, headers: Record<string, string> = {}): Promise<Response> {
  return app.fetch(
    new Request('https://thenolle.com/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.9', ...headers },
      body: JSON.stringify(body)
    })
  )
}

const valid = { name: 'Ada', reply: 'ada#0001', message: 'Hello there, I would like to talk about a project.', website: '' }

describe('contact', () => {
  test('forwards a valid message to the webhook without leaking the address or pinging anyone', async () => {
    const { app, sent } = setup()
    const response = await post(app, { ...valid, message: 'Hi @everyone, are you free?' })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
    expect(sent).toHaveLength(1)
    expect(sent[0]?.url).toBe(`${hook}?wait=true`)
    expect(sent[0]?.body.allowed_mentions.parse).toEqual([])
    expect(sent[0]?.body.embeds[0]?.description).toBe('Hi @everyone, are you free?')
    expect(sent[0]?.body.embeds[0]?.title).toMatch(/^New message #[0-9a-f]{8}$/)
    expect(JSON.stringify(sent[0]?.body)).not.toContain('203.0.113.9')
  })

  test('a filled honeypot looks successful but sends nothing', async () => {
    const { app, sent } = setup()
    const response = await post(app, { ...valid, website: 'https://spam.example' })
    expect(response.status).toBe(200)
    expect(sent).toHaveLength(0)
  })

  test('rejects messages that are too short or too long', async () => {
    const { app, sent } = setup()
    for (const message of ['hey', 'x'.repeat(2001)]) {
      const response = await post(app, { ...valid, message })
      expect(response.status).toBe(422)
      expect(await response.json()).toEqual({ ok: false, error: 'invalid' })
    }
    expect(sent).toHaveLength(0)
  })

  test('rejects oversized bodies', async () => {
    const { app, sent } = setup()
    expect((await post(app, { ...valid, message: 'x'.repeat(9000) })).status).toBe(413)
    expect(sent).toHaveLength(0)
  })

  test('strips control and direction-override characters', async () => {
    const { app, sent } = setup()
    await post(app, { ...valid, message: 'hello\u0000 world\u202E, nice to meet you' })
    expect(sent[0]?.body.embeds[0]?.description).toBe('hello world, nice to meet you')
  })

  test('limits each visitor and then lets them back in', async () => {
    let now = 0
    const { app, sent } = setup({ perVisitor: { limit: 2, windowMs: 60_000 }, now: () => now })
    expect((await post(app, valid)).status).toBe(200)
    expect((await post(app, valid)).status).toBe(200)
    const blocked = await post(app, valid)
    expect(blocked.status).toBe(429)
    expect(await blocked.json()).toEqual({ ok: false, error: 'rate' })
    expect((await post(app, valid, { 'x-forwarded-for': '198.51.100.7' })).status).toBe(200)
    now = 61_000
    expect((await post(app, valid)).status).toBe(200)
    expect(sent).toHaveLength(4)
  })

  test('limits the whole site', async () => {
    const { app } = setup({ overall: { limit: 1, windowMs: 60_000 } })
    expect((await post(app, valid)).status).toBe(200)
    expect((await post(app, valid, { 'x-forwarded-for': '198.51.100.7' })).status).toBe(429)
  })

  test('reports an unavailable service when the webhook is missing, forged or failing', async () => {
    const missing = setup({ webhook: undefined })
    expect((await post(missing.app, valid)).status).toBe(503)

    const forged = setup({ webhook: 'https://evil.example/api/webhooks/1/token' })
    expect((await post(forged.app, valid)).status).toBe(503)
    expect(forged.sent).toHaveLength(0)

    const failing = setup({}, 500)
    const response = await post(failing.app, valid)
    expect(response.status).toBe(502)
    expect(await response.json()).toEqual({ ok: false, error: 'unavailable' })
  })

  test('refuses other origins', async () => {
    const { app, sent } = setup()
    expect((await post(app, valid, { origin: 'https://evil.example' })).status).toBe(403)
    expect((await post(app, valid, { 'sec-fetch-site': 'cross-site' })).status).toBe(403)
    expect((await post(app, valid, { origin: 'https://thenolle.com' })).status).toBe(200)
    expect(sent).toHaveLength(1)
  })

  test('a plain form post gets a localized confirmation page', async () => {
    const { app, sent } = setup()
    const response = await app.fetch(
      new Request('https://thenolle.com/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: 'lang=fr', 'x-forwarded-for': '203.0.113.9' },
        body: new URLSearchParams({ message: 'Bonjour, parlons de votre projet.' }).toString()
      })
    )
    const html = await response.text()
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/html')
    expect(html).toContain('<html lang="fr"')
    expect(html).toContain(messages.fr.contact.form.sent.slice(0, 20))
    expect(sent).toHaveLength(1)
  })

  test('is not available through GET', async () => {
    const { app } = setup()
    expect((await app.fetch(new Request('https://thenolle.com/api/contact'))).status).toBe(405)
  })
})