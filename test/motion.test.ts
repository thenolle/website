import { describe, expect, test } from 'bun:test'
import { autoDelay, axisY, columns, createMotion, dragBy, homePose, norm, releaseDrag, resetView, step, switchChannel, viewColumns, type Input } from '../src/ascii/motion.ts'

const idle: Input = { dragging: false, hover: false, px: 0, py: 0, reduced: false }
const still: Input = { ...idle, reduced: true }
const identity = { x: 0, y: 0, z: 0, w: 1 }

function forward(q: { x: number; y: number; z: number; w: number }): { x: number; y: number; z: number } {
  const c = columns(q)
  return { x: c[6] ?? 0, y: c[7] ?? 0, z: c[8] ?? 0 }
}

describe('motion', () => {
  test('the home pose is a unit quaternion that faces the viewer', () => {
    const q = homePose()
    expect(Math.hypot(q.x, q.y, q.z, q.w)).toBeCloseTo(1, 9)
    expect(forward(q).z).toBeGreaterThan(0.8)
  })

  test('dragging right turns the front toward +x, dragging down tilts it down', () => {
    const right = createMotion(true)
    right.q = identity
    dragBy(right, 50, 0, 0.016)
    expect(forward(right.q).x).toBeGreaterThan(0.3)

    const down = createMotion(true)
    down.q = identity
    dragBy(down, 0, 50, 0.016)
    expect(forward(down.q).y).toBeLessThan(-0.3)
  })

  test('the model can be turned completely over', () => {
    const motion = createMotion(true)
    motion.q = identity
    for (let index = 0; index < 12; index += 1) dragBy(motion, 0, Math.PI / 12 / 0.011, 0.016)
    expect(forward(motion.q).z).toBeLessThan(-0.95)
    const q = motion.q
    expect(Math.hypot(q.x, q.y, q.z, q.w)).toBeCloseTo(1, 9)
  })

  test('auto rotation waits for the idle delay', () => {
    const motion = createMotion(false)
    dragBy(motion, 10, 0, 0)
    const before = { ...motion.q }
    step(motion, 0.05, idle)
    expect(motion.q).toEqual(before)
    motion.idle = autoDelay + 1
    step(motion, 0.05, idle)
    expect(motion.q).not.toEqual(before)
  })

  test('it turns slower while facing the viewer than from behind', () => {
    const facing = createMotion(false)
    facing.q = identity
    facing.idle = 10
    step(facing, 0.05, idle)

    const behind = createMotion(false)
    behind.q = norm(axisY(Math.PI))
    behind.idle = 10
    step(behind, 0.05, idle)

    expect(Math.abs(forward(behind.q).x)).toBeGreaterThan(Math.abs(forward(facing.q).x) * 2)
  })

  test('reduced motion never auto-rotates and stops asking for frames', () => {
    const motion = createMotion(true)
    const before = { ...motion.q }
    let more = true
    for (let index = 0; index < 200; index += 1) more = step(motion, 0.016, still)
    expect(motion.q).toEqual(before)
    expect(more).toBe(false)
  })

  test('a fling fades out', () => {
    const motion = createMotion(true)
    motion.wy = 2
    for (let index = 0; index < 30; index += 1) step(motion, 0.05, still)
    expect(Math.abs(motion.wy)).toBeLessThan(0.2)
  })

  test('releasing after a pause cancels the fling', () => {
    const paused = createMotion(true)
    paused.wy = 5
    releaseDrag(paused, 200)
    expect(paused.wy).toBe(0)

    const moving = createMotion(true)
    moving.wy = 5
    releaseDrag(moving, 30)
    expect(moving.wy).toBe(5)
  })

  test('changing channel pulses the screen, and the pulse settles', () => {
    const motion = createMotion(true)
    switchChannel(motion, 1)
    expect(motion.channel).toBe(1)
    expect(motion.pulse).toBe(1)
    for (let index = 0; index < 20; index += 1) step(motion, 0.05, still)
    expect(motion.pulse).toBe(0)
  })

  test('reset eases back to the home pose', () => {
    const motion = createMotion(true)
    motion.q = norm(axisY(2))
    resetView(motion)
    for (let index = 0; index < 80; index += 1) step(motion, 0.05, still)
    const home = homePose()
    const dot = motion.q.x * home.x + motion.q.y * home.y + motion.q.z * home.z + motion.q.w * home.w
    expect(Math.abs(dot)).toBeGreaterThan(0.9999)
  })

  test('hover tilts the view without moving the model, and reduced motion ignores it', () => {
    const motion = createMotion(true)
    const before = { ...motion.q }
    for (let index = 0; index < 60; index += 1) step(motion, 0.016, { ...idle, hover: true, px: 1, py: 1 })
    expect(motion.hx).toBeGreaterThan(0.5)
    expect(motion.q).toEqual(before)
    expect(viewColumns(motion, false)[0]).not.toBe(columns(motion.q)[0])
    expect(viewColumns(motion, true)).toEqual(columns(motion.q))
  })
})