import type { Grid } from './grid.ts'

export const ramp = ' .:-=+*#%@'

export function buildAtlas(grid: Grid): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = ramp.length * grid.gw
  canvas.height = grid.gh
  const context = canvas.getContext('2d')
  if (context === null) throw new Error('2d canvas is unavailable')
  context.clearRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#ffffff'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.font = `600 ${grid.fontPx}px "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace`
  for (let index = 0; index < ramp.length; index += 1) context.fillText(ramp[index] ?? ' ', index * grid.gw + grid.gw / 2, grid.gh / 2 + grid.fontPx * 0.04)
  return canvas
}