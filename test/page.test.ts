import { describe, expect, test } from 'bun:test'
import { createApplication } from '../src/app.ts'
import { links } from '../src/config/site.ts'
import { locales } from '../src/i18n/locales.ts'
import { messages } from '../src/i18n/messages.ts'

const app = createApplication({
  development: false,
  entry: '/assets/client.js',
  clientDir: 'dist/client',
  publicDir: 'public',
  siteUrl: 'https://thenolle.com'
})
const get = (path: string): Promise<Response> => app.fetch(new Request(`https://thenolle.com${path}`))

describe('page', () => {
  test('renders every section in english', async () => {
    const html = await (await get('/')).text()
    for (const id of ['top', 'about', 'stack', 'journey', 'method', 'projects', 'contact']) expect(html).toContain(`id="${id}"`)
    expect(html).toContain('EPI Studios')
    expect(html).toContain('NovaUniverse')
  })

  test('renders french', async () => {
    const html = await (await get('/?lang=fr')).text()
    expect(html).toContain('tiennent la route')
    expect(html).toContain('Mentor technique')
  })

  test('has exactly one h1', async () => {
    const html = await (await get('/')).text()
    expect(html.match(/<h1[\s>]/g)?.length).toBe(1)
  })

  test('the language switch is a form that never links to a query string', async () => {
    const html = await (await get('/')).text()
    expect(html).toContain('action="/api/language"')
    for (const code of locales) expect(html).toContain(`name="lang" value="${code}"`)
    expect(html).not.toContain('href="?lang=')
  })

  test('every section has a share button', async () => {
    const html = await (await get('/')).text()
    for (const id of ['about', 'stack', 'journey', 'method', 'projects', 'contact']) expect(html).toContain(`data-share="${id}"`)
  })

  test('projects fall back to a message and a link when GitHub is unreachable', async () => {
    const html = await (await get('/')).text()
    expect(html).toContain(messages.en.projects.empty)
    expect(html).toContain('tab=repositories')
  })

  test('contains no email address or phone number', async () => {
    for (const path of ['/', '/?lang=fr']) {
      const html = await (await get(path)).text()
      expect(html).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i)
      expect(html).not.toMatch(/(?:\+33|\b0[1-9])(?:[ .]?\d{2}){4}/)
    }
  })

  test('discord button follows the config', async () => {
    const html = await (await get('/')).text()
    if (links.discord === '') expect(html).not.toContain('data-contact="discord"')
    else expect(html).toContain('data-contact="discord"')
  })

  test('every locale has the same shape', () => {
    const shape = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.every((item) => typeof item === 'string') ? 'strings' : value.map(shape)
      if (typeof value === 'object' && value !== null) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)]))
      return typeof value
    }
    const [first, ...rest] = locales
    if (first === undefined) throw new Error('no locales')
    for (const code of rest) expect(shape(messages[code])).toEqual(shape(messages[first]))
  })

  test('the contact form posts to the contact route and carries every status message', async () => {
    const html = await (await get('/')).text()
    expect(html).toContain('action="/api/contact"')
    for (const name of ['name', 'reply', 'message', 'website']) expect(html).toContain(`name="${name}"`)
    expect(html).toContain('data-sent=')
    expect(html).toContain('data-unavailable=')
  })
})