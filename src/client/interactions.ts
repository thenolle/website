import { relativeTime } from '../stats/relative.ts'

const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches

function progress(): void {
  let queued = false
  const update = (): void => {
    queued = false
    const room = document.documentElement.scrollHeight - window.innerHeight
    document.documentElement.style.setProperty('--progress', room > 0 ? String(Math.min(1, window.scrollY / room)) : '0')
  }
  window.addEventListener('scroll', () => {
    if (queued) return
    queued = true
    requestAnimationFrame(update)
  }, { passive: true })
  update()
}

function reveal(): void {
  if (reduced() || typeof IntersectionObserver === 'undefined') return
  const targets = [...document.querySelectorAll<HTMLElement>('.section__head, .section__body > *')].filter((element) => element.getBoundingClientRect().top > window.innerHeight)
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('is-in')
        observer.unobserve(entry.target)
      }
    },
    { rootMargin: '0px 0px -8% 0px' }
  )
  targets.forEach((element, index) => {
    element.classList.add('reveal')
    element.style.setProperty('--delay', `${(index % 4) * 70}ms`)
    observer.observe(element)
  })
  setTimeout(() => targets.forEach((element) => element.classList.add('is-in')), 4000)
}

function spotlight(): void {
  document.addEventListener('pointermove', (event) => {
    const card = event.target instanceof Element ? event.target.closest<HTMLElement>('.project, .stats__totals .panel, .chart') : null
    if (card === null) return
    const rect = card.getBoundingClientRect()
    card.style.setProperty('--mx', `${event.clientX - rect.left}px`)
    card.style.setProperty('--my', `${event.clientY - rect.top}px`)
  }, { passive: true })
}

function liveTimes(): void {
  const update = (): void => {
    if (document.hidden) return
    for (const element of document.querySelectorAll<HTMLElement>('[data-ago]')) {
      const then = Date.parse(element.dataset['ago'] ?? '')
      if (!Number.isNaN(then)) element.textContent = relativeTime(then, Date.now(), document.documentElement.lang || 'en')
    }
  }
  setInterval(update, 30_000)
  document.addEventListener('visibilitychange', update)
}

export function installInteractions(): void {
  progress()
  reveal()
  spotlight()
  liveTimes()
}