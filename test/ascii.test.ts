import { describe, expect, test } from 'bun:test'
import { createApplication } from '../src/app.ts'
import { ramp } from '../src/ascii/atlas.ts'
import { channelIds } from '../src/ascii/channels.ts'
import { screenHeight, screenWidth } from '../src/ascii/constants.ts'
import { gridFor } from '../src/ascii/grid.ts'
import { glslGlyph, glslScene, glslVertex, glyphWgsl, sceneWgsl } from '../src/ascii/shaders.ts'
import { locales } from '../src/i18n/locales.ts'
import { messages } from '../src/i18n/messages.ts'

const app = createApplication({
  development: false,
  entry: '/assets/client.js',
  clientDir: 'dist/client',
  publicDir: 'public',
  siteUrl: 'https://thenolle.com'
})
const get = (path: string): Promise<Response> => app.fetch(new Request(`https://thenolle.com${path}`))

describe('grid', () => {
  test('canvas size is a whole number of cells', () => {
    for (const [width, height, dpr] of [[600, 480, 2], [320, 256, 3], [1000, 800, 1], [90, 70, 1]] as const) {
      const grid = gridFor(width, height, dpr)
      expect(grid.width).toBe(grid.cols * grid.gw)
      expect(grid.height).toBe(grid.rows * grid.gh)
      expect(grid.gh).toBe(grid.gw * 2)
      expect(grid.dpr).toBeLessThanOrEqual(2)
      expect(grid.cols).toBeGreaterThanOrEqual(16)
      expect(grid.cols).toBeLessThanOrEqual(160)
    }
  })
})

describe('glyph ramp', () => {
  test('starts with a space and has no duplicates', () => {
    expect(ramp[0]).toBe(' ')
    expect(new Set(ramp).size).toBe(ramp.length)
  })
})

describe('channels', () => {
  test('ids are unique and every language names every channel', () => {
    expect(new Set(channelIds).size).toBe(channelIds.length)
    for (const code of locales) for (const id of channelIds) expect(messages[code].channels[id].trim()).not.toBe('')
  })

  test('the first channel is the Nolly test card', () => {
    expect(channelIds[0]).toBe('nolly')
  })
})

describe('shaders', () => {
  test('glsl sources start with the version line', () => {
    for (const source of [glslVertex, glslScene, glslGlyph]) expect(source.startsWith('#version 300 es')).toBe(true)
  })

  test('wgsl sources define both entry points', () => {
    for (const source of [sceneWgsl, glyphWgsl]) {
      expect(source).toContain('fn vs(')
      expect(source).toContain('fn fs(')
    }
  })

  test('the screen texture size is shared by both shader languages', () => {
    expect(sceneWgsl).toContain(`const SW: f32 = ${screenWidth}.0;`)
    expect(glslScene).toContain(`const float SW = ${screenWidth}.0;`)
    expect(sceneWgsl).toContain(`* ${screenHeight} +`)
  })
})

describe('hero fallback', () => {
  test('server html carries the static tv, its label and the hint', async () => {
    const html = await (await get('/')).text()
    expect(html).toContain('data-ascii="crt"')
    expect(html).toContain('aria-label="A 3D television drawn in ASCII.')
    expect(html).toContain('drag to rotate')
    const french = await (await get('/?lang=fr')).text()
    expect(french).toContain('glisser pour tourner')
  })
})