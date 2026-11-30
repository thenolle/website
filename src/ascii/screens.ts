import { tvCells } from '../brand/tv.ts'
import { channelIds, type ChannelId } from './channels.ts'
import { screenHeight, screenScale, screenWidth } from './constants.ts'

const W = 48
const H = 36

type Context = CanvasRenderingContext2D
type Paint = (context: Context) => void

const rect = (c: Context, x: number, y: number, w: number, h: number, color: string): void => {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}

const half = (value: number): number => Math.round(value * 2) / 2

function noise(x: number, y: number): number {
  let h = Math.imul(Math.floor(x) | 0, 374761393) ^ Math.imul(Math.floor(y) | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

function blocks(c: Context, x: number, y: number, w: number, h: number, unit: number, pick: (n: number) => string): void {
  for (let by = y; by < y + h; by += unit) {
    for (let bx = x; bx < x + w; bx += unit) rect(c, bx, by, Math.min(unit, x + w - bx), Math.min(unit, y + h - by), pick(noise(bx, by)))
  }
}

function pixels(c: Context, rows: readonly string[], colors: Readonly<Record<string, string>>, unit: number, ox: number, oy: number): void {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const color = colors[row[x] ?? '.']
      if (color !== undefined) rect(c, ox + x * unit, oy + y * unit, unit, unit, color)
    }
  })
}

function disc(c: Context, cx: number, cy: number, inner: number, outer: number, color: string): void {
  for (let y = 0; y < H; y += 0.5) {
    for (let x = 0; x < W; x += 0.5) {
      const d = Math.hypot(x + 0.25 - cx, y + 0.25 - cy)
      if (d >= inner && d <= outer) rect(c, x, y, 0.5, 0.5, color)
    }
  }
}

const mini: Readonly<Record<string, string>> = {
  A: '.#./#.#/###/#.#/#.#',
  C: '.##/#../#../#../.##',
  E: '###/#../##./#../###',
  G: '.##/#../#.#/#.#/.##',
  H: '#.#/#.#/###/#.#/#.#',
  I: '###/.#./.#./.#./###',
  L: '#../#../#../#../###',
  N: '#.#/###/###/#.#/#.#',
  O: '.#./#.#/#.#/#.#/.#.',
  S: '.##/#../.#./..#/##.',
  T: '###/.#./.#./.#./.#.',
  Y: '#.#/#.#/.#./.#./.#.',
  '>': '#../.#./..#/.#./#..',
  _: '.../.../.../.../###',
  ' ': '.../.../.../.../...'
}

export const screenText = ['TNT', 'ACE', 'NO', 'SIGNAL', '> HI', 'NOLLY_'] as const
export const miniGlyphs = mini

function text(c: Context, value: string, x: number, y: number, unit: number, color: string): void {
  let at = x
  for (const character of value) {
    mini[character]?.split('/').forEach((row, line) => {
      for (let column = 0; column < 3; column += 1) if (row[column] === '#') rect(c, at + column * unit, y + line * unit, unit, unit, color)
    })
    at += 4 * unit
  }
}

function stripes(colors: readonly string[], weights: readonly number[] = []): Paint {
  return (c) => {
    const parts = colors.map((_, index) => weights[index] ?? 1)
    const total = parts.reduce((sum, part) => sum + part, 0)
    let accumulated = 0
    let top = 0
    colors.forEach((color, index) => {
      accumulated += parts[index] ?? 1
      const bottom = half((accumulated / total) * H)
      rect(c, 0, top, W, bottom - top, color)
      top = bottom
    })
  }
}

const nolly: Paint = (c) => {
  const cells = tvCells()
  const cellWidth = W / (cells[0]?.length ?? 1)
  const cellHeight = H / cells.length
  cells.forEach((row, y) => row.forEach((color, x) => rect(c, x * cellWidth, y * cellHeight, cellWidth, cellHeight, color)))
}

