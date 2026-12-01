type Sort = 'best' | 'latest' | 'stars' | 'commits' | 'name'

const num = (value: string | undefined): number => Number(value ?? 0) || 0

const order: Readonly<Record<Sort, (a: HTMLElement, b: HTMLElement) => number>> = {
  best: (a, b) => num(a.dataset['rank']) - num(b.dataset['rank']),
  latest: (a, b) => num(b.dataset['pushed']) - num(a.dataset['pushed']),
  stars: (a, b) => num(b.dataset['stars']) - num(a.dataset['stars']) || num(b.dataset['pushed']) - num(a.dataset['pushed']),
  commits: (a, b) => num(b.dataset['commits']) - num(a.dataset['commits']) || num(b.dataset['pushed']) - num(a.dataset['pushed']),
  name: (a, b) => (a.dataset['name'] ?? '').localeCompare(b.dataset['name'] ?? '')
}

const sorts = Object.keys(order) as Sort[]

export function installProjects(): void {
  const root = document.querySelector<HTMLElement>('[data-projects]')
  if (root === null) return
  const list = root.querySelector<HTMLElement>('[data-list]')
  if (list === null) return
  const projectList = list
  const cards = [...projectList.children].filter((child): child is HTMLElement => child instanceof HTMLElement)
  const search = root.querySelector<HTMLInputElement>('[data-search]')
  const select = root.querySelector<HTMLSelectElement>('[data-sort]')
  const count = root.querySelector<HTMLElement>('[data-count]')
  const empty = root.querySelector<HTMLElement>('[data-empty]')
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-chip]')]
  const template = root.dataset['showing'] ?? '{shown} / {total}'
  let language = ''

  function apply(): void {
    const words = (search?.value ?? '').toLowerCase().split(/\s+/).filter((word) => word !== '')
    const sort = sorts.find((candidate) => candidate === select?.value) ?? 'best'
    const sorted = [...cards].sort(order[sort])
    let shown = 0
    for (const card of sorted) {
      const match = (language === '' || card.dataset['lang'] === language) && words.every((word) => (card.dataset['text'] ?? '').includes(word))
      card.hidden = !match
      if (match) shown += 1
    }
    projectList.append(...sorted)
    projectList.toggleAttribute('data-wide', sort === 'best' && words.length === 0 && language === '')
    if (count !== null) count.textContent = template.replace('{shown}', String(shown)).replace('{total}', String(cards.length))
    if (empty !== null) empty.hidden = shown > 0
    for (const chip of chips) chip.setAttribute('aria-pressed', String((chip.dataset['chip'] ?? '') === language))
  }

  function choose(name: string): void {
    language = language === name ? '' : name
    apply()
  }

  search?.addEventListener('input', apply)
  select?.addEventListener('change', apply)
  root.addEventListener('click', (event) => {
    const chip = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-chip]') : null
    if (chip !== null) choose(chip.dataset['chip'] ?? '')
  })
  document.addEventListener('keydown', (event) => {
    const target = event.target
    const typing = target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
    if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault()
      search?.focus()
    } else if (event.key === 'Escape' && target === search && search !== null) {
      search.value = ''
      apply()
    }
  })
  document.addEventListener('nolly:language', (event) => {
    if (event instanceof CustomEvent && typeof event.detail === 'string') {
      language = event.detail
      apply()
    }
  })
  apply()
}