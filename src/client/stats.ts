import { bars, languageBars } from '../stats/ascii.ts'

const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches
const ease = (t: number): number => 1 - (1 - t) ** 3

function parse<T>(value: string | undefined, fallback: T): T {
  try {
    return JSON.parse(value ?? '') as T
  } catch {
    return fallback
  }
}

function scramble(final: string, progress: number): string {
  const glyphs = '0123456789#%@'
  let out = ''
  for (let index = 0; index < final.length; index += 1) {
    const character = final[index] ?? ''
    out += /\d/.test(character) && index / final.length >= progress ? (glyphs[Math.floor(Math.random() * glyphs.length)] ?? '0') : character
  }
  return out
}

export function installStats(): void {
  const root = document.querySelector<HTMLElement>('[data-stats]')
  const chart = root?.querySelector<HTMLElement>('[data-bars]')
  const langs = root?.querySelector<HTMLElement>('[data-langs]')
  const readout = root?.querySelector<HTMLElement>('[data-readout]')
  if (root === null || root === undefined || chart === null || chart === undefined || langs === null || langs === undefined) return

  const all = parse<number[]>(root.dataset['weeks'], [])
  const labels = parse<string[]>(root.dataset['labels'], [])
  const languages = parse<{ name: string; percent: number }[]>(root.dataset['languages'], [])
  const weekTemplate = root.dataset['week'] ?? '{date}'
  const commitsTemplate = root.dataset['commitsLabel'] ?? '{count}'
  const hint = readout?.textContent ?? ''
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-range]')]
  let range = all.length
  let cursor: number | undefined
  let selected: number | undefined
  let progress = 1

  const visible = (): number[] => all.slice(-range)
  const offset = (): number => all.length - range

  function draw(): void {
    const eased = ease(progress)
    chart?.replaceChildren(document.createTextNode(bars(visible(), { rows: 8, progress: eased, cursor })))
    langs?.replaceChildren(document.createTextNode(languageBars(languages, eased, selected)))
    if (readout === null || readout === undefined) return
    const value = cursor === undefined ? undefined : visible()[cursor]
    readout.textContent =
      cursor === undefined || value === undefined
        ? hint
        : `${weekTemplate.replace('{date}', labels[offset() + cursor] ?? '')} · ${commitsTemplate.replace('{count}', String(value))}`
  }

  let frame = 0
  function play(duration: number): void {
    cancelAnimationFrame(frame)
    if (reduced()) {
      progress = 1
      draw()
      return
    }
    const started = performance.now()
    const step = (now: number): void => {
      progress = Math.min(1, (now - started) / duration)
      draw()
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    progress = 0
    frame = requestAnimationFrame(step)
  }

  function countUp(): void {
    for (const element of root?.querySelectorAll<HTMLElement>('[data-count]') ?? []) {
      const final = element.textContent ?? ''
      if (reduced()) continue
      const started = performance.now()
      const step = (now: number): void => {
        const p = Math.min(1, (now - started) / 1100)
        element.textContent = p < 1 ? scramble(final, ease(p)) : final
        if (p < 1) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    }
  }

  const indexAt = (clientX: number): number | undefined => {
    const rect = chart.getBoundingClientRect()
    const count = visible().length
    const index = Math.floor(((clientX - rect.left) / rect.width) * count)
    return index >= 0 && index < count ? index : undefined
  }

  chart.addEventListener('pointermove', (event) => {
    cursor = indexAt(event.clientX)
    draw()
  })
  chart.addEventListener('pointerdown', (event) => {
    cursor = indexAt(event.clientX)
    draw()
  })
  chart.addEventListener('pointerleave', () => {
    cursor = undefined
    draw()
  })
  chart.addEventListener('keydown', (event) => {
    const count = visible().length
    if (event.key === 'ArrowRight') cursor = Math.min(count - 1, (cursor ?? -1) + 1)
    else if (event.key === 'ArrowLeft') cursor = Math.max(0, (cursor ?? count) - 1)
    else if (event.key === 'Home') cursor = 0
    else if (event.key === 'End') cursor = count - 1
    else if (event.key === 'Escape') cursor = undefined
    else return
    event.preventDefault()
    draw()
  })
  chart.addEventListener('blur', () => {
    cursor = undefined
    draw()
  })

  for (const button of buttons) {
    button.addEventListener('click', () => {
      range = Math.min(all.length, Number(button.dataset['range']) || all.length)
      cursor = undefined
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button))
      play(600)
    })
  }

  const rowAt = (clientY: number): number | undefined => {
    const rect = langs.getBoundingClientRect()
    const row = Math.floor(((clientY - rect.top) / rect.height) * languages.length)
    return row >= 0 && row < languages.length ? row : undefined
  }
  const filter = (row: number | undefined): void => {
    const name = row === undefined ? undefined : languages[row]?.name
    if (name === undefined || name === 'Other') return
    document.dispatchEvent(new CustomEvent('nolly:language', { detail: name }))
    document.getElementById('projects')?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' })
  }
  langs.addEventListener('pointermove', (event) => {
    selected = rowAt(event.clientY)
    draw()
  })
  langs.addEventListener('pointerleave', () => {
    selected = undefined
    draw()
  })
  langs.addEventListener('click', (event) => filter(rowAt(event.clientY)))
  langs.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') selected = Math.min(languages.length - 1, (selected ?? -1) + 1)
    else if (event.key === 'ArrowUp') selected = Math.max(0, (selected ?? languages.length) - 1)
    else if (event.key === 'Enter') return filter(selected)
    else return
    event.preventDefault()
    draw()
  })

  if (typeof IntersectionObserver === 'undefined') return
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return
    observer.disconnect()
    play(1100)
    countUp()
  }, { threshold: 0.25 })
  observer.observe(root)
}