const progress: Paint = (c) => {
  stripes(['#E40303', '#FF8C00', '#FFED00', '#008026', '#004DFF', '#750787'])(c)
  const layers: readonly (readonly [number, string])[] = [[26, '#000000'], [21, '#613915'], [16, '#74D7EE'], [11, '#FFAFC8'], [6, '#FFFFFF']]
  for (const [tip, color] of layers) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(tip, H / 2)
    c.lineTo(0, H)
    c.closePath()
    c.fill()
  }
}

const intersex: Paint = (c) => {
  rect(c, 0, 0, W, H, '#FFD800')
  disc(c, 24, 18, 8.5, 12, '#7902AA')
}

const creeper: Paint = (c) => {
  blocks(c, 0, 0, W, H, 3, (n) => (n > 0.7 ? '#79C868' : n < 0.25 ? '#3B8A31' : '#58A848'))
  pixels(c, ['........', '.XX..XX.', '.XX..XX.', '...XX...', '..XXXX..', '..XXXX..', '..X..X..', '........'], { X: '#0B1A09' }, 4, 8, 2)
}

const surface: Paint = (c) => {
  const sky = ['#5FA8F0', '#78B8F4', '#92C8F8', '#ADD8FA', '#C6E4FC']
  sky.forEach((color, index) => rect(c, 0, index * 5, W, 5, color))
  rect(c, 35, 2, 9, 9, '#FFF3B0')
  rect(c, 36, 3, 7, 7, '#FFE066')
  rect(c, 5, 6, 11, 3, '#FFFFFF')
  rect(c, 8, 4, 6, 2, '#FFFFFF')
  rect(c, 22, 11, 9, 2, '#F2F8FF')
  rect(c, 13, 15, 3, 10, '#6B4A2B')
  blocks(c, 9, 8, 11, 9, 3, (n) => (n > 0.6 ? '#3E9A3E' : '#2F7D32'))
  rect(c, 33, 18, 2, 7, '#6B4A2B')
  blocks(c, 30, 12, 8, 7, 2, (n) => (n > 0.6 ? '#3E9A3E' : '#2F7D32'))
  rect(c, 0, 25, W, 3, '#5FAE4B')
  rect(c, 0, 25, W, 1, '#7BCB62')
  blocks(c, 0, 28, W, 8, 2, (n) => (n > 0.75 ? '#8A8A8A' : n < 0.3 ? '#6E4A27' : '#8B5A2B'))
  rect(c, 24, 23, 1, 2, '#2F7D32')
  rect(c, 23, 22, 3, 1, '#E04050')
}

const diamond: Paint = (c) => {
  blocks(c, 0, 0, W, H, 3, (n) => (n > 0.6 ? '#8A8A8A' : n < 0.3 ? '#6B6B6B' : '#7A7A7A'))
  const gems: readonly (readonly [number, number])[] = [[6, 6], [20, 10], [34, 5], [11, 22], [27, 24], [39, 17]]
  for (const [x, y] of gems) {
    rect(c, x, y, 5, 4, '#4AEDD9')
    rect(c, x, y, 2, 1, '#CFFFF7')
    rect(c, x + 1, y + 3, 4, 1, '#1D8F82')
    rect(c, x + 5, y + 1, 1, 2, '#1D8F82')
  }
}

const portal: Paint = (c) => {
  for (let y = 0; y < H; y += 0.5) {
    for (let x = 0; x < W; x += 0.5) {
      const v = Math.sin(x * 0.45 + y * 0.3) + Math.sin(y * 0.6 - x * 0.2) + Math.sin((x + y) * 0.25)
      rect(c, x, y, 0.5, 0.5, v > 1.2 ? '#C58BFF' : v > 0.3 ? '#9B5BF0' : v > -0.7 ? '#7A38D6' : '#4B1F8F')
    }
  }
  const obsidian = (n: number): string => (n > 0.7 ? '#2B1646' : n < 0.3 ? '#0E0618' : '#190C2A')
  blocks(c, 0, 0, W, 4, 2, obsidian)
  blocks(c, 0, H - 4, W, 4, 2, obsidian)
  blocks(c, 0, 0, 5, H, 2, obsidian)
  blocks(c, W - 5, 0, 5, H, 2, obsidian)
  for (let index = 0; index < 14; index += 1) rect(c, 6 + Math.floor(noise(index, 3) * 36), 5 + Math.floor(noise(index, 5) * 26), 1, 1, '#F1D9FF')
}

