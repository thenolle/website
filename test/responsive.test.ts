import { describe, expect, test } from 'bun:test'

const compact = (text: string): string => text.replace(/\s+/g, '')

describe('phones', () => {
  test('the page uses the whole screen, notches included', async () => {
    expect(await Bun.file('src/routes/layout.tsx').text()).toContain('viewport-fit=cover')
  })

  test('touch screens get 44 px targets and fields that do not trigger zoom', async () => {
    const css = compact(await Bun.file('public/site.css').text())
    expect(css).toContain('@media(pointer:coarse)')
    expect(css).toContain('min-height:2.75rem')
    expect(css).toContain("@media(max-width:47.99rem),(pointer:coarse){.toolbarinput[type='search'],.toolbarselect{font-size:1rem")
  })

  test('the nav stays on one row on phones and the charts fit their panel', async () => {
    const css = compact(await Bun.file('public/site.css').text())
    expect(css).toContain('.nav__inner{flex-wrap:nowrap')
    expect(css).toContain('container-type:inline-size')
    expect(css).toContain('100cqw')
  })
})