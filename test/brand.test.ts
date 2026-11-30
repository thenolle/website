import { describe, expect, test } from 'bun:test'
import { screenHeight, screenWidth } from '../src/ascii/constants.ts'
import { renderCard, cardHeight, cardWidth } from '../src/brand/card.ts'
import { measure } from '../src/brand/font.ts'
import { faviconStyle, faviconSvg, iconStyles, renderIcon } from '../src/brand/icons.ts'
import { decodePng } from '../src/brand/png.ts'
import { fit, spriteSize, tvCells, tvSprite } from '../src/brand/tv.ts'
import { locales } from '../src/i18n/locales.ts'
import { messages } from '../src/i18n/messages.ts'

const same = (a: Uint8Array, b: Uint8Array): boolean => Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0

describe('brand art', () => {
  test('the screen is twelve by twelve valid colours', () => {
    const cells = tvCells()
    expect(cells).toHaveLength(12)
    for (const row of cells) {
      expect(row).toHaveLength(12)
      for (const color of row) expect(color).toMatch(/^#[0-9A-F]{6}$/i)
    }
  })

  test('the sprite frames the screen inside sixteen by sixteen cells with round corners', () => {
    const sprite = tvSprite()
    expect(sprite).toHaveLength(spriteSize)
    for (const row of sprite) expect(row).toHaveLength(spriteSize)
    expect([sprite[0]?.[0], sprite[0]?.[15], sprite[15]?.[0], sprite[15]?.[15]]).toEqual([undefined, undefined, undefined, undefined])
    expect(sprite[2]?.[2]).toBe(tvCells()[0]?.[0])
    expect(sprite[13]?.[13]).toBe(tvCells()[11]?.[11])
  })

  test('fit keeps the sprite whole and centred at every size the site uses', () => {
    for (const [width, height, padding] of [[32, 32, 0], [96, 96, 0.06], [180, 180, 0.1], [192, 192, 0.06], [512, 512, 0.22], [48, 36, 0]] as const) {
      const { unit, left, top } = fit(width, height, padding)
      const size = unit * spriteSize
      expect(unit).toBeGreaterThanOrEqual(1)
      expect(left).toBeGreaterThanOrEqual(0)
      expect(top).toBeGreaterThanOrEqual(0)
      expect(left + size).toBeLessThanOrEqual(width)
      expect(top + size).toBeLessThanOrEqual(height)
      expect(Math.abs(left - (width - left - size))).toBeLessThanOrEqual(1)
      expect(Math.abs(top - (height - top - size))).toBeLessThanOrEqual(1)
    }
  })

  test('the television channel fits the 48 by 36 screen exactly', () => {
    expect(fit(screenWidth, screenHeight, 0)).toEqual({ unit: 2, left: 8, top: 2 })
  })
})

describe('committed assets match the art', () => {
  test('every icon is pixel-identical to a fresh render', async () => {
    for (const style of iconStyles) {
      const committed = decodePng(await Bun.file(`public/icons/${style.name}`).bytes())
      const fresh = renderIcon(style)
      expect([committed.width, committed.height]).toEqual([style.size, style.size])
      expect(same(committed.data, fresh.data)).toBe(true)
    }
  })

  test('the favicon svg and ico match too', async () => {
    expect(await Bun.file('public/favicon.svg').text()).toBe(faviconSvg())
    const ico = await Bun.file('public/favicon.ico').bytes()
    expect([ico[2], ico[4], ico[6], ico[7]]).toEqual([1, 1, 32, 32])
    expect(same(decodePng(ico.subarray(22)).data, renderIcon(faviconStyle).data)).toBe(true)
  })

  test('the social cards match and have the size platforms expect', async () => {
    for (const locale of locales) {
      const committed = decodePng(await Bun.file(`public/og/${locale}.png`).bytes())
      expect([committed.width, committed.height]).toEqual([cardWidth, cardHeight])
      expect(same(committed.data, renderCard(locale).data)).toBe(true)
    }
  })

  test('every card line fits next to the television', () => {
    for (const locale of locales) for (const line of messages[locale].meta.cardLines) expect(measure(line, 4)).toBeLessThanOrEqual(640)
  })
})