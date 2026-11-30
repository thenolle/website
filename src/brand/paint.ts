import { hex, type Pixel, type Raster } from './raster.ts'
import { iconSprite } from './tv.ts'

export function drawSprite(raster: Raster, left: number, top: number, unit: number, pixelFor: (color: string, row: number, column: number) => Pixel = (color) => hex(color)): void {
  iconSprite().forEach((cells, row) => cells.forEach((color, column) => {
    if (color !== undefined) raster.rect(left + column * unit, top + row * unit, unit, unit, pixelFor(color, row, column))
  }))
}