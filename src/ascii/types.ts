import type { Grid } from './grid.ts'

export type Kind = 'webgpu' | 'webgl2'

export interface FrameState {
  readonly yaw: number
  readonly pitch: number
  readonly pulse: number
  readonly channel: number
  readonly time: number
}

export interface Renderer {
  readonly kind: Kind
  readonly canvas: HTMLCanvasElement
  configure(grid: Grid, atlas: HTMLCanvasElement): void
  render(frame: FrameState): void
  destroy(): void
}