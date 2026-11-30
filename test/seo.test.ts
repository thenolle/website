import { describe, expect, test } from 'bun:test'
import { createApplication } from '../src/app.ts'
import { messages } from '../src/i18n/messages.ts'

const app = createApplication({
  development: false,
  entry: '/assets/client.js',
  clientDir: 'dist/client',
  publicDir: 'public',
  siteUrl: 'https://thenolle.com'
})
const get = (path: string, headers: Record<string, string> = {}): Promise<Response> =>
  app.fetch(new Request(`https://thenolle.com${path}`, { headers }))

describe('language', () => {
  test('defaults to english', async () => {
    const html = await (await get('/')).text()
    expect(html).toContain('<html lang="en"')
    expect(html).toContain('<link rel="canonical" href="https://thenolle.com/"')
  })

  test('follows Accept-Language', async () => {
    const html = await (await get('/', { 'accept-language': 'fr-FR,fr;q=0.9,en;q=0.8' })).text()
    expect(html).toContain('<html lang="fr"')
  })

  test('ignores unsupported languages', async () => {
    const html = await (await get('/', { 'accept-language': 'de-DE,de;q=0.9' })).text()
    expect(html).toContain('<html lang="en"')
  })

  test('follows the cookie over the header', async () => {
    const html = await (await get('/', { cookie: 'lang=fr', 'accept-language': 'en' })).text()
    expect(html).toContain('<html lang="fr"')
  })

  test('?lang= answers directly, stores the cookie and has its own canonical', async () => {
    const response = await get('/?lang=fr')
    const html = await response.text()
    expect(response.status).toBe(200)
    expect(response.headers.get('set-cookie')).toContain('lang=fr; Path=/; Max-Age=31536000; SameSite=Lax; Secure')
    expect(html).toContain('<html lang="fr"')
    expect(html).toContain('rel="canonical" href="https://thenolle.com/?lang=fr"')
  })

  test('an unknown ?lang= sets no cookie', async () => {
    const response = await get('/?lang=xx')
    expect(response.headers.get('set-cookie')).toBeNull()
  })

  test('html varies by language and is not shared-cacheable', async () => {
    const response = await get('/')
    expect(response.headers.get('vary')).toContain('Accept-Language')
    expect(response.headers.get('cache-control')).toBe('private, no-cache')
  })
})

describe('metadata', () => {
  test('a shared section gets its own title, card and address, and stays out of the index', async () => {
    const html = await (await get('/?s=projects')).text()
    expect(html).toContain(`<title>${messages.en.projects.title} · Nolly</title>`)
    expect(html).toContain('property="og:image" content="https://thenolle.com/og/en-projects.png"')
    expect(html).toContain('rel="canonical" href="https://thenolle.com/?s=projects"')
    expect(html).toContain('name="robots" content="noindex')
    expect(await (await get('/?s=projects&lang=fr')).text()).toContain('/og/fr-projects.png')
  })

  test('an unknown section falls back to the home page metadata', async () => {
    const html = await (await get('/?s=nothing')).text()
    expect(html).toContain('property="og:image" content="https://thenolle.com/og/en.png"')
    expect(html).toContain('name="robots" content="index, follow')
  })

  test('open graph and hreflang are complete', async () => {
    const html = await (await get('/')).text()
    expect(html).toContain('property="og:title"')
    expect(html).toContain('property="og:image" content="https://thenolle.com/og/en.png"')
    expect(html).toContain('property="og:locale:alternate" content="fr_FR"')
    expect(html).toContain('hreflang="x-default"')
    expect(html).toContain('hreflang="fr" href="https://thenolle.com/?lang=fr"')
  })

  test('structured data is valid json without private fields', async () => {
    const html = await (await get('/')).text()
    const match = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)
    expect(match).not.toBeNull()
    const data = JSON.parse(match?.[1] ?? '{}') as unknown
    const text = JSON.stringify(data)
    expect(text).toContain('"@type":"Person"')
    expect(text).not.toMatch(/email|telephone|address|birth/i)
  })

  test('robots.txt and sitemap.xml are served', async () => {
    const robots = await (await get('/robots.txt')).text()
    expect(robots).toContain('Sitemap: https://thenolle.com/sitemap.xml')
    const sitemap = await get('/sitemap.xml')
    expect(sitemap.headers.get('content-type')).toContain('application/xml')
    const body = await sitemap.text()
    expect(body).toContain('<loc>https://thenolle.com/?lang=fr</loc>')
    expect(body).toContain('hreflang="x-default"')
  })
})