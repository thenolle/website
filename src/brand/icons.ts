import { drawSprite } from './paint.ts'
import { encodePng } from './png.ts'
import { clear, hex, luminance, Raster, white, type Pixel } from './raster.ts'
import { fit, iconSize, iconSprite, isIconScreen, nollyBackground } from './tv.ts'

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
  { name: 'icon-192.png', size: 192, padding: 0.06, background: undefined, mask: false },
  { name: 'icon-512.png', size: 512, padding: 0.06, background: undefined, mask: false },
  { name: 'maskable-512.png', size: 512, padding: 0.22, background: dark, mask: false },
  { name: 'apple-touch-icon.png', size: 180, padding: 0.1, background: dark, mask: false },
  { name: 'badge-96.png', size: 96, padding: 0.06, background: undefined, mask: true }
]

export function renderIcon(style: IconStyle): Raster {
  const raster = new Raster(style.size, style.size)
  if (style.background !== undefined) raster.fill(style.background)
  const { unit, left, top } = fit(style.size, style.size, style.padding)
  drawSprite(raster, left, top, unit, (color, row, column) => {
    if (!style.mask) return hex(color)
    return !isIconScreen(row, column) || luminance(hex(color)) > 0.93 ? white : clear
  })
  return raster
}

export function faviconSvg(): string {
  const rects: string[] = []
  iconSprite().forEach((row, y) => {
    let start = 0
    while (start < row.length) {
      const color = row[start]
      let end = start
      while (end + 1 < row.length && row[end + 1] === color) end += 1
      if (color !== undefined) rects.push(`<rect x="${start}" y="${y}" width="${end - start + 1}" height="1" fill="${color}"/>`)
      start = end + 1
    }
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${iconSize} ${iconSize}" shape-rendering="crispEdges"><title>Nolly</title>${rects.join('')}</svg>\n`
}

export function faviconIco(): Uint8Array {
  const png = encodePng(renderIcon(faviconStyle))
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