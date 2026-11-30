import { staticFiles } from '@gambrel/bun'
import { createApp, json, type App, type Context } from '@gambrel/core'
import { createDocumentHandler } from '@gambrel/ssr'
import { components, hooks, routes } from '../.gambrel/manifest.server.ts'
import { secure } from './server/headers.ts'
import { createPublicFiles } from './server/public-files.ts'

export interface ApplicationOptions {
  readonly development: boolean
  readonly entry: string
  readonly clientDir: string
  readonly publicDir: string
}

export function createApplication(options: ApplicationOptions): App {
  const documents = createDocumentHandler<Context>({ routes, components, hooks, entry: options.entry, development: options.development })
  const publicFile = createPublicFiles(options.publicDir)

  return createApp({ development: options.development })
    .use(async (_ctx, next) => secure(await next()))
    .use(async (ctx, next) => publicFile(ctx.url.pathname, ctx.method) ?? next())
    .use(staticFiles({ directory: options.clientDir, prefix: '/assets' }))
    .get('/api/health', () => json({ ok: true }))
    .notFound((ctx) => documents.handle(ctx.request, ctx))
}