const tnt: Paint = (c) => {
  rect(c, 0, 0, W, H, '#DB2D1F')
  for (let x = 0; x < W; x += 6) rect(c, x, 0, 1, H, '#B02012')
  rect(c, 0, 0, W, 2, '#F0553F')
  rect(c, 0, H - 2, W, 2, '#A01C10')
  rect(c, 0, 11, W, 14, '#E8E4DC')
  rect(c, 0, 11, W, 1, '#FFFFFF')
  rect(c, 0, 24, W, 1, '#B9B4AA')
  text(c, 'TNT', 13, 13, 2, '#1A1A1A')
}

const heart = ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....']

const hearts: Paint = (c) => {
  blocks(c, 0, 0, W, H, 4, (n) => (n > 0.5 ? '#202020' : '#1A1A1A'))
  for (let index = 0; index < 5; index += 1) {
    const full = index < 4
    pixels(c, heart, { X: full ? '#D62020' : '#3A1A1A' }, 1, 1 + index * 9, 6)
    if (full) rect(c, 3 + index * 9, 7, 2, 1, '#FF8A8A')
    pixels(c, heart, { X: full ? '#C4872A' : '#3A2E1A' }, 1, 1 + index * 9, 21)
    if (full) rect(c, 3 + index * 9, 22, 2, 1, '#F2C46A')
  }
}

const ender: Paint = (c) => {
  blocks(c, 0, 0, W, H, 4, (n) => (n > 0.8 ? '#120D1A' : '#0B0810'))
  for (const x of [11, 29]) {
    rect(c, x, 15, 8, 3, '#E079FA')
    rect(c, x + 1, 15, 6, 1, '#FBE0FF')
    rect(c, x, 18, 8, 1, '#8A2BE2')
  }
  for (let index = 0; index < 26; index += 1) rect(c, Math.floor(noise(index, 1) * W), Math.floor(noise(index, 2) * H), 1, 1, index % 3 === 0 ? '#B24CF0' : '#8A2BE2')
}

const sword: Paint = (c) => {
  const bands = ['#0F1D26', '#122733', '#16313F', '#1A3A4A']
  bands.forEach((color, index) => rect(c, 0, index * 9, W, 9, color))
  for (let index = 0; index < 22; index += 1) {
    rect(c, 15 + index, 23 - index, 3, 2, index % 5 === 0 ? '#CFFFF7' : '#4AEDD9')
    rect(c, 17 + index, 24 - index, 1, 2, '#1D8F82')
  }
  for (let index = 0; index < 9; index += 1) rect(c, 9 + index, 18 + index, 2, 2, '#A8A8B8')
  for (let index = 1; index < 7; index += 1) rect(c, 14 - index, 24 + index, 2, 2, '#6B4A2B')
  rect(c, 6, 31, 3, 3, '#D4B24A')
}

const night: Paint = (c) => {
  const sky = ['#070B1E', '#0B1230', '#101A40', '#16234F', '#1C2C5C']
  sky.forEach((color, index) => rect(c, 0, index * 5, W, 5, color))
  rect(c, 34, 4, 7, 7, '#F4F1D0')
  rect(c, 36, 6, 2, 2, '#D7D2A8')
  rect(c, 39, 8, 1, 1, '#D7D2A8')
  for (let index = 0; index < 30; index += 1) rect(c, Math.floor(noise(index, 1) * W), Math.floor(noise(index, 2) * 22), 1, 1, index % 4 === 0 ? '#FFFFFF' : '#AEBBFF')
  rect(c, 0, 26, W, 3, '#1F4A25')
  blocks(c, 0, 29, W, 7, 2, (n) => (n > 0.7 ? '#4A4A4A' : '#2E2418'))
  rect(c, 10, 15, 3, 11, '#14210F')
  blocks(c, 6, 8, 11, 8, 3, () => '#183018')
}

