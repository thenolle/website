import { describe, expect, test } from 'bun:test'
import { channelIds } from '../src/ascii/channels.ts'
import { screenHeight, screenScale, screenWidth } from '../src/ascii/constants.ts'
import { miniGlyphs, screenText } from '../src/ascii/screens.ts'

describe('screens', () => {
  test('the texture stays within the size every GPU supports', () => {
    expect(screenWidth).toBe(48 * screenScale)
    expect(channelIds.length * screenHeight).toBeLessThanOrEqual(4096)
  })

  test('channel ids are lowercase and unique', () => {
    expect(new Set(channelIds).size).toBe(channelIds.length)
    for (const id of channelIds) expect(id).toMatch(/^[a-z]+(?:-[a-z]+)?$/)
  })

  test('every letter painted with the small font exists', () => {
    for (const word of screenText) for (const character of word) expect(miniGlyphs[character]).toBeDefined()
    for (const glyph of Object.values(miniGlyphs)) {
      const rows = glyph.split('/')
      expect(rows).toHaveLength(5)
      for (const row of rows) expect(row).toHaveLength(3)
    }
  })
})