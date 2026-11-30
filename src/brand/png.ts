import { deflateSync, inflateSync } from 'node:zlib'
import { Raster } from './raster.ts'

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

const signature = [137, 80, 78, 71, 13, 10, 26, 10]

export function encodePng(raster: Raster): Uint8Array {
  const header = new Uint8Array(13)
  const view = new DataView(header.buffer)
  view.setUint32(0, raster.width)
  view.setUint32(4, raster.height)
  header[8] = 8
  header[9] = 6
  const stride = raster.width * 4 + 1
  const raw = new Uint8Array(stride * raster.height)
  for (let y = 0; y < raster.height; y += 1) raw.set(raster.data.subarray(y * raster.width * 4, (y + 1) * raster.width * 4), y * stride + 1)
  return concat([Uint8Array.from(signature), chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', new Uint8Array(0))])
}

export function decodePng(bytes: Uint8Array): Raster {
  if (!signature.every((value, index) => bytes[index] === value)) throw new Error('Not a PNG file')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const parts: Uint8Array[] = []
  let width = 0
  let height = 0
  let at = 8
  while (at < bytes.length) {
    const length = view.getUint32(at)
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8))
    const data = bytes.subarray(at + 8, at + 8 + length)
    if (type === 'IHDR') {
      width = view.getUint32(at + 8)
      height = view.getUint32(at + 12)
      if (data[8] !== 8 || data[9] !== 6) throw new Error('Only 8-bit RGBA PNG files are supported')
    }
    if (type === 'IDAT') parts.push(data)
    if (type === 'IEND') break
    at += 12 + length
  }
  const raw = inflateSync(concat(parts))
  const raster = new Raster(width, height)
  const stride = width * 4 + 1
  for (let y = 0; y < height; y += 1) {
    if (raw[y * stride] !== 0) throw new Error('Only unfiltered rows are supported')
    raster.data.set(raw.subarray(y * stride + 1, (y + 1) * stride), y * width * 4)
  }
  return raster
}