const nether: Paint = (c) => {
  blocks(c, 0, 0, W, H, 3, (n) => (n > 0.7 ? '#8F3A3A' : n < 0.3 ? '#5E2222' : '#7A2E2E'))
  for (const x of [8, 31]) {
    for (let y = 0; y < H; y += 1) rect(c, x + (noise(x, y) > 0.7 ? 1 : 0), y, 3, 1, noise(x, y + 40) > 0.5 ? '#FF6A00' : '#FFB000')
    rect(c, x - 2, 0, 1, H, '#C4400A')
    rect(c, x + 4, 0, 1, H, '#C4400A')
  }
  blocks(c, 18, 24, 9, 6, 3, (n) => (n > 0.5 ? '#FFD36B' : '#E0A93C'))
}

const crosshair: Paint = (c) => {
  rect(c, 0, 0, W, H, '#0F1923')
  for (let x = -H; x < W; x += 8) for (let y = 0; y < H; y += 1) rect(c, x + y, y, 2, 1, '#162532')
  disc(c, 24, 18, 11, 12, '#1F3A4D')
  rect(c, 9, 17, 10, 2, '#ECE8E1')
  rect(c, 29, 17, 10, 2, '#ECE8E1')
  rect(c, 23, 4, 2, 10, '#ECE8E1')
  rect(c, 23, 22, 2, 10, '#ECE8E1')
  rect(c, 23, 17, 2, 2, '#FF4655')
}

const spike: Paint = (c) => {
  rect(c, 0, 0, W, H, '#0F1923')
  disc(c, 24, 18, 13, 13.5, '#FF4655')
  disc(c, 24, 18, 9, 9.5, '#7A2430')
  rect(c, 20, 10, 8, 16, '#2B2B31')
  rect(c, 19, 8, 10, 4, '#FF4655')
  rect(c, 22, 26, 4, 3, '#3A3A42')
  rect(c, 22, 15, 1, 1, '#ECE8E1')
  rect(c, 25, 15, 1, 1, '#ECE8E1')
  rect(c, 23, 19, 2, 2, '#FF4655')
}

const ace: Paint = (c) => {
  rect(c, 0, 0, W, H, '#0F1923')
  for (let index = 0; index < 5; index += 1) {
    rect(c, 6 + index * 8, 8, 6, 6, '#FF4655')
    rect(c, 6 + index * 8, 8, 6, 1, '#FF8A94')
  }
  text(c, 'ACE', 13, 19, 2, '#ECE8E1')
}

const logo: Paint = (c) => {
  rect(c, 0, 0, W, H, '#FF4655')
  c.fillStyle = '#0F1923'
  c.beginPath()
  c.moveTo(6, 7)
  c.lineTo(15, 7)
  c.lineTo(24, 23)
  c.lineTo(33, 7)
  c.lineTo(42, 7)
  c.lineTo(28, 30)
  c.lineTo(20, 30)
  c.closePath()
  c.fill()
  c.fillStyle = '#FF4655'
  c.beginPath()
  c.moveTo(30, 5)
  c.lineTo(44, 5)
  c.lineTo(44, 18)
  c.closePath()
  c.fill()
}

const site: Paint = (c) => {
  rect(c, 0, 0, W, H, '#0F1923')
  pixels(c, ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], { '#': '#ECE8E1' }, 3, 16, 7)
  for (const [x, y, dx, dy] of [[3, 3, 1, 1], [44, 3, -1, 1], [3, 32, 1, -1], [44, 32, -1, -1]] as const) {
    rect(c, dx > 0 ? x : x - 5, y, 6, 1, '#FF4655')
    rect(c, x, dy > 0 ? y : y - 5, 1, 6, '#FF4655')
  }
}

