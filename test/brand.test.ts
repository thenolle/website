import { describe, expect, test } from 'bun:test'
import { ramp } from '../src/ascii/atlas.ts'
import { screenHeight, screenWidth } from '../src/ascii/constants.ts'
import { cardHeight, cardWidth, renderCard } from '../src/brand/card.ts'
import { measure } from '../src/brand/font.ts'
import { rampGlyphs } from '../src/brand/glyphs.ts'
import { faviconStyle, faviconSvg, iconStyles, renderIcon } from '../src/brand/icons.ts'
import { decodePng } from '../src/brand/png.ts'
import { fit, iconSize, iconSprite, tvCells } from '../src/brand/tv.ts'
import { locales } from '../src/i18n/locales.ts'
import { messages } from '../src/i18n/messages.ts'

const same = (a: Uint8Array, b: Uint8Array): boolean => Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0

function difference(a: Uint8Array, b: Uint8Array): number {
  let count = 0
  for (let index = 0; index < a.length; index += 4) {
    if (a[index] !== b[index] || a[index + 1] !== b[index + 1] || a[index + 2] !== b[index + 2]) count += 1
  }
  return count / (a.length / 4)
}

describe('brand art', () => {
  test('the screen art is twelve by twelve valid colours', () => {
    const cells = tvCells()
    expect(cells).toHaveLength(12)
    for (const row of cells) {
      expect(row).toHaveLength(12)
      for (const color of row) expect(color).toMatch(/^#[0-9A-F]{6}$/i)
    }
  })

  test('the icon is the eight by eight television with two white slots and round corners', () => {
    const sprite = iconSprite()
    expect(sprite).toHaveLength(iconSize)
    for (const row of sprite) expect(row).toHaveLength(iconSize)
    expect([sprite[0]?.[0], sprite[0]?.[7], sprite[7]?.[0], sprite[7]?.[7]]).toEqual([undefined, undefined, undefined, undefined])
    expect([sprite[3]?.[2], sprite[4]?.[2], sprite[3]?.[5], sprite[4]?.[5]]).toEqual(['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF'])
  })

  test('fit keeps the icon whole and centred at every size the site uses', () => {
    for (const [width, height, padding] of [[32, 32, 0], [96, 96, 0.06], [180, 180, 0.1], [192, 192, 0.06], [512, 512, 0.22]] as const) {
      const { unit, left, top } = fit(width, height, padding)
      const size = unit * iconSize
      expect(unit).toBeGreaterThanOrEqual(1)
      expect(left).toBeGreaterThanOrEqual(0)
      expect(top).toBeGreaterThanOrEqual(0)
      expect(left + size).toBeLessThanOrEqual(width)
      expect(top + size).toBeLessThanOrEqual(height)
      expect(Math.abs(left - (width - left - size))).toBeLessThanOrEqual(1)
    }
    expect(fit(32, 32, 0).unit).toBe(4)
  })

  test('the screen art divides evenly into the screen texture', () => {
    expect(screenWidth % 12).toBe(0)
    expect(screenHeight % 12).toBe(0)
  })

  test('every ramp step has a five by seven glyph', () => {
    expect(rampGlyphs).toHaveLength(ramp.length)
    for (const glyph of rampGlyphs) {
      const rows = glyph.split('/')
      expect(rows).toHaveLength(7)
      for (const row of rows) expect(row).toHaveLength(5)
    }
  })
})

describe('committed assets match the art', () => {
  test('every icon is pixel-identical to a fresh render', async () => {
    for (const style of iconStyles) {
      const committed = decodePng(await Bun.file(`public/icons/${style.name}`).bytes())
      expect([committed.width, committed.height]).toEqual([style.size, style.size])
      expect(same(committed.data, renderIcon(style).data)).toBe(true)
    }
  })

  test('the favicon svg and ico match too', async () => {
    expect(await Bun.file('public/favicon.svg').text()).toBe(faviconSvg())
    const ico = await Bun.file('public/favicon.ico').bytes()
    expect([ico[2], ico[4], ico[6], ico[7]]).toEqual([1, 1, 32, 32])
    expect(same(decodePng(ico.subarray(22)).data, renderIcon(faviconStyle).data)).toBe(true)
  })

  test('the social cards have the right size and match a fresh render', async () => {
    for (const locale of locales) {
      const committed = decodePng(await Bun.file(`public/og/${locale}.png`).bytes())
      expect([committed.width, committed.height]).toEqual([cardWidth, cardHeight])
      expect(difference(committed.data, renderCard(locale).data)).toBeLessThan(0.001)
    }
  })

  test('the card shows the television on the right and the title on the left', () => {
    const card = renderCard('en')
    const lit = (from: number, to: number): number => {
      let count = 0
      for (let y = 0; y < card.height; y += 1) {
        for (let x = from; x < to; x += 1) {
          const at = (y * card.width + x) * 4
          if ((card.data[at] ?? 0) > 90) count += 1
        }
      }
      return count / ((to - from) * card.height)
    }
    expect(lit(600, 1200)).toBeGreaterThan(0.03)
    expect(lit(0, 600)).toBeGreaterThan(0.02)
  })

  test('every card line fits beside the television', () => {
    for (const locale of locales) for (const line of messages[locale].meta.cardLines) expect(measure(line, 4)).toBeLessThanOrEqual(540)
  })
})