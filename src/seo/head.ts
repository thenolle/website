import { cardText } from '../brand/card-text.ts'
import { defaultLocale, localeInfo, locales, type Locale } from '../i18n/locales.ts'
import { messages } from '../i18n/messages.ts'
import type { Section } from './sections.ts'

export const indexablePaths = ['/'] as const

const github = 'https://github.com/thenolle'

export type HeadData = {
  lang: string
  dir: string
  title: string
  description: string
  robots: string
  canonical: string
  alternates: { hreflang: string; href: string }[]
  siteName: string
  ogLocale: string
  ogAlternates: string[]
  image: string
  imageAlt: string
  jsonLd: string
}

export function localizedUrl(siteUrl: string, pathname: string, locale: Locale, section?: Section): string {
  const url = new URL(pathname, siteUrl)
  if (section !== undefined) url.searchParams.set('s', section)
  if (locale !== defaultLocale) url.searchParams.set('lang', locale)
  return url.href
}

function sectionCopy(locale: Locale, section: Section): { title: string; description: string } {
  const text = messages[locale]
  const entries: Readonly<Record<Section, readonly [string, string]>> = {
    about: [text.about.title, text.about.paragraphs[0] ?? text.meta.description],
    stack: [text.stack.title, text.stack.intro],
    journey: [text.journey.title, text.journey.intro],
    method: [text.method.title, text.method.intro],
    projects: [text.projects.title, text.projects.intro],
    stats: [text.stats.title, text.stats.intro],
    contact: [text.contact.title, text.contact.body]
  }
  const [title, description] = entries[section]
  return { title: `${title} · Nolly`, description: description.slice(0, 200) }
}

function structuredData(siteUrl: string, locale: Locale): string {
  const name = 'Nolly'
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': `${siteUrl}/#website`, url: `${siteUrl}/`, name, inLanguage: locale, publisher: { '@id': `${siteUrl}/#person` } },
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

export function buildHead(siteUrl: string, pathname: string, locale: Locale, section?: Section): HeadData {
  const path = (indexablePaths as readonly string[]).includes(pathname) ? pathname : '/'
  const text = messages[locale].meta
  const info = localeInfo[locale]
  const copy = section === undefined ? undefined : sectionCopy(locale, section)
  const card = section === undefined ? undefined : cardText[locale][section]
  return {
    lang: locale,
    dir: info.dir,
    title: copy?.title ?? text.title,
    description: copy?.description ?? text.description,
    robots: section === undefined ? 'index, follow, max-image-preview:large' : 'noindex, follow, max-image-preview:large',
    canonical: localizedUrl(siteUrl, path, locale, section),
    alternates: [
      ...locales.map((code) => ({ hreflang: code, href: localizedUrl(siteUrl, path, code, section) })),
      { hreflang: 'x-default', href: localizedUrl(siteUrl, path, defaultLocale, section) }
    ],
    siteName: 'Nolly',
    ogLocale: info.ogLocale,
    ogAlternates: locales.filter((code) => code !== locale).map((code) => localeInfo[code].ogLocale),
    image: new URL(`/og/${locale}${section === undefined ? '' : `-${section}`}.png`, siteUrl).href,
    imageAlt: card === undefined || copy === undefined ? text.imageAlt : `${copy.title}: ${card.lines.join(' ').toLowerCase()}`,
    jsonLd: path === '/' && section === undefined ? structuredData(siteUrl, locale) : ''
  }
}