const radar: Paint = (c) => {
  rect(c, 0, 0, W, H, '#0F1923')
  for (const radius of [5, 10, 15]) disc(c, 24, 18, radius, radius + 0.5, '#1F3A4D')
  rect(c, 3, 18, 42, 0.5, '#1F3A4D')
  rect(c, 24, 3, 0.5, 30, '#1F3A4D')
  for (let y = 0; y < H; y += 0.5) {
    for (let x = 0; x < W; x += 0.5) {
      const angle = Math.atan2(y - 18, x - 24)
      const distance = Math.hypot(x - 24, y - 18)
      if (distance < 16 && angle > -1.4 && angle < -0.4) rect(c, x, y, 0.5, 0.5, `rgba(255,70,85,${0.08 + ((angle + 1.4) / 1) * 0.3})`)
    }
  }
  rect(c, 30, 10, 2, 2, '#FF4655')
  rect(c, 17, 22, 2, 2, '#FF4655')
}

const bars: Paint = (c) => {
  const top = ['#C0C0C0', '#C0C000', '#00C0C0', '#00C000', '#C000C0', '#C00000', '#0000C0']
  const middle = ['#0000C0', '#131313', '#C000C0', '#131313', '#00C0C0', '#131313', '#C0C0C0']
  top.forEach((color, index) => rect(c, half((index * W) / 7), 0, half(((index + 1) * W) / 7) - half((index * W) / 7), 24, color))
  middle.forEach((color, index) => rect(c, half((index * W) / 7), 24, half(((index + 1) * W) / 7) - half((index * W) / 7), 4, color))
  rect(c, 0, 28, 7, 8, '#00214C')
  rect(c, 7, 28, 7, 8, '#FFFFFF')
  rect(c, 14, 28, 7, 8, '#32006A')
  rect(c, 21, 28, W - 21, 8, '#101010')
}

const noSignal: Paint = (c) => {
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const grey = Math.floor(noise(x, y) * 190 + 30)
      rect(c, x, y, 1, 1, `rgb(${grey},${grey},${grey})`)
    }
  }
  rect(c, 0, 8, W, 20, '#000000')
  text(c, 'NO', 18.5, 10, 1.5, '#FFFFFF')
  text(c, 'SIGNAL', 7, 19, 1.5, '#F2C4CF')
}

const retro: Paint = (c) => {
  const sky = ['#17131B', '#241A2B', '#3A2038', '#55284A', '#7A3358', '#A24366']
  sky.forEach((color, index) => rect(c, 0, index * 3.5, W, 3.5, color))
  for (let y = 6; y < 21; y += 0.5) {
    if (y > 14 && Math.floor(y) % 3 === 0) continue
    const half = Math.sqrt(Math.max(0, 81 - (y - 15) ** 2))
    rect(c, 24 - half, y, half * 2, 0.5, y < 12 ? '#F2C4CF' : '#F7A8B8')
  }
  rect(c, 0, 21, W, 15, '#120D17')
  for (let index = 0; index < 7; index += 1) rect(c, 0, 21 + index * index * 0.45, W, 0.5, '#F2C4CF')
  for (let line = -9; line <= 9; line += 1) {
    for (let y = 21; y < H; y += 0.5) rect(c, 24 + line * (0.9 + (y - 21) * 0.42), y, 0.5, 0.5, '#C99AA6')
  }
}

const rain: Paint = (c) => {
  rect(c, 0, 0, W, H, '#0B0A0B')
  for (let x = 0; x < W; x += 2) {
    const head = Math.floor(noise(x, 7) * H)
    const length = 7 + Math.floor(noise(x, 9) * 12)
    for (let step = 0; step < length; step += 1) rect(c, x, (head - step + H * 2) % H, 1.5, 1.5, step === 0 ? '#FFF1F4' : `rgba(242,196,207,${(1 - step / length) * 0.9})`)
  }
}

const terminal: Paint = (c) => {
  rect(c, 0, 0, W, H, '#17131B')
  for (let y = 5; y < H; y += 2) rect(c, 0, y, W, 0.5, '#1D1823')
  rect(c, 0, 0, W, 5, '#2A2230')
  rect(c, 2, 2, 1, 1, '#F2C4CF')
  rect(c, 5, 2, 1, 1, '#C99AA6')
  rect(c, 8, 2, 1, 1, '#8A8284')
  text(c, '> HI', 9, 9, 2, '#F2C4CF')
  text(c, 'NOLLY_', 1, 21, 2, '#E9E4E5')
}

