import { describe, expect, test } from 'bun:test'
import { ramp } from '../src/ascii/atlas.ts'
import { screenHeight, screenWidth } from '../src/ascii/constants.ts'
import { cardHeight, cardWidth, renderCard } from '../src/brand/card.ts'
import { cardText } from '../src/brand/card-text.ts'
import { brandFingerprint } from '../src/brand/fingerprint.ts'
import { measure } from '../src/brand/font.ts'
import { rampGlyphs } from '../src/brand/glyphs.ts'
import { faviconSvg, iconStyles } from '../src/brand/icons.ts'
import { decodePng } from '../src/brand/png.ts'
import { sectionSprites } from '../src/brand/section-art.ts'
import { fit, iconSize, iconSprite, tvCells } from '../src/brand/tv.ts'
import { locales } from '../src/i18n/locales.ts'
import { messages } from '../src/i18n/messages.ts'
import { sectionIds } from '../src/seo/sections.ts'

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

  test('the pixel television keeps its two white slots and round corners', () => {
    const sprite = iconSprite()
    expect(sprite).toHaveLength(iconSize)
    expect([sprite[0]?.[0], sprite[0]?.[7], sprite[7]?.[0], sprite[7]?.[7]]).toEqual([undefined, undefined, undefined, undefined])
    expect([sprite[3]?.[2], sprite[4]?.[2], sprite[3]?.[5], sprite[4]?.[5]]).toEqual(['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF'])
  })

  test('fit keeps a square whole and centred', () => {
    for (const [width, height, padding] of [[32, 32, 0], [96, 96, 0.06], [180, 180, 0.1], [512, 512, 0.22]] as const) {
      const { unit, left, top } = fit(width, height, padding)
      const size = unit * iconSize
      expect(left).toBeGreaterThanOrEqual(0)
      expect(top).toBeGreaterThanOrEqual(0)
      expect(left + size).toBeLessThanOrEqual(width)
      expect(top + size).toBeLessThanOrEqual(height)
    }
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

  test('every section has a twelve by twelve picture', () => {
    for (const id of sectionIds) {
      const rows = sectionSprites[id]
      expect(rows).toHaveLength(12)
      for (const row of rows) expect(row).toMatch(/^[.RWYGBP]{12}$/)
    }
  })

  test('every title and tagline fits beside the television', () => {
    for (const locale of locales) {
      for (const id of sectionIds) {
        const copy = cardText[locale][id]
        expect(measure(copy.title, 10)).toBeLessThanOrEqual(520)
        for (const line of copy.lines) expect(measure(line, 4)).toBeLessThanOrEqual(520)
      }
      for (const line of messages[locale].meta.cardLines) expect(measure(line, 4)).toBeLessThanOrEqual(540)
    }
  })
})

describe('committed assets match the art', () => {
  test('the icons were generated from the current art (run `bun run icons` after changing it)', async () => {
    const stored = JSON.parse(await Bun.file('public/icons/source.json').text()) as { source: string }
    expect(stored.source).toBe(await brandFingerprint())
  })

  test('every icon has its size and shows the television', async () => {
    for (const style of iconStyles) {
      const icon = decodePng(await Bun.file(`public/icons/${style.name}`).bytes())
      expect([icon.width, icon.height]).toEqual([style.size, style.size])
      let opaque = 0
      for (let at = 3; at < icon.data.length; at += 4) if ((icon.data[at] ?? 0) > 200) opaque += 1
      const share = opaque / (style.size * style.size)
      if (style.background === undefined) expect(share).toBeGreaterThan(style.mask ? 0.1 : 0.2)
      else expect(share).toBe(1)
    }
  })

  test('the favicon is the 3D television as a vector and the ico wraps the 32 px icon', async () => {
    const svg = await Bun.file('public/favicon.svg').text()
    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg.match(/<polygon/g)?.length ?? 0).toBeGreaterThan(40)
    expect(svg.length).toBeLessThan(16_000)
    expect(faviconSvg().match(/<polygon/g)?.length).toBe(svg.match(/<polygon/g)?.length)
    const ico = await Bun.file('public/favicon.ico').bytes()
    expect([ico[2], ico[4], ico[6], ico[7]]).toEqual([1, 1, 32, 32])
    const inner = decodePng(ico.subarray(22))
    expect([inner.width, inner.height]).toEqual([32, 32])
  })

  test('every card has the right size and matches a fresh render', async () => {
    for (const locale of locales) {
      for (const section of [undefined, ...sectionIds] as const) {
        const file = `public/og/${locale}${section === undefined ? '' : `-${section}`}.png`
        const committed = decodePng(await Bun.file(file).bytes())
        expect([committed.width, committed.height]).toEqual([cardWidth, cardHeight])
        expect(difference(committed.data, renderCard(locale, section).data)).toBeLessThan(0.001)
      }
    }
  })

  test('each section card is clearly different from the home card', async () => {
    const home = decodePng(await Bun.file('public/og/en.png').bytes())
    for (const section of sectionIds) {
      const card = decodePng(await Bun.file(`public/og/en-${section}.png`).bytes())
      expect(difference(home.data, card.data)).toBeGreaterThan(0.03)
    }
  })
})