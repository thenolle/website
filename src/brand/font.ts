import { type Pixel, type Raster } from './raster.ts'

const glyphs: Readonly<Record<string, string>> = {
  A: '.###./#...#/#...#/#####/#...#/#...#/#...#',
  C: '.###./#...#/#..../#..../#..../#...#/.###.',
  D: '####./#...#/#...#/#...#/#...#/#...#/####.',
  E: '#####/#..../#..../####./#..../#..../#####',
  F: '#####/#..../#..../####./#..../#..../#....',
  G: '.###./#...#/#..../#.###/#...#/#...#/.###.',
  H: '#...#/#...#/#...#/#####/#...#/#...#/#...#',
  I: '.###./..#../..#../..#../..#../..#../.###.',
  J: '..###/...#./...#./...#./...#./#..#./.##..',
  L: '#..../#..../#..../#..../#..../#..../#####',
  M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#',
  N: '#...#/##..#/#.#.#/#..##/#...#/#...#/#...#',
  O: '.###./#...#/#...#/#...#/#...#/#...#/.###.',
  P: '####./#...#/#...#/####./#..../#..../#....',
  Q: '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#',
  R: '####./#...#/#...#/####./#.#../#..#./#...#',
  S: '.####/#..../#..../.###./....#/....#/####.',
  T: '#####/..#../..#../..#../..#../..#../..#..',
  U: '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
  W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..',
  ',': '...../...../...../...../...../..#../.#...',
  '.': '...../...../...../...../...../...../..#..',
  B: '####./#...#/#...#/####./#...#/#...#/####.',
  '>': '#..../.#.../..#../...#./..#../.#.../#....',
  _: '...../...../...../...../...../...../#####',
  ' ': '...../...../...../...../...../...../.....'
}

const advance = 6

export function measure(text: string, scale: number): number {
  return Math.max(0, text.length * advance - 1) * scale
}

export function drawText(raster: Raster, text: string, x: number, y: number, scale: number, pixel: Pixel): void {
  let at = x
  for (const character of text) {
    const glyph = glyphs[character]
    if (glyph === undefined) throw new Error(`The pixel font has no glyph for "${character}"`)
    glyph.split('/').forEach((row, line) => {
      for (let column = 0; column < row.length; column += 1) {
        if (row[column] === '#') raster.rect(at + column * scale, y + line * scale, scale, scale, pixel)
      }
    })
    at += advance * scale
  }
}

export function glyphRows(character: string): readonly string[] {
  const glyph = glyphs[character]
  if (glyph === undefined) throw new Error(`The pixel font has no glyph for "${character}"`)
  return glyph.split('/')
}