const paints: Readonly<Record<ChannelId, Paint>> = {
  nolly,
  trans: stripes(['#5BCEFA', '#F5A9B8', '#FFFFFF', '#F5A9B8', '#5BCEFA']),
  nonbinary: stripes(['#FFF433', '#FFFFFF', '#9B59D0', '#2D2D2D']),
  agender: stripes(['#000000', '#B9B9B9', '#FFFFFF', '#B8F483', '#FFFFFF', '#B9B9B9', '#000000']),
  apogender: stripes(['#447D4B', '#A9F57A', '#000000', '#A9F57A', '#447D4B']),
  aroace: stripes(['#E28C00', '#ECCD00', '#FFFFFF', '#62AEDC', '#203856']),
  pride: stripes(['#E40303', '#FF8C00', '#FFED00', '#008026', '#004DFF', '#750787']),
  progress,
  bi: stripes(['#D60270', '#9B4F96', '#0038A8'], [2, 1, 2]),
  pan: stripes(['#FF218C', '#FFD800', '#21B1FF']),
  lesbian: stripes(['#D52D00', '#EF7627', '#FF9A56', '#FFFFFF', '#D362A4', '#B55690', '#A30262']),
  mlm: stripes(['#078D70', '#26CEAA', '#98E8C1', '#FFFFFF', '#7BADE2', '#5049CC', '#3D1A78']),
  genderfluid: stripes(['#FF75A2', '#FFFFFF', '#BE18D6', '#000000', '#333EBD']),
  genderqueer: stripes(['#B57EDC', '#FFFFFF', '#4A8123']),
  ace: stripes(['#000000', '#A3A3A3', '#FFFFFF', '#800080']),
  aro: stripes(['#3DA542', '#A7D379', '#FFFFFF', '#A9A9A9', '#000000']),
  neutrois: stripes(['#FFFFFF', '#1F9F00', '#000000']),
  bigender: stripes(['#C479A2', '#EDA5CD', '#D5C7E8', '#FFFFFF', '#D5C7E8', '#9AC7E8', '#6CA6CD']),
  demigirl: stripes(['#7F7F7F', '#C4C4C4', '#FDADC8', '#FFFFFF', '#FDADC8', '#C4C4C4', '#7F7F7F']),
  demiboy: stripes(['#7F7F7F', '#C4C4C4', '#9DD7EA', '#FFFFFF', '#9DD7EA', '#C4C4C4', '#7F7F7F']),
  androgyne: stripes(['#FE007F', '#9832FF', '#00B8E7']),
  omni: stripes(['#FE9ACE', '#FF53BF', '#200044', '#6760FE', '#8EA6FF']),
  poly: stripes(['#F714BA', '#01D66A', '#1594F6']),
  intersex,
  'mc-creeper': creeper,
  'mc-surface': surface,
  'mc-diamond': diamond,
  'mc-portal': portal,
  'mc-tnt': tnt,
  'mc-hearts': hearts,
  'mc-ender': ender,
  'mc-sword': sword,
  'mc-night': night,
  'mc-nether': nether,
  'val-crosshair': crosshair,
  'val-spike': spike,
  'val-ace': ace,
  'val-logo': logo,
  'val-site': site,
  'val-radar': radar,
  'tv-bars': bars,
  'tv-nosignal': noSignal,
  'tv-grid': retro,
  'tv-rain': rain,
  'tv-terminal': terminal
}

export function buildScreens(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = screenWidth
  canvas.height = screenHeight * channelIds.length
  const context = canvas.getContext('2d')
  if (context === null) throw new Error('2d canvas is unavailable')
  context.imageSmoothingEnabled = false
  channelIds.forEach((id, index) => {
    context.save()
    context.translate(0, index * screenHeight)
    context.scale(screenScale, screenScale)
    context.beginPath()
    context.rect(0, 0, W, H)
    context.clip()
    paints[id](context)
    context.restore()
  })
  return canvas
}