import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { deflateSync } from 'node:zlib'
import { nollyBackground, tvCells } from '../src/brand/tv.ts'

type Pixel = readonly [number, number, number, number]

const table = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (const byte of bytes) c = (table[(c ^ byte) & 0xff] ?? 0) ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function concat(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0))
  let at = 0
  for (const part of parts) {
    out.set(part, at)
    at += part.length
  }
  return out
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length)
  const view = new DataView(out.buffer)
  view.setUint32(0, data.length)
  out.set(new TextEncoder().encode(type), 4)
  out.set(data, 8)
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)))
  return out
}

function encodePng(size: number, rgba: Uint8Array): Uint8Array {
  const header = new Uint8Array(13)
  const view = new DataView(header.buffer)
  view.setUint32(0, size)
  view.setUint32(4, size)
  header[8] = 8
  header[9] = 6
  const stride = size * 4 + 1
  const raw = new Uint8Array(stride * size)
  for (let y = 0; y < size; y += 1) raw.set(rgba.subarray(y * size * 4, (y + 1) * size * 4), y * stride + 1)
  return concat([
    Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', new Uint8Array(0))
  ])
}

function hex(color: string): Pixel {
  const value = Number.parseInt(color.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255, 255]
}

interface Style {
  readonly name: string
  readonly size: number
  readonly padding: number
  readonly background: Pixel | undefined
  readonly mask: boolean
}

function render(style: Style): Uint8Array {
  const { size } = style
  const unit = Math.max(1, Math.floor((size * (1 - 2 * style.padding)) / 8))
  const origin = Math.floor((size - unit * 8) / 2)
  const cells = tvCells()
  const rgba = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let pixel: Pixel = style.background ?? [0, 0, 0, 0]
      const column = Math.floor((x - origin) / unit)
      const row = Math.floor((y - origin) / unit)
      const color = x >= origin && y >= origin ? cells[row]?.[column] : undefined
      if (color !== undefined) {
        const frame = column === 0 || column === 7 || row === 0 || row >= 6
        pixel = style.mask ? (frame || color === '#FFFFFF' ? [255, 255, 255, 255] : [0, 0, 0, 0]) : hex(color)
      }
      rgba.set(pixel, (y * size + x) * 4)
    }
  }
  return encodePng(size, rgba)
}

const dark = hex(nollyBackground)
const styles: readonly Style[] = [
  { name: 'icon-192.png', size: 192, padding: 0.08, background: undefined, mask: false },
  { name: 'icon-512.png', size: 512, padding: 0.08, background: undefined, mask: false },
  { name: 'maskable-512.png', size: 512, padding: 0.2, background: dark, mask: false },
  { name: 'apple-touch-icon.png', size: 180, padding: 0.1, background: dark, mask: false },
  { name: 'badge-96.png', size: 96, padding: 0.06, background: undefined, mask: true }
]

const target = join(import.meta.dir, '..', 'public', 'icons')
await mkdir(target, { recursive: true })
for (const style of styles) {
  await writeFile(join(target, style.name), render(style))
  console.log(`public/icons/${style.name}`)
}