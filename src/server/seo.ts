import { locales } from '../i18n/locales.ts'
import { indexablePaths, localizedUrl } from '../seo/head.ts'

function escapeXml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

export function robotsTxt(siteUrl: string): string {
  return `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${siteUrl}/sitemap.xml\n`
}

export function sitemapXml(siteUrl: string): string {
  const entries = indexablePaths.flatMap((path) => locales.map((locale) => {
    const alternates = [
      ...locales.map((code) => ({ hreflang: code, href: localizedUrl(siteUrl, path, code) })),
      { hreflang: 'x-default', href: localizedUrl(siteUrl, path, 'en') }
    ].map((link) => `    <xhtml:link rel="alternate" hreflang="${link.hreflang}" href="${escapeXml(link.href)}"/>`).join('\n')
    return `  <url>\n    <loc>${escapeXml(localizedUrl(siteUrl, path, locale))}</loc>\n${alternates}\n  </url>`
  }))
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>\n`
}