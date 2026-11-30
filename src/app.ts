import { staticFiles } from '@gambrel/bun'
import { createApp, json, type App, type Context } from '@gambrel/core'
import { createDocumentHandler } from '@gambrel/ssr'
import { components, hooks, routes } from '../.gambrel/manifest.server.ts'
import { createContact, type ContactOverrides } from './server/contact.ts'
import { secure } from './server/headers.ts'
import { localize, switchLanguage } from './server/language.ts'
import { manifestResponse } from './server/manifest.ts'
import { createPublicFiles } from './server/public-files.ts'
import { createPush, type PushOverrides } from './server/push.ts'
import { robotsTxt, sitemapXml } from './server/seo.ts'

export interface ApplicationOptions {
  readonly development: boolean
  readonly entry: string
  readonly clientDir: string
  readonly publicDir: string
  readonly siteUrl: string
  readonly contact?: ContactOverrides
  readonly push?: PushOverrides
}

const xml = { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' }
const plain = { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' }

export function createApplication(options: ApplicationOptions): App {
  const documents = createDocumentHandler<Context>({ routes, components, hooks, entry: options.entry, development: options.development })
  const publicFile = createPublicFiles(options.publicDir)
  const secureCookie = options.siteUrl.startsWith('https:')
  const origin = new URL(options.siteUrl).origin
  const contact = createContact(origin, options.contact)
  const push = createPush(origin, options.push)
  return createApp({ development: options.development })
    .use(async (_context, next) => secure(await next()))
    .use(async (context, next) => localize(context.url, await next(), secureCookie))
    .use(async (context, next) => publicFile(context.url.pathname, context.method) ?? next())
    .use(staticFiles({ directory: options.clientDir, prefix: '/assets' }))
    .get('/api/health', () => json({ ok: true }))
    .post('/api/language', (context) => switchLanguage(context.request, options.siteUrl))
    .get('/api/contact/challenge', (context) => contact.challenge(context.request))
    .post('/api/contact', (context) => contact.submit(context.request))
    .get('/api/push/key', () => push.key())
    .post('/api/push/subscribe', (context) => push.subscribe(context.request))
    .post('/api/push/unsubscribe', (context) => push.unsubscribe(context.request))
    .post('/api/push/send', (context) => push.send(context.request))
    .get('/manifest.webmanifest', (context) => manifestResponse(context.request))
    .get('/robots.txt', () => new Response(robotsTxt(options.siteUrl), { headers: plain }))
    .get('/sitemap.xml', () => new Response(sitemapXml(options.siteUrl), { headers: xml }))
    .notFound((context) => documents.handle(context.request, context))
}