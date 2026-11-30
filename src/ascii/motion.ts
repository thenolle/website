export interface Motion {
  yaw: number
  pitch: number
  velYaw: number
  velPitch: number
  offYaw: number
  pulse: number
  channel: number
}

export interface Input {
  dragging: boolean
  hover: boolean
  hx: number
  hy: number
  reduced: boolean
}

export const restPitch = 0.14
const autoSpeed = 0.5

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function createMotion(reduced: boolean): Motion {
  return { yaw: reduced ? -0.45 : 0.5, pitch: restPitch, velYaw: 0, velPitch: 0, offYaw: 0, pulse: 0, channel: 0 }
}

export function drag(motion: Motion, dx: number, dy: number, dt: number): void {
  const yaw = dx * 0.011
  const pitch = dy * 0.009
  motion.yaw += yaw
  motion.pitch = clamp(motion.pitch + pitch, -1, 1)
  if (dt > 0) {
    motion.velYaw = clamp(yaw / dt, -8, 8)
    motion.velPitch = clamp(pitch / dt, -8, 8)
  }
}

export function tap(motion: Motion): void {
  motion.pulse = 1
  motion.channel += 1
}

export function step(motion: Motion, dt: number, input: Input): boolean {
  const delta = Math.min(Math.max(dt, 0), 0.05)
  const hovering = input.hover && !input.dragging
  const targetPitch = restPitch + (hovering ? input.hy * 0.16 : 0)
  const targetOffset = hovering ? input.hx * 0.3 : 0
  if (!input.dragging) {
    motion.yaw += motion.velYaw * delta
    motion.pitch += motion.velPitch * delta
    const decay = Math.exp(-delta * 2.6)
    motion.velYaw *= decay
    motion.velPitch *= decay
    if (!input.reduced) {
      const front = 0.5 + 0.5 * Math.cos(motion.yaw)
      motion.yaw += autoSpeed * (1 - 0.7 * front) * delta
    }
    motion.pitch += (targetPitch - motion.pitch) * (1 - Math.exp(-delta * 2.2))
  }
  motion.offYaw += (targetOffset - motion.offYaw) * (1 - Math.exp(-delta * 4))
  motion.pulse = Math.max(0, motion.pulse - delta * 1.8)
  motion.pitch = clamp(motion.pitch, -1, 1)
  motion.yaw -= Math.PI * 2 * Math.floor((motion.yaw + Math.PI) / (Math.PI * 2))
  return (
    !input.reduced ||
    input.dragging ||
    motion.pulse > 0 ||
    Math.abs(motion.velYaw) > 0.01 ||
    Math.abs(motion.velPitch) > 0.01 ||
    Math.abs(targetPitch - motion.pitch) > 0.002 ||
    Math.abs(targetOffset - motion.offYaw) > 0.002
  )
}