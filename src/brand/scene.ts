import { columns, homePose } from '../ascii/motion.ts'
import { hex, Raster } from './raster.ts'
import { tvCells } from './tv.ts'

type V3 = readonly [number, number, number]

export interface Cell {
  readonly tint: V3
  readonly luma: number
  readonly ground?: boolean
}

const rose: V3 = [0.949, 0.769, 0.812]

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))
const mix = (a: number, b: number, t: number): number => a + (b - a) * t
const fract = (value: number): number => value - Math.floor(value)
const smoothstep = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const norm = (a: V3): V3 => scale(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1))

function noise(x: number, y: number): number {
  let h = Math.imul(Math.floor(x) | 0, 374761393) ^ Math.imul(Math.floor(y) | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

function sdBox(p: V3, b: V3): number {
  const q0 = Math.abs(p[0]) - b[0]
  const q1 = Math.abs(p[1]) - b[1]
  const q2 = Math.abs(p[2]) - b[2]
  return Math.hypot(Math.max(q0, 0), Math.max(q1, 0), Math.max(q2, 0)) + Math.min(Math.max(q0, q1, q2), 0)
}

const sdRound = (p: V3, b: V3, r: number): number => sdBox(p, [b[0] - r, b[1] - r, b[2] - r]) - r

function sdCylZ(p: V3, r: number, h: number): number {
  const dx = Math.hypot(p[0], p[1]) - r
  const dy = Math.abs(p[2]) - h
  return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0))
}

function slab(p: V3, c: V3, angle: number, h: V3): number {
  const q = sub(p, c)
  const co = Math.cos(angle)
  const si = Math.sin(angle)
  return sdBox([co * q[0] - si * q[1], si * q[0] + co * q[1], q[2]], h)
}

const dials = (p: V3): number => Math.min(sdCylZ(sub(p, [0.86, 0.26, 0.64]), 0.075, 0.035), sdCylZ(sub(p, [0.86, -0.02, 0.64]), 0.075, 0.035))
const led = (p: V3): number => Math.hypot(...sub(p, [0.86, -0.4, 0.65])) - 0.035

function map(p: V3): number {
  let d = sdRound(sub(p, [0, 0, 0.25]), [1, 0.78, 0.38], 0.07)
  d = Math.min(d, sdRound(sub(p, [0, -0.03, -0.5]), [0.82, 0.66, 0.6], 0.09))
  d = Math.max(d, -sdBox(sub(p, [0, 0.03, 0.66]), [0.72, 0.52, 0.1]))
  d = Math.min(d, sdRound(sub(p, [0, -0.86, 0.15]), [0.78, 0.08, 0.5], 0.03))
  d = Math.min(d, sdRound(sub(p, [0, 0.7, -0.35]), [0.22, 0.07, 0.2], 0.03))
  d = Math.min(d, slab(p, [-0.28, 0.98, -0.4], 0.45, [0.5, 0.016, 0.03]))
  d = Math.min(d, slab(p, [0.3, 0.97, -0.4], -0.4, [0.45, 0.016, 0.03]))
  d = Math.min(d, sdRound(sub(p, [-1.08, 0.3, 0.2]), [0.1, 0.14, 0.15], 0.025))
  d = Math.min(d, sdRound(sub(p, [-1.08, -0.08, 0.2]), [0.1, 0.14, 0.15], 0.025))
  return Math.min(d, dials(p), led(p))
}

function normalAt(p: V3): V3 {
  const a = 0.0012
  const b = -0.0012
  const taps: readonly V3[] = [[a, b, b], [b, b, a], [b, a, b], [a, a, a]]
  let sum: V3 = [0, 0, 0]
  for (const tap of taps) sum = add(sum, scale(tap, map(add(p, tap))))
  return norm(sum)
}

function softShadow(origin: V3, direction: V3): number {
  let result = 1
  let t = 0.03
  for (let step = 0; step < 20; step += 1) {
    const h = map(add(origin, scale(direction, t)))
    result = Math.min(result, (8 * h) / t)
    t += clamp(h, 0.02, 0.25)
    if (result < 0.02 || t > 3) break
  }
  return clamp(result, 0, 1)
}

