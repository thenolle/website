const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches

function decode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return ''
  }
}

function scrollToSection(id: string, smooth: boolean): boolean {
  const target = document.getElementById(id)
  if (target === null) return false
  target.scrollIntoView({ behavior: smooth && !reduced() ? 'smooth' : 'auto', block: 'start' })
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: true })
  return true
}

function cleanAddress(): string {
  const url = new URL(location.href)
  const shared = url.searchParams.get('s') ?? ''
  const id = decode(url.hash.slice(1)) || decode(shared)
  if (url.hash === '' && shared === '' && !url.searchParams.has('lang')) return ''
  url.searchParams.delete('lang')
  url.searchParams.delete('s')
  history.replaceState(history.state, '', url.pathname + url.search)
  return id
}

function announce(message: string): void {
  const live = document.getElementById('live')
  if (live !== null) live.textContent = message
}

async function share(button: HTMLElement): Promise<void> {
  const id = button.dataset['share'] ?? ''
  const link = `${location.origin}/?s=${encodeURIComponent(id)}`
  if ('share' in navigator && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title: document.title, url: link })
      return
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(link)
  } catch {
    window.prompt('', link)
    return
  }
  button.dataset['state'] = 'copied'
  announce(button.dataset['copied'] ?? '')
  setTimeout(() => delete button.dataset['state'], 2000)
}

function submitNatively(form: HTMLFormElement, submitter: HTMLElement | null): void {
  form.removeAttribute('data-language')
  if (submitter instanceof HTMLButtonElement) form.requestSubmit(submitter)
  else form.requestSubmit()
}

function installScrollSpy(): void {
  const strip = document.querySelector<HTMLElement>('.nav__links')
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.nav__links a[href^="#"]')]
  const entries = links.flatMap((link) => {
    const section = document.getElementById(decode(link.getAttribute('href')?.slice(1) ?? ''))
    return section === null ? [] : [{ link, section }]
  })
  if (strip === null || entries.length === 0) return
  let current: HTMLAnchorElement | undefined
  let queued = false
  const update = (): void => {
    queued = false
    const line = window.innerHeight * 0.35
    let found: HTMLAnchorElement | undefined
    for (const entry of entries) if (entry.section.getBoundingClientRect().top <= line) found = entry.link
    if (found === current) return
    current?.removeAttribute('aria-current')
    found?.setAttribute('aria-current', 'true')
    current = found
    if (found !== undefined && strip.scrollWidth > strip.clientWidth) {
      strip.scrollTo({ left: found.offsetLeft - (strip.clientWidth - found.offsetWidth) / 2, behavior: reduced() ? 'auto' : 'smooth' })
    }
  }
  window.addEventListener('scroll', () => {
    if (queued) return
    queued = true
    requestAnimationFrame(update)
  }, { passive: true })
  update()
}

function installMenu(): void {
  const toggle = document.querySelector<HTMLButtonElement>('.nav__toggle')
  const links = document.querySelector<HTMLElement>('.nav__links')
  if (toggle === null || links === null) return
  const wide = matchMedia('(min-width: 56rem)')
  const set = (open: boolean): void => {
    links.toggleAttribute('data-open', open)
    toggle.setAttribute('aria-expanded', String(open))
  }
  toggle.addEventListener('click', () => set(!links.hasAttribute('data-open')))
  links.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a') !== null) set(false)
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && links.hasAttribute('data-open')) {
      set(false)
      toggle.focus()
    }
  })
  document.addEventListener('pointerdown', (event) => {
    if (links.hasAttribute('data-open') && event.target instanceof Node && !links.contains(event.target) && !toggle.contains(event.target)) set(false)
  })
  wide.addEventListener('change', () => {
    if (wide.matches) set(false)
  })
}

export function installNavigation(): void {
  document.documentElement.classList.add('js')
  const landing = cleanAddress()
  if (landing !== '') requestAnimationFrame(() => scrollToSection(landing, false))
  window.addEventListener('hashchange', () => {
    const id = cleanAddress()
    if (id !== '') scrollToSection(id, false)
  })
  document.addEventListener('click', (event) => {
    const target = event.target as Element | null
    if (target === null) return
    const shareButton = target.closest<HTMLElement>('button[data-share]')
    if (shareButton !== null) {
      void share(shareButton)
      return
    }
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const anchor = target.closest<HTMLAnchorElement>('a[href^="#"]')
    if (anchor === null) return
    const id = decode(anchor.getAttribute('href')?.slice(1) ?? '')
    if (id !== '' && scrollToSection(id, true)) event.preventDefault()
  })
  document.addEventListener('submit', (event) => {
    const form = event.target
    if (!(form instanceof HTMLFormElement) || !form.hasAttribute('data-language')) return
    event.preventDefault()
    const submitter = event.submitter
    void fetch(form.action, { method: 'POST', body: new FormData(form, submitter), headers: { 'x-language-switch': '1' }, credentials: 'same-origin' }).then((response) => {
      if (response.ok) location.reload()
      else submitNatively(form, submitter)
    }).catch(() => submitNatively(form, submitter))
  })
  installScrollSpy()
  installMenu()
}