import { apple, standalone } from './platform.ts'

type State = 'unsupported' | 'install' | 'blocked' | 'off' | 'on' | 'working' | 'error'

export function keyFromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replaceAll('-', '+').replaceAll('_', '/')
  return Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')), (char) => char.charCodeAt(0))
}

const supported = (): boolean => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

function ready(): Promise<ServiceWorkerRegistration> {
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('The service worker is not ready')), 8000))
  ])
}

function show(root: HTMLElement, state: State): void {
  root.dataset['state'] = state
  const status = root.querySelector<HTMLElement>('[data-push-status]')
  const button = root.querySelector<HTMLButtonElement>('[data-push-toggle]')
  if (status !== null) status.textContent = status.dataset[state] ?? ''
  if (button === null) return
  button.hidden = state === 'unsupported' || state === 'install' || state === 'blocked'
  button.disabled = state === 'working'
  button.textContent = (state === 'on' ? button.dataset['disable'] : button.dataset['enable']) ?? ''
}

async function refresh(root: HTMLElement): Promise<void> {
  if (apple() && !standalone()) return show(root, 'install')
  if (!supported()) return show(root, 'unsupported')
  if (Notification.permission === 'denied') return show(root, 'blocked')
  try {
    const registration = await ready()
    show(root, (await registration.pushManager.getSubscription()) === null ? 'off' : 'on')
  } catch {
    show(root, 'unsupported')
  }
}

async function enable(root: HTMLElement): Promise<void> {
  show(root, 'working')
  try {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') return show(root, permission === 'denied' ? 'blocked' : 'off')
    const keyResponse = await fetch('/api/push/key', { credentials: 'same-origin' })
    if (!keyResponse.ok) return show(root, 'error')
    const { key } = (await keyResponse.json()) as { key: string }
    const registration = await ready()
    const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyFromBase64Url(key) })
    const saved = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ subscription: subscription.toJSON(), locale: document.documentElement.lang }),
      credentials: 'same-origin'
    })
    if (!saved.ok) {
      await subscription.unsubscribe().catch(() => false)
      return show(root, 'error')
    }
    show(root, 'on')
  } catch {
    show(root, 'error')
  }
}

async function disable(root: HTMLElement): Promise<void> {
  show(root, 'working')
  try {
    const registration = await ready()
    const subscription = await registration.pushManager.getSubscription()
    if (subscription !== null) {
      await fetch('/api/push/unsubscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
        credentials: 'same-origin'
      }).catch(() => undefined)
      await subscription.unsubscribe()
    }
    show(root, 'off')
  } catch {
    show(root, 'error')
  }
}

export function installPush(): void {
  for (const root of document.querySelectorAll<HTMLElement>('[data-push]')) void refresh(root)
  document.addEventListener('click', (event) => {
    const button = (event.target as Element | null)?.closest('button[data-push-toggle]')
    if (!(button instanceof HTMLButtonElement)) return
    const root = button.closest<HTMLElement>('[data-push]')
    if (root === null) return
    void (root.dataset['state'] === 'on' ? disable(root) : enable(root))
  })
}