function windowDist(x: number, y: number): number {
  const qx = Math.abs(x) - (0.72 - 0.09)
  const qy = Math.abs(y - 0.03) - (0.52 - 0.09)
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 0.09
}

export type Art = readonly (readonly V3[])[]

export function artFrom(rows: readonly (readonly string[])[]): Art {
  return rows.map((row) =>
    row.map((color): V3 => {
      const pixel = hex(color)
      return [pixel[0] / 255, pixel[1] / 255, pixel[2] / 255]
    })
  )
}

export const nollyArt: Art = artFrom(tvCells())

function screenAt(art: Art, wx: number, wy: number): V3 {
  const column = Math.floor(clamp(wx, 0, 0.999) * (art[0]?.length ?? 1))
  const row = Math.floor((1 - clamp(wy, 0, 0.999)) * art.length)
  return art[row]?.[column] ?? [0, 0, 0]
}

const brightness = (c: V3): number => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]

function averageScreen(art: Art): V3 {
  const points: readonly (readonly [number, number])[] = [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75], [0.5, 0.5]]
  return scale(points.reduce<V3>((sum, [x, y]) => add(sum, screenAt(art, x, y)), [0, 0, 0]), 0.2)
}

export interface SceneOptions {
  readonly art?: Art
  readonly time?: number
}

export function createShader(options: SceneOptions = {}): (uvx: number, uvy: number) => Cell | undefined {
  const art = options.art ?? nollyArt
  const time = options.time ?? 1.3
  const c = columns(homePose())
  const m: readonly [V3, V3, V3] = [
    [c[0] ?? 1, c[1] ?? 0, c[2] ?? 0],
    [c[3] ?? 0, c[4] ?? 1, c[5] ?? 0],
    [c[6] ?? 0, c[7] ?? 0, c[8] ?? 1]
  ]
  const toModel = (v: V3): V3 => [dot(m[0], v), dot(m[1], v), dot(m[2], v)]
  const light1 = toModel(norm([0.55, 0.8, 0.6]))
  const light2 = toModel(norm([-0.8, -0.1, 0.45]))
  const origin: V3 = [0, 0, 4.4]
  const average = averageScreen(art)

  return (uvx, uvy) => {
    const world = norm([uvx * 0.36, uvy * 0.36, -1])
    const ro = toModel(origin)
    const rd = toModel(world)
    let t = 0
    let hit = false
    for (let step = 0; step < 80; step += 1) {
      const d = map(add(ro, scale(rd, t)))
      if (d < 0.0015) {
        hit = true
        break
      }
      t += d * 0.92
      if (t > 9) break
    }
    if (!hit) {
      if (world[1] < -0.001) {
        const floor = add(origin, scale(world, (-1.02 - origin[1]) / world[1]))
        const r = Math.hypot(floor[0] * 0.85, floor[2])
        const density = (1 - smoothstep(0.2, 1.6, r)) * 0.32
        if (density > 0.07) return { tint: [0.55, 0.5, 0.58], luma: density, ground: true }
      }
      return undefined
    }
    const p = add(ro, scale(rd, t))
    const n = normalAt(p)
    const shadow = softShadow(add(p, scale(n, 0.02)), light1)
    const occlusion = clamp(map(add(p, scale(n, 0.14))) / 0.14, 0, 1)
    const half = norm(sub(light1, rd))
    const spec = Math.max(dot(n, half), 0) ** 28 * shadow
    const rim = (1 - Math.max(dot(n, scale(rd, -1)), 0)) ** 3
    let luma = 0.12 + 0.6 * Math.max(dot(n, light1), 0) * shadow + 0.18 * Math.max(dot(n, light2), 0) + 0.22 * rim + 0.4 * spec
    luma *= 0.55 + 0.45 * occlusion
    let tint: V3 = [mix(0.66, rose[0], rim * 0.55), mix(0.62, rose[1], rim * 0.55), mix(0.68, rose[2], rim * 0.55)]
    if (n[2] > 0.9 && p[2] > 0.54 && p[2] < 0.7) {
      const wd = windowDist(p[0], p[1])
      if (p[2] < 0.585) {
        if (wd < 0) {
          const sx = (p[0] / 0.72) * 0.5 + 0.5
          const sy = ((p[1] - 0.03) / 0.52) * 0.5 + 0.5
          const cx = (sx - 0.5) * 2
          const cy = (sy - 0.5) * 2
          const wx = sx + cx * (cx * cx + cy * cy) * 0.03
          const wy = sy + cy * (cx * cx + cy * cy) * 0.03
          let rgb = screenAt(art, wx, wy)
          const band = smoothstep(0, 0.12, Math.abs(wy - fract(time * 0.16)))
          rgb = scale(rgb, (0.78 + 0.22 * band) * (1 - 0.3 * (cx * cx + cy * cy)))
          const streak = (1 - smoothstep(0, 0.06, Math.abs(cx * 0.7 + cy - 0.55))) * 0.2
          const grain = (noise(wx * 40, wy * 40) - 0.5) * 0.03
          rgb = [rgb[0] + streak + grain, rgb[1] + streak + grain, rgb[2] + streak + grain]
          luma = clamp(0.2 + 0.8 * brightness(rgb), 0.12, 1)
          tint = [clamp(rgb[0] * 1.1, 0.2, 1), clamp(rgb[1] * 1.1, 0.2, 1), clamp(rgb[2] * 1.1, 0.2, 1)]
        } else {
          luma = 0.1
          tint = [0.3, 0.28, 0.32]
        }
      } else if (dials(p) < 0.012) {
        tint = rose
        luma = Math.max(luma, 0.55)
      } else if (led(p) < 0.012) {
        tint = rose
        luma = 1
      } else {
        if (p[0] < -0.74 && Math.abs(p[1]) < 0.6) luma *= 0.6 + 0.4 * (fract(p[1] * 16) >= 0.5 ? 1 : 0)
        const glow = Math.exp(-Math.max(wd, 0) * 7)
        tint = [mix(tint[0], average[0], glow * 0.5), mix(tint[1], average[1], glow * 0.5), mix(tint[2], average[2], glow * 0.5)]
        luma += glow * 0.3 * brightness(average)
      }
    }
    return { tint: [clamp(tint[0], 0, 1), clamp(tint[1], 0, 1), clamp(tint[2], 0, 1)], luma: clamp(luma, 0.1, 1) }
  }
}

