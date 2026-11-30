import { encodePng } from './png.ts'
import { hex, Raster, type Pixel } from './raster.ts'
import { renderTv } from './scene.ts'
import { nollyBackground } from './tv.ts'

export interface IconStyle {
  readonly name: string
  readonly size: number
  readonly padding: number
  readonly background: Pixel | undefined
  readonly mask: boolean
}

const dark = hex(nollyBackground)

export const faviconStyle: IconStyle = { name: 'favicon-32.png', size: 32, padding: 0, background: undefined, mask: false }

export const iconStyles: readonly IconStyle[] = [
  faviconStyle,
  { name: 'icon-192.png', size: 192, padding: 0.04, background: undefined, mask: false },
  { name: 'icon-512.png', size: 512, padding: 0.04, background: undefined, mask: false },
  { name: 'maskable-512.png', size: 512, padding: 0.14, background: dark, mask: false },
  { name: 'apple-touch-icon.png', size: 180, padding: 0.04, background: dark, mask: false },
  { name: 'badge-96.png', size: 96, padding: 0.04, background: undefined, mask: true }
]

export const heroSize = 256

export const renderHero = (): Raster => renderTv(heroSize, 2, 1.1)

function texel(source: Raster, x: number, y: number): [number, number, number, number] {
  const cx = Math.min(source.width - 1, Math.max(0, x))
  const cy = Math.min(source.height - 1, Math.max(0, y))
  const at = (cy * source.width + cx) * 4
  const alpha = (source.data[at + 3] ?? 0) / 255
  return [(source.data[at] ?? 0) * alpha, (source.data[at + 1] ?? 0) * alpha, (source.data[at + 2] ?? 0) * alpha, alpha]
}

export function resample(source: Raster, size: number): Raster {
  const out = new Raster(size, size)
  const ratio = source.width / size
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let red = 0
      let green = 0
      let blue = 0
      let alpha = 0
      if (ratio > 1) {
        const x0 = Math.floor(x * ratio)
        const x1 = Math.max(x0 + 1, Math.floor((x + 1) * ratio))
        const y0 = Math.floor(y * ratio)
        const y1 = Math.max(y0 + 1, Math.floor((y + 1) * ratio))
        for (let sy = y0; sy < y1; sy += 1) {
          for (let sx = x0; sx < x1; sx += 1) {
            const t = texel(source, sx, sy)
            red += t[0]
            green += t[1]
            blue += t[2]
            alpha += t[3]
          }
        }
        const count = (x1 - x0) * (y1 - y0)
        red /= count
        green /= count
        blue /= count
        alpha /= count
      } else {
        const fx = (x + 0.5) * ratio - 0.5
        const fy = (y + 0.5) * ratio - 0.5
        const x0 = Math.floor(fx)
        const y0 = Math.floor(fy)
        const tx = fx - x0
        const ty = fy - y0
        for (const [dx, dy, weight] of [[0, 0, (1 - tx) * (1 - ty)], [1, 0, tx * (1 - ty)], [0, 1, (1 - tx) * ty], [1, 1, tx * ty]] as const) {
          const t = texel(source, x0 + dx, y0 + dy)
          red += t[0] * weight
          green += t[1] * weight
          blue += t[2] * weight
          alpha += t[3] * weight
        }
      }
      if (alpha > 0) out.set(x, y, [Math.round(red / alpha), Math.round(green / alpha), Math.round(blue / alpha), Math.round(alpha * 255)])
    }
  }
  return out
}

function over(raster: Raster, x: number, y: number, source: Pixel): void {
  const at = (y * raster.width + x) * 4
  const sa = source[3] / 255
  const da = (raster.data[at + 3] ?? 0) / 255
  const oa = sa + da * (1 - sa)
  if (oa === 0) return
  for (let channel = 0; channel < 3; channel += 1) {
    raster.data[at + channel] = Math.round(((source[channel] ?? 0) * sa + (raster.data[at + channel] ?? 0) * da * (1 - sa)) / oa)
  }
  raster.data[at + 3] = Math.round(oa * 255)
}

export function renderIcon(style: IconStyle, hero: Raster): Raster {
  const raster = new Raster(style.size, style.size)
  if (style.background !== undefined) raster.fill(style.background)
  const content = Math.max(1, Math.round(style.size * (1 - 2 * style.padding)))
  const scaled = resample(hero, content)
  const offset = Math.floor((style.size - content) / 2)
  for (let y = 0; y < content; y += 1) {
    for (let x = 0; x < content; x += 1) {
      const at = (y * content + x) * 4
      const alpha = scaled.data[at + 3] ?? 0
      if (alpha === 0) continue
      if (style.mask) {
        if (alpha > 128) over(raster, offset + x, offset + y, [255, 255, 255, alpha])
      } else {
        over(raster, offset + x, offset + y, [scaled.data[at] ?? 0, scaled.data[at + 1] ?? 0, scaled.data[at + 2] ?? 0, alpha])
      }
    }
  }
  return raster
}

export function faviconSvg(): string {
  const bars = ['#F8A9B8', '#F8C5A8', '#F8EAB6', '#C4F4BB', '#C3F2F7', '#ECC2F8']
  const stripes = bars.map((color, index) => `<rect x="${13 + index * 4}" y="20" width="4" height="23" fill="${color}"/>`).join('')
  return (
    [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><title>Nolly</title>',
      '<path d="M22 13 28 4M38 13 47 5" stroke="#B9AFC0" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
      '<ellipse cx="32" cy="59" rx="22" ry="3" fill="#000" opacity=".3"/>',
      '<path d="M47 15 56 11V47L47 52Z" fill="#5A535B"/>',
      '<path d="M8 15 17 11H56L47 15Z" fill="#A79DB0"/>',
      '<rect x="8" y="15" width="39" height="37" rx="4" fill="#7A7180"/>',
      '<rect x="12" y="19" width="26" height="25" rx="3" fill="#17131B"/>',
      stripes,
      '<rect x="17" y="28" width="4" height="8" fill="#fff"/><rect x="29" y="28" width="4" height="8" fill="#fff"/>',
      '<path d="M13 20h12l-6 23h-6z" fill="#fff" opacity=".12"/>',
      '<circle cx="42.5" cy="25" r="2.2" fill="#F2C4CF"/><circle cx="42.5" cy="32" r="2.2" fill="#F2C4CF"/><circle cx="42.5" cy="46" r="1.3" fill="#F2C4CF"/>',
      '<rect x="14" y="52" width="26" height="4" rx="1.5" fill="#5A535B"/>',
      '</svg>'
    ].join('') + '\n'
  )
}

export function faviconIco(hero: Raster): Uint8Array {
  const png = encodePng(renderIcon(faviconStyle, hero))
  const out = new Uint8Array(22 + png.length)
  const view = new DataView(out.buffer)
  view.setUint16(2, 1, true)
  view.setUint16(4, 1, true)
  out[6] = 32
  out[7] = 32
  view.setUint16(10, 1, true)
  view.setUint16(12, 32, true)
  view.setUint32(14, png.length, true)
  view.setUint32(18, 22, true)
  out.set(png, 22)
  return out
}