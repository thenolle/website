import { channelIds, type ChannelId } from './channels.ts'
import { screenHeight, screenWidth } from './constants.ts'

type Paint = (context: CanvasRenderingContext2D, width: number, height: number) => void

function stripes(colors: readonly string[], weights?: readonly number[]): Paint {
  return (context, width, height) => {
    const parts = colors.map((_, index) => weights?.[index] ?? 1)
    const total = parts.reduce((sum, part) => sum + part, 0)
    let y = 0
    colors.forEach((color, index) => {
      const size = (height * (parts[index] ?? 1)) / total
      context.fillStyle = color
      context.fillRect(0, Math.round(y), width, Math.round(y + size) - Math.round(y))
      y += size
    })
  }
}

function noise(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}

function sprite(context: CanvasRenderingContext2D, rows: readonly string[], colors: Readonly<Record<string, string>>, unit: number, ox: number, oy: number): void {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const color = colors[row[x] ?? '.']
      if (color === undefined) continue
      context.fillStyle = color
      context.fillRect(ox + x * unit, oy + y * unit, unit, unit)
    }
  })
}

function blocks(context: CanvasRenderingContext2D, width: number, height: number, unit: number, pick: (n: number) => string): void {
  for (let y = 0; y < height; y += unit) {
    for (let x = 0; x < width; x += unit) {
      context.fillStyle = pick(noise(x, y))
      context.fillRect(x, y, unit, unit)
    }
  }
}

const creeper: Paint = (context, width, height) => {
  blocks(context, width, height, 4, (n) => (n > 0.66 ? '#6DBE5A' : n < 0.28 ? '#3F8A33' : '#56A446'))
  sprite(context, [
    '........',
    '........',
    '.XX..XX.',
    '.XX..XX.',
    '...XX...',
    '..XXXX..',
    '..XXXX..',
    '..X..X..'
  ], { X: '#0B1A09' }, 4, (width - 32) / 2, 2)
}

const surface: Paint = (context, width, height) => {
  const bands = ['#7FBDEB', '#92C8F0', '#A6D3F4', '#BCDFF8']
  bands.forEach((color, index) => {
    context.fillStyle = color
    context.fillRect(0, index * 6, width, 6)
  })
  context.fillStyle = '#FFE066'
  context.fillRect(34, 3, 6, 6)
  context.fillStyle = '#5FAE4B'
  context.fillRect(0, 24, width, 4)
  blocks(context, width, 8, 4, (n) => (n > 0.7 ? '#7F7F7F' : n < 0.3 ? '#6E4A27' : '#8B5A2B'))
  context.save()
  context.translate(0, 28)
  blocks(context, width, 8, 4, (n) => (n > 0.7 ? '#7F7F7F' : n < 0.3 ? '#6E4A27' : '#8B5A2B'))
  context.restore()
  context.fillStyle = '#6B4A2B'
  context.fillRect(10, 16, 2, 8)
  context.fillStyle = '#2F7D32'
  context.fillRect(6, 8, 10, 8)
}

const diamond: Paint = (context, width, height) => {
  blocks(context, width, height, 4, (n) => (n > 0.6 ? '#858585' : n < 0.3 ? '#6B6B6B' : '#7A7A7A'))
  sprite(context, [
    '....LLLLLL....',
    '..LLLXXXXXXL..',
    '.LLXXXXXXXXXD.',
    'LLXXXXXXXXXXXD',
    '.XXXXXXXXXXXD.',
    '..XXXXXXXXXD..',
    '...XXXXXXXD...',
    '....XXXXXD....',
    '.....XXXD.....',
    '......XD......'
  ], { L: '#CFFFF7', X: '#4AEDD9', D: '#1D8F82' }, 3, 3, 3)
}

const portal: Paint = (context, width, height) => {
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      const v = Math.sin(x * 0.5 + y * 0.3) + Math.sin(y * 0.7 - x * 0.2)
      context.fillStyle = v > 0.7 ? '#9B5BF0' : v > -0.3 ? '#7A38D6' : '#4B1F8F'
      context.fillRect(x, y, 2, 2)
    }
  }
  context.fillStyle = '#140B26'
  context.fillRect(0, 0, width, 4)
  context.fillRect(0, height - 4, width, 4)
  context.fillRect(0, 0, 6, height)
  context.fillRect(width - 6, 0, 6, height)
}

const crosshair: Paint = (context, width, height) => {
  context.fillStyle = '#0F1923'
  context.fillRect(0, 0, width, height)
  context.fillStyle = '#162532'
  for (let x = -height; x < width; x += 8) {
    for (let y = 0; y < height; y += 1) context.fillRect(x + y, y, 3, 1)
  }
  context.fillStyle = '#FF4655'
  context.fillRect(9, 17, 10, 3)
  context.fillRect(29, 17, 10, 3)
  context.fillRect(23, 3, 3, 10)
  context.fillRect(23, 24, 3, 10)
  context.fillStyle = '#ECE8E1'
  context.fillRect(23, 17, 3, 3)
}