export function renderScene(cols: number, rows: number, aspect: number, options: SceneOptions = {}): (Cell | undefined)[] {
  const shade = createShader(options)
  const cells: (Cell | undefined)[] = []
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) cells.push(shade((((x + 0.5) / cols) * 2 - 1) * aspect, 1 - ((y + 0.5) / rows) * 2))
  }
  return cells
}

export function renderTv(size: number, samples: number, zoom: number, options: SceneOptions = {}): Raster {
  const shade = createShader(options)
  const raster = new Raster(size, size)
  const total = samples * samples
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let red = 0
      let green = 0
      let blue = 0
      let alpha = 0
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const u = (((x + (sx + 0.5) / samples) / size) * 2 - 1) / zoom
          const v = (1 - ((y + (sy + 0.5) / samples) / size) * 2) / zoom + 0.04
          const cell = shade(u, v)
          if (cell === undefined) continue
          const weight = cell.ground === true ? cell.luma * 0.9 : 1
          const lit = (value: number): number => (cell.ground === true ? 0.05 : clamp(value * (0.2 + 1.05 * cell.luma), 0, 1))
          red += lit(cell.tint[0]) * weight
          green += lit(cell.tint[1]) * weight
          blue += lit(cell.tint[2]) * weight
          alpha += weight
        }
      }
      if (alpha > 0) raster.set(x, y, [Math.round((red / alpha) * 255), Math.round((green / alpha) * 255), Math.round((blue / alpha) * 255), Math.round((alpha / total) * 255)])
    }
  }
  return raster
}