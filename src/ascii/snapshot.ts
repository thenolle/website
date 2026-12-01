export interface Postcard {
  readonly channelNumber: string
  readonly channelName: string
  readonly site: string
  readonly date: string
}

export interface PostcardSize {
  readonly scale: number
  readonly pad: number
  readonly foot: number
  readonly width: number
  readonly height: number
}

export function snapshotName(number: string, name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `nolly-tv-${number}${slug === '' ? '' : `-${slug}`}.png`
}

export function postcardSize(width: number, height: number): PostcardSize {
  const scale = Math.max(1, Math.round(1200 / Math.max(1, width)))
  const picture = { width: width * scale, height: height * scale }
  const pad = Math.round(picture.width * 0.05)
  const foot = Math.round(pad * 1.8)
  return { scale, pad, foot, width: picture.width + pad * 2, height: picture.height + pad + foot }
}

export function paint(source: HTMLCanvasElement, card: Postcard): HTMLCanvasElement {
  const size = postcardSize(source.width, source.height)
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  const context = canvas.getContext('2d')
  if (context === null) throw new Error('a 2d canvas is not available')
  context.fillStyle = '#0b0a0b'
  context.fillRect(0, 0, size.width, size.height)
  context.strokeStyle = '#2a2629'
  context.lineWidth = Math.max(2, size.scale)
  context.strokeRect(context.lineWidth / 2, context.lineWidth / 2, size.width - context.lineWidth, size.height - context.lineWidth)
  context.imageSmoothingEnabled = false
  context.drawImage(source, size.pad, size.pad, source.width * size.scale, source.height * size.scale)

  const text = Math.round(size.foot * 0.3)
  const middle = size.height - size.foot / 2
  context.font = `600 ${text}px "JetBrains Mono", ui-monospace, monospace`
  context.textBaseline = 'middle'
  context.textAlign = 'left'
  context.fillStyle = '#f2c4cf'
  context.fillText(`CH ${card.channelNumber} · ${card.channelName}`.toUpperCase(), size.pad, middle - text * 0.7)
  context.fillStyle = '#8a8284'
  context.fillText(card.date, size.pad, middle + text * 0.7)
  context.textAlign = 'right'
  context.fillStyle = '#f2c4cf'
  context.fillText(card.site, size.width - size.pad, middle)
  return canvas
}