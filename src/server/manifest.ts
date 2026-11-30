import { messages } from '../i18n/messages.ts'
import { resolveLocale } from './language.ts'

export function manifestResponse(request: Request): Response {
  const locale = resolveLocale(request, '')
  const text = messages[locale]
  const icon = (sizes: string, file: string, purpose: string) => ({ src: `/icons/${file}`, sizes, type: 'image/png', purpose })
  const body = {
    id: '/',
    name: 'Nolly',
    short_name: 'Nolly',
    description: text.meta.description,
    lang: locale,
    dir: 'ltr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#0b0a0b',
    theme_color: '#0b0a0b',
    icons: [icon('192x192', 'icon-192.png', 'any'), icon('512x512', 'icon-512.png', 'any'), icon('512x512', 'maskable-512.png', 'maskable')],
    shortcuts: [
      { name: text.nav.projects, url: '/#projects', icons: [icon('192x192', 'icon-192.png', 'any')] },
      { name: text.nav.contact, url: '/#contact', icons: [icon('192x192', 'icon-192.png', 'any')] }
    ]
  }
  return new Response(JSON.stringify(body), {
    headers: {
      'content-type': 'application/manifest+json; charset=utf-8',
      'cache-control': 'no-cache',
      vary: 'Cookie, Accept-Language'
    }
  })
}