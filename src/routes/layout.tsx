/** @jsxImportSource @gambrel/view */
import type { LayoutProps, LoaderData, RouteParams } from '@gambrel/router'
import { raw, type Child } from '@gambrel/view'
import { Footer } from '../components/Footer.tsx'
import { Nav } from '../components/Nav.tsx'
import { messages } from '../i18n/messages.ts'
import type { loader } from './layout.server.ts'

export default function RootLayout(props: LayoutProps<RouteParams, LoaderData<typeof loader>>): Child {
  const { head, locale } = props.data
  const text = messages[locale]

  return (
    <html lang={head.lang} dir={head.dir}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="color-scheme" content="dark" />
        <meta name="theme-color" content="#0b0a0b" />
        <title>{head.title}</title>
        <meta name="description" content={head.description} />
        <meta name="author" content="Nolly" />
        <meta name="robots" content="index, follow, max-image-preview:large" />
        <link rel="canonical" href={head.canonical} />
        {head.alternates.map((link) => <link rel="alternate" hreflang={link.hreflang} href={link.href} />)}

        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={head.siteName} />
        <meta property="og:title" content={head.title} />
        <meta property="og:description" content={head.description} />
        <meta property="og:url" content={head.canonical} />
        <meta property="og:locale" content={head.ogLocale} />
        {head.ogAlternates.map((value) => <meta property="og:locale:alternate" content={value} />)}
        <meta property="og:image" content={head.image} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={head.imageAlt} />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={head.title} />
        <meta name="twitter:description" content={head.description} />
        <meta name="twitter:image" content={head.image} />
        <meta name="twitter:image:alt" content={head.imageAlt} />

        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="icon" href="/icons/favicon-32.png" type="image/png" sizes="32x32" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Nolly" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="stylesheet" href="/fonts.css" />
        <link rel="stylesheet" href="/site.css" />
        {head.jsonLd === '' ? null : <script type="application/ld+json">{raw(head.jsonLd.replaceAll('<', '\\u003c'))}</script>}
      </head>

      <body>
        <a class="skip" href="#main">{text.a11y.skipToContent}</a>
        <Nav text={text} locale={locale} />
        <main id="main">{props.children}</main>
        <Footer text={text} />
        <p id="live" class="sr-only" role="status" aria-live="polite"></p>
      </body>
    </html>
  )
}