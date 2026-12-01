import { columns, homePose } from '../ascii/motion.ts'

type V3 = readonly [number, number, number]

interface Box {
  readonly center: V3
  readonly half: V3
  readonly angle: number
  readonly color: string
}

const boxes: readonly Box[] = [
  { center: [0, -0.03, -0.5], half: [0.82, 0.66, 0.6], angle: 0, color: '#7A7180' },
  { center: [0, -0.86, 0.15], half: [0.78, 0.08, 0.5], angle: 0, color: '#5A535B' },
  { center: [0, 0.7, -0.35], half: [0.22, 0.07, 0.2], angle: 0, color: '#6C6473' },
  { center: [-0.28, 0.98, -0.4], half: [0.5, 0.035, 0.05], angle: 0.45, color: '#B9AFC0' },
  { center: [0.3, 0.97, -0.4], half: [0.45, 0.035, 0.05], angle: -0.4, color: '#B9AFC0' },
  { center: [-1.08, 0.3, 0.2], half: [0.1, 0.14, 0.15], angle: 0, color: '#6E6574' },
  { center: [-1.08, -0.08, 0.2], half: [0.1, 0.14, 0.15], angle: 0, color: '#6E6574' },
  { center: [0, 0, 0.25], half: [1, 0.78, 0.38], angle: 0, color: '#8A8090' }
]

const bars = ['#F8A9B8', '#F8C5A8', '#F8EAB6', '#C4F4BB', '#C3F2F7', '#ECC2F8']
const rose = '#F2C4CF'
const view = 64
const camera = 4.4
const zoom = 1.1

const m = columns(homePose())
const toWorld = (p: V3): V3 => [
  (m[0] ?? 1) * p[0] + (m[3] ?? 0) * p[1] + (m[6] ?? 0) * p[2],
  (m[1] ?? 0) * p[0] + (m[4] ?? 1) * p[1] + (m[7] ?? 0) * p[2],
  (m[2] ?? 0) * p[0] + (m[5] ?? 0) * p[1] + (m[8] ?? 1) * p[2]
]
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = (a: V3): V3 => {
  const length = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / length, a[1] / length, a[2] / length]
}
const light1 = unit([0.55, 0.8, 0.6])
const light2 = unit([-0.8, -0.1, 0.45])

function project(world: V3): string {
  const depth = camera - world[2]
  const u = world[0] / depth / 0.36
  const v = world[1] / depth / 0.36
  return `${((((u * zoom + 1) / 2) * view)).toFixed(1)},${((((1 - (v - 0.04) * zoom) / 2) * view)).toFixed(1)}`
}

function shade(color: string, amount: number): string {
  const value = Number.parseInt(color.slice(1), 16)
  const channel = (shift: number): string => Math.max(0, Math.min(255, Math.round(((value >> shift) & 255) * amount))).toString(16).padStart(2, '0')
  return `#${channel(16)}${channel(8)}${channel(0)}`
}

const polygon = (points: readonly V3[], fill: string, opacity = 1): string => `<polygon points="${points.map((point) => project(toWorld(point))).join(' ')}" fill="${fill}"${opacity === 1 ? '' : ` opacity="${opacity}"`}/>`

function faces(box: Box): string[] {
  const cos = Math.cos(box.angle)
  const sin = Math.sin(box.angle)
  const spin = (local: V3): V3 => [cos * local[0] + sin * local[1], -sin * local[0] + cos * local[1], local[2]]
  const place = (local: V3): V3 => {
    const turned = spin(local)
    return [box.center[0] + turned[0], box.center[1] + turned[1], box.center[2] + turned[2]]
  }
  const out: string[] = []
  for (const axis of [0, 1, 2] as const) {
    for (const sign of [1, -1] as const) {
      const a = (axis + 1) % 3
      const b = (axis + 2) % 3
      const corner = (i: number, j: number): V3 => {
        const local: [number, number, number] = [0, 0, 0]
        local[axis] = sign * box.half[axis]!
        local[a] = i * box.half[a]!
        local[b] = j * box.half[b]!
        return local
      }
      const normalLocal: [number, number, number] = [0, 0, 0]
      normalLocal[axis] = sign
      const normal = unit(toWorld(spin(normalLocal)))
      const centre = toWorld(place(corner(0, 0)))
      if (dot(normal, [-centre[0], -centre[1], camera - centre[2]]) <= 0) continue
      const light = 0.3 + 0.7 * Math.max(0, dot(normal, light1)) + 0.2 * Math.max(0, dot(normal, light2))
      out.push(polygon([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)].map(place), shade(box.color, light)))
    }
  }
  return out
}

function disc(centre: V3, radius: number, fill: string): string {
  const points: V3[] = Array.from({ length: 12 }, (_, step) => {
    const angle = (step / 12) * Math.PI * 2
    return [centre[0] + radius * Math.cos(angle), centre[1] + radius * Math.sin(angle), centre[2]]
  })
  return polygon(points, fill)
}

export function faviconSvg(): string {
  const parts: string[] = []
  const shadow = Array.from({ length: 24 }, (_, step): string => {
    const angle = (step / 24) * Math.PI * 2
    return project([1.3 * Math.cos(angle), -1.02, 0.9 * Math.sin(angle)])
  })
  parts.push(`<polygon points="${shadow.join(' ')}" fill="#000" opacity=".3"/>`)

  const ordered = [...boxes].sort((a, b) => toWorld(a.center)[2] - toWorld(b.center)[2])
  for (const box of ordered) parts.push(...faces(box))

  const z = 0.64
  const left = -0.72
  parts.push(polygon([[-0.74, -0.51, z], [0.74, -0.51, z], [0.74, 0.57, z], [-0.74, 0.57, z]], '#17131B'))
  bars.forEach((color, index) => {
    const x0 = left + index * 0.24
    parts.push(polygon([[x0, -0.49, z], [x0 + 0.24, -0.49, z], [x0 + 0.24, 0.55, z], [x0, 0.55, z]], color))
  })
  for (const index of [1, 4]) {
    const x0 = left + index * 0.24
    parts.push(polygon([[x0, -0.2, z], [x0 + 0.24, -0.2, z], [x0 + 0.24, 0.28, z], [x0, 0.28, z]], '#FFFFFF'))
  }
  parts.push(polygon([[-0.72, 0.55, z], [-0.2, 0.55, z], [-0.45, -0.49, z], [-0.72, -0.49, z]], '#FFFFFF', 0.12))
  parts.push(disc([0.86, 0.26, z], 0.075, rose), disc([0.86, -0.02, z], 0.075, rose), disc([0.86, -0.4, z], 0.035, rose))

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${view} ${view}" shape-rendering="geometricPrecision"><title>Nolly</title>${parts.join('')}</svg>\n`
}