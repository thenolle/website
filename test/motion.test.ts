import { describe, expect, test } from 'bun:test'
import { createMotion, drag, restPitch, step, tap, type Input } from '../src/ascii/motion.ts'

const idle: Input = { dragging: false, hover: false, hx: 0, hy: 0, reduced: false }

describe('motion', () => {
  test('turns slower while facing the screen than from behind', () => {
    const front = createMotion(false)
    front.yaw = 0
    step(front, 0.016, idle)
    const back = createMotion(false)
    back.yaw = 3
    step(back, 0.016, idle)
    expect(front.yaw).toBeGreaterThan(0)
    expect(front.yaw).toBeLessThan(back.yaw - 3)
  })

  test('reduced motion keeps the pose and asks for no more frames', () => {
    const motion = createMotion(true)
    const yaw = motion.yaw
    let more = true
    for (let index = 0; index < 120; index += 1) more = step(motion, 0.016, { ...idle, reduced: true })
    expect(motion.yaw).toBe(yaw)
    expect(more).toBe(false)
  })

  test('dragging turns the model and clamps the pitch', () => {
    const motion = createMotion(false)
    drag(motion, 100, 0, 0.016)
    expect(motion.yaw).toBeGreaterThan(0.5)
    drag(motion, 0, 100000, 0.016)
    expect(motion.pitch).toBeLessThanOrEqual(1)
    drag(motion, 0, -100000, 0.016)
    expect(motion.pitch).toBeGreaterThanOrEqual(-1)
  })

  test('inertia fades out', () => {
    const motion = createMotion(true)
    motion.velYaw = 2
    for (let index = 0; index < 20; index += 1) step(motion, 0.05, { ...idle, reduced: true })
    expect(Math.abs(motion.velYaw)).toBeLessThan(0.2)
  })

  test('a tap flashes the screen, changes the channel and settles', () => {
    const motion = createMotion(false)
    tap(motion)
    expect(motion.pulse).toBe(1)
    expect(motion.channel).toBe(1)
    for (let index = 0; index < 20; index += 1) step(motion, 0.05, idle)
    expect(motion.pulse).toBe(0)
  })

  test('hover tilts toward the pointer and returns to rest', () => {
    const motion = createMotion(false)
    for (let index = 0; index < 60; index += 1) step(motion, 0.016, { ...idle, hover: true, hx: 1, hy: 1 })
    expect(motion.pitch).toBeGreaterThan(restPitch)
    expect(motion.offYaw).toBeGreaterThan(0.1)
    for (let index = 0; index < 200; index += 1) step(motion, 0.016, idle)
    expect(Math.abs(motion.offYaw)).toBeLessThan(0.01)
  })

  test('yaw stays within one turn', () => {
    const motion = createMotion(false)
    motion.yaw = 10
    step(motion, 0.016, idle)
    expect(motion.yaw).toBeGreaterThanOrEqual(-Math.PI)
    expect(motion.yaw).toBeLessThanOrEqual(Math.PI)
  })
})