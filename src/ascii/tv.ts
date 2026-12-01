import { buildAtlas } from './atlas.ts'
import { channelIds } from './channels.ts'
import { gridFor, type Grid } from './grid.ts'
import { createMotion, dragBy, releaseDrag, resetView, step, switchChannel, viewColumns, type Input } from './motion.ts'
import { buildScreens } from './screens.ts'
import { paint, snapshotName } from './snapshot.ts'
import type { FrameState, Kind, Renderer } from './types.ts'
import { createWebGl } from './webgl.ts'
import { createWebGpu } from './webgpu.ts'

export interface TvOptions {
  readonly label: string
  readonly channelWord: string
  readonly channels: readonly string[]
  readonly saved: string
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
  const count = channelIds.length
  const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)')
  const motion = createMotion(reducedQuery.matches)
  const input: Input = { dragging: false, hover: false, px: 0, py: 0, reduced: reducedQuery.matches }
  const failed = new Set<Kind>()
  const stage = host.parentElement
  const channelLabel = stage?.querySelector<HTMLElement>('[data-tv="channel"]') ?? null
  const controls = stage?.querySelector<HTMLElement>('[data-tv="controls"]') ?? null
  const freeButton = controls?.querySelector<HTMLElement>('[data-tv="free"]') ?? null
  let renderer: Renderer | undefined
  let grid: Grid | undefined
  let disposed = false
  let visible = true
  let free = false
  let raf = 0
  let last = 0
  let clock = 0
  let layoutQueued = false
  let pointerId = -1
  let started = { x: 0, y: 0, time: 0 }
  let previous = { x: 0, y: 0, time: 0 }
  const index = (): number => ((motion.channel % count) + count) % count

  function announce(): void {
    if (channelLabel === null) return
    channelLabel.textContent = `${options.channelWord} ${String(index() + 1).padStart(2, '0')} · ${options.channels[index()] ?? ''}`
  }

  let notice = 0
  function say(message: string): void {
    if (channelLabel === null) return
    channelLabel.textContent = message
    window.clearTimeout(notice)
    notice = window.setTimeout(announce, 2200)
  }

  /** Photographs the television as it is right now, then shares or saves the picture. */
  async function snap(): Promise<void> {
    if (renderer === undefined || grid === undefined) return
    renderer.render(frame())
    const number = String(index() + 1).padStart(2, '0')
    const name = options.channels[index()] ?? ''
    const picture = paint(renderer.canvas, {
      channelNumber: number,
      channelName: name,
      site: location.hostname,
      date: new Intl.DateTimeFormat(document.documentElement.lang || 'en', { dateStyle: 'medium' }).format(Date.now())
    })
    host.classList.remove('is-flash')
    void host.offsetWidth
    host.classList.add('is-flash')
    const blob = await new Promise<Blob | null>((resolve) => picture.toBlob(resolve, 'image/png'))
    if (blob === null) return
    const file = new File([blob], snapshotName(number, name), { type: 'image/png' })
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: options.label, text: `${name} · ${location.hostname}` })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = file.name
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    say(options.saved)
  }

  function frame(): FrameState {
    return { columns: viewColumns(motion, input.reduced, clock), pulse: motion.pulse, channel: index(), time: clock }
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

  function change(delta: number): void {
    switchChannel(motion, delta)
    announce()
    ensure()
  }

  function setFree(value: boolean): void {
    free = value
    renderer?.canvas.classList.toggle('is-free', free)
    freeButton?.setAttribute('aria-pressed', String(free))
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
    if (controls !== null) controls.hidden = false
    setFree(free)
    announce()
    canvas.addEventListener('contextmenu', (event) => event.preventDefault())
    canvas.addEventListener('pointerdown', (event) => {
      if (input.dragging) return
      if (event.pointerType === 'mouse' && event.button !== 0) return
      pointerId = event.pointerId
      canvas.setPointerCapture(event.pointerId)
      input.dragging = true
      input.hover = false
      motion.wx = 0
      motion.wy = 0
      started = { x: event.clientX, y: event.clientY, time: event.timeStamp }
      previous = started
      ensure()
    })
    canvas.addEventListener('pointermove', (event) => {
      if (input.dragging) {
        if (event.pointerId !== pointerId) return
        dragBy(motion, event.clientX - previous.x, event.clientY - previous.y, (event.timeStamp - previous.time) / 1000)
        previous = { x: event.clientX, y: event.clientY, time: event.timeStamp }
      } else if (event.pointerType === 'mouse') {
        const rect = canvas.getBoundingClientRect()
        input.hover = true
        input.px = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1))
        input.py = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1))
      }
      ensure()
    })
    const release = (event: PointerEvent, cancelled: boolean): void => {
      if (!input.dragging || event.pointerId !== pointerId) return
      input.dragging = false
      pointerId = -1
      releaseDrag(motion, event.timeStamp - previous.time)
      const moved = Math.hypot(event.clientX - started.x, event.clientY - started.y)
      if (!cancelled && moved < 6 && event.timeStamp - started.time < 300) change(1)
      ensure()
    }
    canvas.addEventListener('pointerup', (event) => release(event, false))
    canvas.addEventListener('pointercancel', (event) => release(event, true))
    canvas.addEventListener('pointerleave', () => {
      input.hover = false
      ensure()
    })
    canvas.addEventListener('keydown', (event) => {
      const actions: Readonly<Record<string, () => void>> = {
        ArrowLeft: () => dragBy(motion, -16, 0, 0),
        ArrowRight: () => dragBy(motion, 16, 0, 0),
        ArrowUp: () => dragBy(motion, 0, -16, 0),
        ArrowDown: () => dragBy(motion, 0, 16, 0),
        Enter: () => change(1),
        ' ': () => change(1),
        PageDown: () => change(1),
        PageUp: () => change(-1),
        p: () => void snap(),
        Home: () => resetView(motion),
        Escape: () => resetView(motion)
      }
      const action = actions[event.key]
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
    if (controls !== null) controls.hidden = true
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
        candidate.setScreens(buildScreens(), count)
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

  const onStageClick = (event: Event): void => {
    const button = (event.target as Element | null)?.closest<HTMLElement>('[data-tv]')
    switch (button?.dataset['tv']) {
      case 'prev':
        change(-1)
        break
      case 'next':
        change(1)
        break
      case 'reset':
        resetView(motion)
        ensure()
        break
      case 'free':
        setFree(!free)
        break
      case 'snap':
        void snap()
        break
      default:
        break
    }
  }

  stage?.addEventListener('click', onStageClick)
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
    stage?.removeEventListener('click', onStageClick)
    resizeObserver.disconnect()
    intersection.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
    drop()
  }
}