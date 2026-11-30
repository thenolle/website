type State = 'sending' | 'sent' | 'invalid' | 'rate' | 'unavailable'

function show(form: HTMLFormElement, state: State): void {
  const status = form.querySelector<HTMLElement>('[data-status]')
  if (status === null) return
  status.dataset['state'] = state
  status.textContent = status.dataset[state] ?? ''
}

function failure(value: unknown): State {
  return value === 'invalid' || value === 'rate' ? value : 'unavailable'
}

async function send(form: HTMLFormElement): Promise<void> {
  const data = new FormData(form)
  const text = (key: string): string => {
    const value = data.get(key)
    return typeof value === 'string' ? value : ''
  }
  const payload = { name: text('name'), reply: text('reply'), message: text('message'), website: text('website') }
  if (payload.message.trim().length < 5) {
    show(form, 'invalid')
    form.querySelector<HTMLTextAreaElement>('textarea')?.focus()
    return
  }
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')
  if (button !== null) button.disabled = true
  show(form, 'sending')
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'same-origin'
    })
    if (response.ok) {
      form.reset()
      show(form, 'sent')
    } else {
      const body: unknown = await response.json().catch(() => null)
      show(form, failure(typeof body === 'object' && body !== null && 'error' in body ? body.error : undefined))
    }
  } catch {
    show(form, 'unavailable')
  } finally {
    if (button !== null) button.disabled = false
  }
}

export function installContact(): void {
  document.addEventListener('submit', (event) => {
    const form = event.target
    if (!(form instanceof HTMLFormElement) || !form.hasAttribute('data-contact-form')) return
    event.preventDefault()
    void send(form)
  })
}