export type Pixel = readonly [number, number, number, number]

export const clear: Pixel = [0, 0, 0, 0]
export const white: Pixel = [255, 255, 255, 255]

export function hex(color: string): Pixel {
  const value = Number.parseInt(color.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255, 255]
}

export function luminance(pixel: Pixel): number {
  return (0.299 * pixel[0] + 0.587 * pixel[1] + 0.114 * pixel[2]) / 255
}

export class Raster {
  readonly width: number
  readonly height: number
  readonly data: Uint8Array

  constructor(width: number, height: number) {
    this.width = width
    this.height = height
    this.data = new Uint8Array(width * height * 4)
  }

  set(x: number, y: number, pixel: Pixel): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return
    this.data.set(pixel, (y * this.width + x) * 4)
  }

  rect(x: number, y: number, width: number, height: number, pixel: Pixel): void {
    for (let row = Math.max(0, y); row < Math.min(this.height, y + height); row += 1) {
      for (let column = Math.max(0, x); column < Math.min(this.width, x + width); column += 1) {
        this.data.set(pixel, (row * this.width + column) * 4)
      }
    }
  }

  fill(pixel: Pixel): void {
    this.rect(0, 0, this.width, this.height, pixel)
  }
}