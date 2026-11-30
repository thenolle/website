import { statSync } from 'node:fs'
import { extname, relative, resolve, sep } from 'node:path'

const types: Readonly<Record<string, string>> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
}

const revalidate = new Set(['.css', '.html', '.js', '.webmanifest', '.txt', '.xml'])

export function createPublicFiles(directory: string): (pathname: string, method: string) => Response | undefined {
  const root = resolve(directory)

  return (pathname, method) => {
    if (method !== 'GET' && method !== 'HEAD') return undefined

    let decoded: string
    try {
      decoded = decodeURIComponent(pathname)
    } catch {
      return undefined
    }
    if (decoded.includes('\0')) return undefined

    const target = resolve(root, `.${decoded}`)
    if (!target.startsWith(root + sep)) return undefined
    if (relative(root, target).split(sep).some((part) => part.startsWith('.'))) return undefined

    try {
      if (!statSync(target).isFile()) return undefined
    } catch {
      return undefined
    }

    const extension = extname(target).toLowerCase()
    const file = Bun.file(target)
    const headers = new Headers({
      'content-type': types[extension] ?? file.type,
      'cache-control': revalidate.has(extension) ? 'no-cache' : 'public, max-age=604800'
    })
    return new Response(method === 'HEAD' ? null : file, { headers })
  }
}