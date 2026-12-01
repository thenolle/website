export interface Quat {
  x: number
  y: number
  z: number
  w: number
}

export interface Motion {
  q: Quat
  wx: number
  wy: number
  idle: number
  pulse: number
  channel: number
  hx: number
  hy: number
  target: Quat | undefined
}

export interface Input {
  dragging: boolean
  hover: boolean
  px: number
  py: number
  reduced: boolean
}

export const autoDelay = 3

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function axisX(a: number): Quat {
  return { x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) }
}

export function axisY(a: number): Quat {
  return { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }
}

export function mul(a: Quat, b: Quat): Quat {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z
  }
}

export function norm(q: Quat): Quat {
  const length = Math.hypot(q.x, q.y, q.z, q.w) || 1
  return { x: q.x / length, y: q.y / length, z: q.z / length, w: q.w / length }
}

function nlerp(a: Quat, b: Quat, amount: number): Quat {
  const sign = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0 ? -1 : 1
  return norm({
    x: a.x + (sign * b.x - a.x) * amount,
    y: a.y + (sign * b.y - a.y) * amount,
    z: a.z + (sign * b.z - a.z) * amount,
    w: a.w + (sign * b.w - a.w) * amount
  })
}

export function homePose(): Quat {
  return norm(mul(axisX(0.14), axisY(-0.5)))
}

export function front(q: Quat): number {
  return Math.max(0, 1 - 2 * (q.x * q.x + q.y * q.y))
}

export function columns(q: Quat): number[] {
  const { x, y, z, w } = q
  return [
    1 - 2 * (y * y + z * z),
    2 * (x * y + w * z),
    2 * (x * z - w * y),
    2 * (x * y - w * z),
    1 - 2 * (x * x + z * z),
    2 * (y * z + w * x),
    2 * (x * z + w * y),
    2 * (y * z - w * x),
    1 - 2 * (x * x + y * y)
  ]
}

export function viewColumns(motion: Motion, reduced: boolean, time = 0): number[] {
  if (reduced) return columns(motion.q)
  const nod = axisX(0.035 * Math.sin(time * 1.3))
  const sway = axisY(0.06 * Math.sin(time * 0.8) + 0.08 * motion.pulse * Math.sin(motion.pulse * 14))
  return columns(norm(mul(mul(mul(axisX(motion.hy * 0.12), axisY(motion.hx * 0.2)), mul(nod, sway)), motion.q)))
}

export function createMotion(reduced: boolean): Motion {
  return { q: homePose(), wx: 0, wy: 0, idle: reduced ? 0 : autoDelay, pulse: 0, channel: 0, hx: 0, hy: 0, target: undefined }
}

export function dragBy(motion: Motion, dx: number, dy: number, dt: number): void {
  const ay = dx * 0.011
  const ax = dy * 0.011
  motion.idle = 0
  motion.target = undefined
  motion.q = norm(mul(mul(axisX(ax), axisY(ay)), motion.q))
  if (dt > 0.001) {
    motion.wy = clamp(motion.wy + (ay / dt - motion.wy) * 0.45, -10, 10)
    motion.wx = clamp(motion.wx + (ax / dt - motion.wx) * 0.45, -10, 10)
  }
}


export function releaseDrag(motion: Motion, sinceLastMoveMs: number): void {
  if (sinceLastMoveMs > 90) {
    motion.wx = 0
    motion.wy = 0
  }
}

export function resetView(motion: Motion): void {
  motion.target = homePose()
  motion.wx = 0
  motion.wy = 0
  motion.idle = 0
}

export function switchChannel(motion: Motion, delta: number): void {
  motion.channel += delta
  motion.pulse = 1
}

export function step(motion: Motion, dt: number, input: Input): boolean {
  const delta = clamp(dt, 0, 0.05)
  const hovering = input.hover && !input.dragging && !input.reduced
  const ease = 1 - Math.exp(-delta * 4)
  motion.hx += ((hovering ? input.px : 0) - motion.hx) * ease
  motion.hy += ((hovering ? input.py : 0) - motion.hy) * ease
  motion.pulse = Math.max(0, motion.pulse - delta * 1.6)
  let busy = Math.abs(motion.hx) > 0.001 || Math.abs(motion.hy) > 0.001 || motion.pulse > 0
  if (input.dragging) {
    motion.idle = 0
    return true
  }
  motion.idle += delta
  if (motion.target !== undefined) {
    motion.q = nlerp(motion.q, motion.target, 1 - Math.exp(-delta * 7))
    const closeness = Math.abs(
      motion.q.x * motion.target.x + motion.q.y * motion.target.y + motion.q.z * motion.target.z + motion.q.w * motion.target.w
    )
    if (closeness > 0.99995) {
      motion.q = motion.target
      motion.target = undefined
    }
    return true
  }
  if (Math.abs(motion.wx) > 0.001 || Math.abs(motion.wy) > 0.001) {
    motion.q = norm(mul(mul(axisX(motion.wx * delta), axisY(motion.wy * delta)), motion.q))
    const decay = Math.exp(-delta * 2.2)
    motion.wx *= decay
    motion.wy *= decay
    busy = true
  }
  if (!input.reduced && motion.idle > autoDelay) {
    const spin = 0.4 * (1 - 0.65 * front(motion.q))
    motion.q = norm(mul(axisY(spin * delta), motion.q))
    busy = true
  }
  return busy || !input.reduced
}