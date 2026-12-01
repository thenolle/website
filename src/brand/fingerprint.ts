import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const sources = [
  'ascii/motion.ts',
  'brand/card-text.ts',
  'brand/card.ts',
  'brand/font.ts',
  'brand/glyphs.ts',
  'brand/icons.ts',
  'brand/png.ts',
  'brand/raster.ts',
  'brand/scene.ts',
  'brand/section-art.ts',
  'brand/tv.ts',
  'brand/vector.ts'
]

export async function brandFingerprint(root = join(import.meta.dir, '..')): Promise<string> {
  const parts = await Promise.all(sources.map(async (name) => (await readFile(join(root, name), 'utf8')).replaceAll('\r', '')))
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(parts.join('\u0000')))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}