import { describe, expect, test } from 'bun:test'
import { createApplication } from '../src/app.ts'

const app = createApplication({
  development: false,
  entry: '/assets/client.js',
  clientDir: 'dist/client',
  publicDir: 'public',
  siteUrl: 'https://thenolle.com'
})

function post(body: string, headers: Record<string, string> = {}): Promise<Response> {
  return app.fetch(
    new Request('https://thenolle.com/api/language', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers },
      body
    })
  )
}

describe('language route', () => {
  test('stores the choice in a cookie and returns to the same address', async () => {
    const response = await post('lang=fr')
    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('/')
    expect(response.headers.get('set-cookie')).toContain('lang=fr; Path=/; Max-Age=31536000; SameSite=Lax; Secure')
  })

  test('answers 204 to the scripted switch so the page can reload in place', async () => {
    const response = await post('lang=en', { 'x-language-switch': '1' })
    expect(response.status).toBe(204)
    expect(response.headers.get('set-cookie')).toContain('lang=en')
  })

  test('accepts the site origin and refuses others', async () => {
    expect((await post('lang=fr', { origin: 'https://thenolle.com' })).status).toBe(303)
    expect((await post('lang=fr', { origin: 'https://evil.example' })).status).toBe(403)
    expect((await post('lang=fr', { 'sec-fetch-site': 'cross-site' })).status).toBe(403)
  })

  test('rejects unknown languages without setting a cookie', async () => {
    const response = await post('lang=xx')
    expect(response.status).toBe(400)
    expect(response.headers.get('set-cookie')).toBeNull()
  })

  test('is not available through GET', async () => {
    const response = await app.fetch(new Request('https://thenolle.com/api/language'))
    expect(response.status).toBe(405)
  })
})