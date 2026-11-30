import { defaultLocale, localeInfo, locales, type Locale } from '../i18n/locales.ts'
import { messages } from '../i18n/messages.ts'

export const indexablePaths = ['/'] as const

const github = 'https://github.com/thenolle'

export type HeadData = {
  lang: string
  dir: string
  title: string
  description: string
  canonical: string
  alternates: { hreflang: string; href: string }[]
  siteName: string
  ogLocale: string
  ogAlternates: string[]
  image: string
  imageAlt: string
  jsonLd: string
}

export function localizedUrl(siteUrl: string, pathname: string, locale: Locale): string {
  const url = new URL(pathname, siteUrl)
  if (locale !== defaultLocale) url.searchParams.set('lang', locale)
  return url.href
}

function structuredData(siteUrl: string, locale: Locale): string {
  const name = 'Nolly'
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: `${siteUrl}/`,
        name,
        inLanguage: locale,
        publisher: { '@id': `${siteUrl}/#person` }
      },
      {
        '@type': 'Person',
        '@id': `${siteUrl}/#person`,
        name,
        url: `${siteUrl}/`,
        sameAs: [github],
        knowsAbout: ['TypeScript', 'Bun', 'WebGPU', 'Full-stack web development', 'DevOps', 'IT project management']
      }
    ]
  }
  return JSON.stringify(graph)
}

export function buildHead(siteUrl: string, pathname: string, locale: Locale): HeadData {
  const path = (indexablePaths as readonly string[]).includes(pathname) ? pathname : '/'
  const text = messages[locale].meta
  const info = localeInfo[locale]
  return {
    lang: locale,
    dir: info.dir,
    title: text.title,
    description: text.description,
    canonical: localizedUrl(siteUrl, path, locale),
    alternates: [
      ...locales.map((code) => ({ hreflang: code, href: localizedUrl(siteUrl, path, code) })),
      { hreflang: 'x-default', href: localizedUrl(siteUrl, path, defaultLocale) }
    ],
    siteName: 'Nolly',
    ogLocale: info.ogLocale,
    ogAlternates: locales.filter((code) => code !== locale).map((code) => localeInfo[code].ogLocale),
    image: new URL(`/og/${locale}.png`, siteUrl).href,
    imageAlt: text.imageAlt,
    jsonLd: path === '/' ? structuredData(siteUrl, locale) : ''
  }
}