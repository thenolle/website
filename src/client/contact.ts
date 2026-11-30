import { leadingZeroBits } from '../shared/pow.ts'

type State = 'sending' | 'sent' | 'invalid' | 'rate' | 'unavailable' | 'language' | 'personal' | 'spam' | 'blocked'
type Proof = { readonly token: string; readonly nonce: string; readonly readyAt: number }
type Reply = { readonly ok: boolean; readonly error: unknown }

const failures: readonly State[] = ['invalid', 'rate', 'language', 'personal', 'spam', 'blocked']
const proofs = new WeakMap<HTMLFormElement, Promise<Proof>>()

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

function show(form: HTMLFormElement, state: State): void {
  const status = form.querySelector<HTMLElement>('[data-status]')
  if (status === null) return
  status.dataset['state'] = state
  status.textContent = status.dataset[state] ?? ''
}

const failure = (value: unknown): State => failures.find((state) => state === value) ?? 'unavailable'

function isChallenge(value: unknown): value is { token: string; bits: number; wait: number } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'token' in value &&
    'bits' in value &&
    'wait' in value &&
    typeof value.token === 'string' &&
    typeof value.bits === 'number' &&
    typeof value.wait === 'number'
  )
}

async function solve(token: string, bits: number): Promise<string> {
  const encoder = new TextEncoder()
  const batch = 256
  for (let base = 0; ; base += batch) {
    const digests = await Promise.all(Array.from({ length: batch }, (_, index) => crypto.subtle.digest('SHA-256', encoder.encode(`${token}:${base + index}`))))
    for (const [index, digest] of digests.entries()) if (leadingZeroBits(new Uint8Array(digest)) >= bits) return String(base + index)
  }
}

async function prepare(): Promise<Proof> {
  const response = await fetch('/api/contact/challenge', { credentials: 'same-origin', cache: 'no-store' })
  const data: unknown = await response.json()
  if (!response.ok || !isChallenge(data)) throw new Error('The challenge is unavailable')
  const started = performance.now()
  const nonce = await solve(data.token, data.bits)
  return { token: data.token, nonce, readyAt: started + data.wait + 300 }
}

function warm(form: HTMLFormElement): Promise<Proof> {
  let proof = proofs.get(form)
  if (proof === undefined) {
    proof = prepare()
    proof.catch(() => proofs.delete(form))
    proofs.set(form, proof)
  }
  return proof
}

async function reply(response: Response): Promise<Reply> {
  const body: unknown = await response.json().catch(() => null)
  return { ok: response.ok, error: typeof body === 'object' && body !== null && 'error' in body ? body.error : undefined }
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
    let result: Reply = { ok: false, error: 'challenge' }
    for (let attempt = 0; attempt < 2 && result.error === 'challenge'; attempt += 1) {
      const proof = await warm(form)
      const wait = proof.readyAt - performance.now()
      if (wait > 0) await sleep(wait)
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...payload, token: proof.token, nonce: proof.nonce }),
        credentials: 'same-origin'
      })
      proofs.delete(form)
      result = await reply(response)
    }
    if (result.ok) {
      form.reset()
      show(form, 'sent')
    } else {
      show(form, failure(result.error))
    }
  } catch {
    show(form, 'unavailable')
  } finally {
    if (button !== null) button.disabled = false
  }
}

export function installContact(): void {
  document.addEventListener('focusin', (event) => {
    const form = event.target instanceof Element ? event.target.closest('form[data-contact-form]') : null
    if (form instanceof HTMLFormElement) void warm(form).catch(() => undefined)
  })
  document.addEventListener('submit', (event) => {
    const form = event.target
    if (!(form instanceof HTMLFormElement) || !form.hasAttribute('data-contact-form')) return
    event.preventDefault()
    void send(form)
  })
}