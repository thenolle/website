import { describe, expect, test } from 'bun:test'
import { createApplication } from '../src/app.ts'

const app = createApplication({
  development: false,
  entry: '/assets/client.js',
  clientDir: 'dist/client',
  publicDir: 'public',
  siteUrl: 'https://thenolle.com'
})
const get = (path: string): Promise<Response> => app.fetch(new Request(`https://thenolle.com${path}`))

describe('foundation', () => {
  test('health route answers json', async () => {
    const response = await get('/api/health')
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
  })

  test('home page is server rendered', async () => {
    const response = await get('/')
    const html = await response.text()
    expect(response.status).toBe(200)
    expect(html).toContain('<html lang="en"')
    expect(html).toContain('Foundation is running.')
  })

  test('security headers are present', async () => {
    const response = await get('/')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(response.headers.get('content-security-policy')).toContain("object-src 'none'")
  })

  test('public files are served with their type', async () => {
    const response = await get('/site.css')
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/css')
  })

  test('path traversal and hidden files are not served', async () => {
    expect((await get('/%2e%2e/package.json')).status).toBe(404)
    expect((await get('/.env')).status).toBe(404)
  })

  test('unknown pages answer 404', async () => {
    expect((await get('/nope')).status).toBe(404)
  })
})