const spike: Paint = (context, width, height) => {
  context.fillStyle = '#0F1923'
  context.fillRect(0, 0, width, height)
  context.fillStyle = '#2B2B31'
  context.fillRect(15, 9, 18, 21)
  context.fillStyle = '#FF4655'
  context.fillRect(15, 5, 18, 6)
  context.fillRect(15, 27, 18, 3)
  context.fillStyle = '#ECE8E1'
  for (let index = 0; index < 3; index += 1) context.fillRect(19 + index * 4, 18, 2, 2)
}

const ace: Paint = (context, width, height) => {
  context.fillStyle = '#0F1923'
  context.fillRect(0, 0, width, height)
  context.fillStyle = '#FF4655'
  for (let index = 0; index < 5; index += 1) context.fillRect(6 + index * 8, 12, 6, 6)
  context.fillStyle = '#ECE8E1'
  context.fillRect(6, 24, 36, 2)
}

const nollyBars: readonly (readonly string[])[] = [
  ['#F8A9B8', '#F9B1BD', '#F9B5C0', '#F8C0CB', '#F7CDD6'],
  ['#F8C5A8', '#F8C5A8', '#FFFFFF', '#FFFFFF', '#F7CDB0'],
  ['#F8EAB6', '#F8EAB8', '#F8EDC0', '#F8EEC4', '#F8F0CC'],
  ['#C4F4BB', '#C8F5C0', '#D0F6CA', '#D4F7D0', '#D8F7D4'],
  ['#C3F2F7', '#C6F3F8', '#FFFFFF', '#FFFFFF', '#D8F8F8'],
  ['#ECC2F8', '#EEC9F8', '#F0D1F8', '#F0D6F8', '#F0DAF8']
]

const nolly: Paint = (context, width) => {
  const unit = 4
  const left = Math.floor((width - unit * 8) / 2)
  const top = 2
  context.fillStyle = '#17131B'
  context.fillRect(0, 0, width, screenHeight)
  context.fillStyle = '#7A7180'
  context.fillRect(left, top, unit * 8, unit * 7)
  context.fillStyle = '#5A535B'
  context.fillRect(left, top + unit * 7, unit * 8, unit)
  nollyBars.forEach((bar, column) =>
    bar.forEach((color, row) => {
      context.fillStyle = color
      context.fillRect(left + unit * (column + 1), top + unit * (row + 1), unit, unit)
    })
  )
}

const paints: Readonly<Record<ChannelId, Paint>> = {
  nolly: nolly,
  trans: stripes(['#5BCEFA', '#F5A9B8', '#FFFFFF', '#F5A9B8', '#5BCEFA']),
  nonbinary: stripes(['#FFF433', '#FFFFFF', '#9B59D0', '#2D2D2D']),
  agender: stripes(['#000000', '#B9B9B9', '#FFFFFF', '#B8F483', '#FFFFFF', '#B9B9B9', '#000000']),
  apogender: stripes(['#447D4B', '#A9F57A', '#000000', '#A9F57A', '#447D4B']),
  aroace: stripes(['#E28C00', '#ECCD00', '#FFFFFF', '#62AEDC', '#203856']),
  pride: stripes(['#E40303', '#FF8C00', '#FFED00', '#008026', '#004DFF', '#750787']),
  bi: stripes(['#D60270', '#9B4F96', '#0038A8'], [2, 1, 2]),
  pan: stripes(['#FF218C', '#FFD800', '#21B1FF']),
  lesbian: stripes(['#D52D00', '#EF7627', '#FF9A56', '#FFFFFF', '#D362A4', '#B55690', '#A30262']),
  genderfluid: stripes(['#FF75A2', '#FFFFFF', '#BE18D6', '#000000', '#333EBD']),
  ace: stripes(['#000000', '#A3A3A3', '#FFFFFF', '#800080']),
  aro: stripes(['#3DA542', '#A7D379', '#FFFFFF', '#A9A9A9', '#000000']),
  genderqueer: stripes(['#B57EDC', '#FFFFFF', '#4A8123']),
  'mc-creeper': creeper,
  'mc-surface': surface,
  'mc-diamond': diamond,
  'mc-portal': portal,
  'val-crosshair': crosshair,
  'val-spike': spike,
  'val-ace': ace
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
    context.beginPath()
    context.rect(0, 0, screenWidth, screenHeight)
    context.clip()
    paints[id](context, screenWidth, screenHeight)
    context.restore()
  })
  return canvas
}