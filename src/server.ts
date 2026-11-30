import { serve } from '@gambrel/bun'
import { createApplication } from './app.ts'
import { loadEnv } from './server/env.ts'
import { github } from './server/github.ts'

const env = loadEnv()
const app = createApplication({
  development: env.development,
  entry: '/assets/client.js',
  clientDir: env.clientDir,
  publicDir: env.publicDir,
  siteUrl: env.siteUrl
})
const server = serve(app, { port: env.port, hostname: env.host, development: env.development })

console.log(`Listening on ${server.url.href} (assets ${env.clientDir}, public ${env.publicDir})`)
github.warm()

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    void server.stop().then(() => process.exit(0))
  })
}