import type { Locale } from '../i18n/locales.ts'
import { messages } from '../i18n/messages.ts'
import { drawText } from './font.ts'
import { drawSprite } from './paint.ts'
import { hex, Raster } from './raster.ts'
import { nollyBackground, spriteSize } from './tv.ts'

export const cardWidth = 1200
export const cardHeight = 630

export function renderCard(locale: Locale): Raster {
  const raster = new Raster(cardWidth, cardHeight)
  raster.fill(hex(nollyBackground))
  const dot = hex('#2B2230')
  for (let y = 18; y < cardHeight; y += 24) for (let x = 18; x < cardWidth; x += 24) raster.set(x, y, dot)
  const unit = 22
  const size = unit * spriteSize
  drawSprite(raster, cardWidth - 80 - size, Math.floor((cardHeight - size) / 2), unit)
  const rose = hex('#F2C4CF')
  drawText(raster, 'NOLLY', 80, 168, 16, rose)
  raster.rect(80, 304, 120, 8, rose)
  messages[locale].meta.cardLines.forEach((line, index) => drawText(raster, line, 80, 344 + index * 44, 4, hex('#E9E4E5')))
  drawText(raster, 'THENOLLE.COM', 80, 520, 4, hex('#C99AA6'))
  return raster
}