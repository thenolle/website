import { ramp } from '../ascii/atlas.ts'
import type { Locale } from '../i18n/locales.ts'
import { messages } from '../i18n/messages.ts'
import type { Section } from '../seo/sections.ts'
import { cardText } from './card-text.ts'
import { drawText, glyphRows } from './font.ts'
import { rampGlyphs } from './glyphs.ts'
import { hex, Raster, type Pixel } from './raster.ts'
import { renderScene } from './scene.ts'
import { sectionArt } from './section-art.ts'

export const cardWidth = 1200
export const cardHeight = 630

const cell = { width: 12, height: 24 } as const
const view = { cols: 50, rows: 26, left: 600, top: 3 } as const
const margin = 72

function drawGlyph(raster: Raster, index: number, x: number, y: number, pixel: Pixel): void {
  const rows = rampGlyphs[index]?.split('/') ?? []
  rows.forEach((row, line) => {
    for (let column = 0; column < row.length; column += 1) {
      if (row[column] === '#') raster.rect(x + 1 + column * 2, y + 2 + line * 3, 2, 3, pixel)
    }
  })
}

const mixPixel = (a: Pixel, b: Pixel, t: number): Pixel => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
  255
]

export function renderCard(locale: Locale, section?: Section): Raster {
  const raster = new Raster(cardWidth, cardHeight)
  const background = hex('#0B0A0B')
  const rose = hex('#F2C4CF')
  const dim = hex('#C99AA6')
  const text = hex('#E9E4E5')
  raster.fill(background)

  for (let y = 12; y < cardHeight; y += 24) {
    for (let x = 12; x < cardWidth; x += 24) {
      const t = Math.hypot((x / cardWidth - 0.7) / 0.8, (y / cardHeight - 0.1) / 0.9)
      const strength = Math.max(0, 1 - t) * 0.09
      if (strength > 0.005) raster.set(x, y, mixPixel(background, rose, strength))
    }
  }

  const cells = renderScene(view.cols, view.rows, (view.cols * cell.width) / (view.rows * cell.height), section === undefined ? {} : { art: sectionArt(section) })
  cells.forEach((item, index) => {
    if (item === undefined) return
    const step = Math.min(ramp.length - 1, Math.max(0, Math.floor(item.luma * (ramp.length - 1) + 0.5)))
    if (step === 0) return
    const strength = 0.55 + 0.65 * item.luma
    const pixel: Pixel = [
      Math.round(Math.min(1, item.tint[0] * strength) * 255),
      Math.round(Math.min(1, item.tint[1] * strength) * 255),
      Math.round(Math.min(1, item.tint[2] * strength) * 255),
      255
    ]
    drawGlyph(raster, step, view.left + (index % view.cols) * cell.width, view.top + Math.floor(index / view.cols) * cell.height, pixel)
  })

  if (section === undefined) {
    let offset = 0
    for (const character of 'NOLLY') {
      glyphRows(character).forEach((row, line) => {
        for (let column = 0; column < row.length; column += 1) {
          if (row[column] !== '#') continue
          drawGlyph(raster, ramp.length - 1, margin + (offset + column) * cell.width, 3 + (3 + line) * cell.height, mixPixel(dim, rose, line / 6))
        }
      })
      offset += 6
    }
    raster.rect(margin, 262, 120, 6, rose)
    const lines = messages[locale].meta.cardLines
    lines.forEach((line, index) => drawText(raster, line, margin, 292 + index * 44, 4, index === lines.length - 1 ? rose : text))
  } else {
    const copy = cardText[locale][section]
    drawText(raster, '> NOLLY_', margin, 64, 4, dim)
    drawText(raster, copy.title, margin, 140, 10, rose)
    raster.rect(margin, 236, 120, 6, rose)
    copy.lines.forEach((line, index) => drawText(raster, line, margin, 300 + index * 44, 4, index === copy.lines.length - 1 ? rose : text))
  }
  drawText(raster, '> THENOLLE.COM', margin, 540, 3, dim)
  return raster
}