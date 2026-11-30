import { resolve } from 'node:path'

export interface Env {
  readonly development: boolean
  readonly host: string
  readonly port: number
  readonly siteUrl: string
  readonly clientDir: string
  readonly publicDir: string
}

function read(name: string): string | undefined {
  const value = process.env[name]
  return value === undefined || value === '' ? undefined : value
}

export function loadEnv(): Env {
  const development = read('NODE_ENV') === 'development'

  const port = Number(read('PORT') ?? 3000)
  if (!Number.isInteger(port)) throw new Error(`PORT must be an integer, received '${read('PORT')}'`)

  const rawSite = read('SITE_URL') ?? `http://localhost:${port}`
  let siteUrl: string
  try {
    siteUrl = new URL(rawSite).origin
  } catch {
    throw new Error(`SITE_URL must be an absolute URL, received '${rawSite}'`)
  }

  return {
    development,
    host: read('HOST') ?? '127.0.0.1',
    port,
    siteUrl,
    clientDir: resolve(read('GAMBREL_CLIENT_DIR') ?? 'dist/client'),
    publicDir: resolve(read('GAMBREL_PUBLIC_DIR') ?? (development ? 'public' : 'dist/public'))
  }
}