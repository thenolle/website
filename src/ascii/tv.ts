import { buildAtlas } from './atlas.ts'
import { gridFor, type Grid } from './grid.ts'
import { createMotion, drag, step, tap, type Input } from './motion.ts'
import type { FrameState, Kind, Renderer } from './types.ts'
import { createWebGl } from './webgl.ts'
import { createWebGpu } from './webgpu.ts'

export interface TvOptions {
  readonly label: string
}

type Mode = 'auto' | 'webgpu' | 'webgl' | 'off'

function readMode(): Mode {
  const value = new URLSearchParams(location.search).get('ascii')
  return value === 'webgpu' || value === 'webgl' || value === 'off' ? value : 'auto'
}

async function fontReady(): Promise<void> {
  if (!('fonts' in document)) return
  try { await Promise.race([document.fonts.load('600 16px "JetBrains Mono"'), new Promise((resolve) => setTimeout(resolve, 1500))]) } catch { }
}

export function startTv(host: HTMLElement, options: TvOptions): () => void {
  const mode = readMode()
  if (mode === 'off') return () => undefined
  const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)')
  const motion = createMotion(reducedQuery.matches)
  const input: Input = { dragging: false, hover: false, hx: 0, hy: 0, reduced: reducedQuery.matches }
  const failed = new Set<Kind>()
  let renderer: Renderer | undefined
  let grid: Grid | undefined
  let disposed = false
  let visible = true
  let raf = 0
  let last = 0
  let clock = 0
  let layoutQueued = false
  let pointerId = -1
  let started = { x: 0, y: 0, time: 0 }
  let previous = { x: 0, y: 0, time: 0 }
  function frame(): FrameState {
    return { yaw: motion.yaw + motion.offYaw, pitch: motion.pitch, pulse: motion.pulse, channel: motion.channel, time: clock }
  }
  function tick(now: number): void {
    raf = 0
    if (disposed || renderer === undefined || grid === undefined) return
    const dt = last === 0 ? 0.016 : (now - last) / 1000
    last = now
    input.reduced = reducedQuery.matches
    const animating = step(motion, dt, input)
    if (!input.reduced) clock += Math.min(dt, 0.05)
    renderer.render(frame())
    if (animating && visible && !document.hidden) raf = requestAnimationFrame(tick)
    else last = 0
  }
  function ensure(): void {
    if (raf === 0 && !disposed && renderer !== undefined && grid !== undefined && visible && !document.hidden) {
      raf = requestAnimationFrame(tick)
    }
  }
  function layout(): void {
    layoutQueued = false
    if (disposed || renderer === undefined) return
    const rect = host.getBoundingClientRect()
    if (rect.width < 32 || rect.height < 32) return
    grid = gridFor(rect.width, rect.height, window.devicePixelRatio)
    renderer.configure(grid, buildAtlas(grid))
    renderer.canvas.style.width = `${grid.width / grid.dpr}px`
    renderer.canvas.style.height = `${grid.height / grid.dpr}px`
    renderer.render(frame())
    ensure()
  }
  function queueLayout(): void {
    if (layoutQueued) return
    layoutQueued = true
    requestAnimationFrame(layout)
  }
  function pointerPosition(event: PointerEvent, canvas: HTMLCanvasElement): void {
    const rect = canvas.getBoundingClientRect()
    input.hx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1))
    input.hy = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1))
  }
  function attach(next: Renderer): void {
    const canvas = next.canvas
    canvas.className = 'ascii-canvas'
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', options.label)
    canvas.tabIndex = 0
    host.append(canvas)
    host.classList.add('is-live')
    host.dataset['renderer'] = next.kind
    canvas.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return
      pointerId = event.pointerId
      canvas.setPointerCapture(event.pointerId)
      input.dragging = true
      input.hover = false
      motion.velYaw = 0
      motion.velPitch = 0
      started = { x: event.clientX, y: event.clientY, time: event.timeStamp }
      previous = started
      ensure()
    })
    canvas.addEventListener('pointermove', (event) => {
      if (input.dragging && event.pointerId === pointerId) {
        drag(motion, event.clientX - previous.x, event.clientY - previous.y, (event.timeStamp - previous.time) / 1000)
        previous = { x: event.clientX, y: event.clientY, time: event.timeStamp }
      } else if (event.pointerType === 'mouse') {
        input.hover = true
        pointerPosition(event, canvas)
      }
      ensure()
    })
    const release = (event: PointerEvent, cancelled: boolean): void => {
      if (!input.dragging || event.pointerId !== pointerId) return
      input.dragging = false
      pointerId = -1
      const moved = Math.hypot(event.clientX - started.x, event.clientY - started.y)
      if (!cancelled && moved < 8 && event.timeStamp - started.time < 400) tap(motion)
      ensure()
    }
    canvas.addEventListener('pointerup', (event) => release(event, false))
    canvas.addEventListener('pointercancel', (event) => release(event, true))
    canvas.addEventListener('pointerleave', () => {
      input.hover = false
      ensure()
    })
    canvas.addEventListener('keydown', (event) => {
      const keys: Readonly<Record<string, () => void>> = {
        ArrowLeft: () => void (motion.yaw -= 0.18),
        ArrowRight: () => void (motion.yaw += 0.18),
        ArrowUp: () => void (motion.pitch = Math.max(-1, motion.pitch - 0.12)),
        ArrowDown: () => void (motion.pitch = Math.min(1, motion.pitch + 0.12)),
        Enter: () => tap(motion),
        ' ': () => tap(motion)
      }
      const action = keys[event.key]
      if (action === undefined) return
      event.preventDefault()
      action()
      ensure()
    })
  }
  function drop(): void {
    const old = renderer
    renderer = undefined
    grid = undefined
    if (raf !== 0) cancelAnimationFrame(raf)
    raf = 0
    old?.canvas.remove()
    old?.destroy()
    host.classList.remove('is-live')
    delete host.dataset['renderer']
  }
  async function init(): Promise<void> {
    await fontReady()
    if (disposed) return
    const order: readonly Kind[] = mode === 'webgl' ? ['webgl2'] : mode === 'webgpu' ? ['webgpu'] : ['webgpu', 'webgl2']
    for (const kind of order) {
      if (failed.has(kind)) continue
      const canvas = document.createElement('canvas')
      try {
        const create = kind === 'webgpu' ? createWebGpu : createWebGl
        const candidate = await create(canvas, () => {
          failed.add(kind)
          drop()
          void init()
        })
        if (disposed) {
          candidate.destroy()
          return
        }
        renderer = candidate
        attach(candidate)
        layout()
        return
      } catch (error) {
        failed.add(kind)
        console.warn(`[ascii] ${kind} unavailable, trying the next option`, error)
      }
    }
  }
  const resizeObserver = new ResizeObserver(queueLayout)
  resizeObserver.observe(host)
  const intersection = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting)
    ensure()
  })
  intersection.observe(host)
  const onVisibility = (): void => ensure()
  document.addEventListener('visibilitychange', onVisibility)
  void init()
  return () => {
    disposed = true
    resizeObserver.disconnect()
    intersection.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
    drop()
  }
}