import { defaultLocale, isLocale, type Locale } from '../i18n/locales.ts'

export const languageCookie = 'lang'

function fromCookie(header: string | null): Locale | undefined {
  if (header === null) return undefined
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index < 0 || part.slice(0, index).trim() !== languageCookie) continue
    const value = part.slice(index + 1).trim()
    return isLocale(value) ? value : undefined
  }
  return undefined
}

function fromAcceptLanguage(header: string | null): Locale | undefined {
  if (header === null) return undefined
  const ranked = header.split(',').map((entry, order) => {
    const [tag = '', ...params] = entry.trim().split(';')
    const q = params.map((param) => param.trim()).find((param) => param.startsWith('q='))
    const weight = q === undefined ? 1 : Number(q.slice(2))
    return { primary: tag.trim().toLowerCase().split('-')[0] ?? '', weight: Number.isFinite(weight) ? weight : 0, order }
  }).filter((entry) => entry.weight > 0).sort((a, b) => b.weight - a.weight || a.order - b.order)
  for (const entry of ranked) if (isLocale(entry.primary)) return entry.primary
  return undefined
}

export function resolveLocale(request: Request, search: string): Locale {
  const queried = new URLSearchParams(search).get('lang')
  if (isLocale(queried)) return queried
  return fromCookie(request.headers.get('cookie')) ?? fromAcceptLanguage(request.headers.get('accept-language')) ?? defaultLocale
}

export function localize(url: URL, response: Response, secure: boolean): Response {
  if (!(response.headers.get('content-type') ?? '').startsWith('text/html')) return response
  const headers = new Headers(response.headers)
  headers.append('vary', 'Cookie, Accept-Language')
  headers.set('cache-control', 'private, no-cache')
  const queried = url.searchParams.get('lang')
  if (response.status === 200 && isLocale(queried)) headers.append('set-cookie', `${languageCookie}=${queried}; Path=/; Max-Age=31536000; SameSite=Lax${secure ? '; Secure' : ''}`)
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}