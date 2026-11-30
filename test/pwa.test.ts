import { describe, expect, test } from 'bun:test'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApplication } from '../src/app.ts'
import { tvCells } from '../src/brand/tv.ts'
import { keyFromBase64Url } from '../src/client/push.ts'
import { fromBase64Url } from '../src/server/webpush.ts'
import { buildServiceWorker } from '../scripts/sw.ts'

const app = createApplication({
  development: false,
  entry: '/assets/client.js',
  clientDir: 'dist/client',
  publicDir: 'public',
  siteUrl: 'https://thenolle.com'
})

type Manifest = { lang: string; display: string; scope: string; icons: { src: string; purpose: string }[]; shortcuts: { name: string; url: string }[] }

async function manifest(headers: Record<string, string> = {}): Promise<{ response: Response; body: Manifest }> {
  const response = await app.fetch(new Request('https://thenolle.com/manifest.webmanifest', { headers }))
  return { response, body: (await response.json()) as Manifest }
}

describe('manifest', () => {
  test('is installable and follows the visitor language', async () => {
    const english = await manifest()
    expect(english.response.headers.get('content-type')).toContain('application/manifest+json')
    expect(english.body).toMatchObject({ lang: 'en', display: 'standalone', scope: '/' })
    expect(english.body.icons.some((icon) => icon.purpose === 'maskable')).toBe(true)
    expect(english.body.shortcuts.map((shortcut) => shortcut.url)).toEqual(['/#projects', '/#contact'])
    const french = await manifest({ cookie: 'lang=fr' })
    expect(french.body.lang).toBe('fr')
    expect(french.body.shortcuts[0]?.name).toBe('Projets')
  })

  test('every icon it names exists in public/', async () => {
    const { body } = await manifest()
    for (const icon of body.icons) expect(await Bun.file(`public${icon.src}`).exists()).toBe(true)
    expect(await Bun.file('public/icons/apple-touch-icon.png').exists()).toBe(true)
    expect(await Bun.file('public/icons/badge-96.png').exists()).toBe(true)
  })
})

describe('service worker', () => {
  test('bundles to a classic script that always shows a notification', async () => {
    const out = await mkdtemp(join(tmpdir(), 'sw-'))
    await buildServiceWorker(join(import.meta.dir, '..'), out)
    const code = await readFile(join(out, 'sw.js'), 'utf8')
    expect(code).toContain('showNotification')
    expect(code).not.toContain('__BUILD__')
    expect(code).not.toMatch(/^\s*(?:import|export)\s/m)
  })

  test('every file it pre-caches exists, so installation cannot fail', async () => {
    const source = await Bun.file('src/sw/sw.ts').text()
    const list = /const shell = \[([^\]]*)\]/.exec(source)?.[1] ?? ''
    const paths = [...list.matchAll(/'([^']+)'/g)].map((match) => match[1] ?? '')
    expect(paths.length).toBeGreaterThan(3)
    for (const path of paths) expect(await Bun.file(`public${path}`).exists()).toBe(true)
  })
})

describe('app panel', () => {
  test('the page carries the install and notification controls with their messages', async () => {
    const html = await (await app.fetch(new Request('https://thenolle.com/'))).text()
    for (const marker of ['data-app', 'data-push-toggle', 'data-install', 'data-push-status', 'data-unsupported=', 'data-install=']) expect(html).toContain(marker)
    expect(html).toContain('rel="manifest"')
    expect(html).toContain('apple-touch-icon')
  })
})

describe('brand and helpers', () => {
  test('the television is eight by eight cells', () => {
    const cells = tvCells()
    expect(cells).toHaveLength(8)
    for (const row of cells) expect(row).toHaveLength(8)
  })

  test('the browser decodes the application server key like the server does', () => {
    const key = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8'
    expect(keyFromBase64Url(key)).toEqual(fromBase64Url(key))
    expect(keyFromBase64Url(key)).toHaveLength(65)
  })
})