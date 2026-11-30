declare const __BUILD__: string

interface Extendable extends Event {
  waitUntil(promise: Promise<unknown>): void
}
interface FetchEv extends Extendable {
  readonly request: Request
  respondWith(response: Promise<Response> | Response): void
}
interface PushEv extends Extendable {
  readonly data: { json(): unknown } | null
}
interface ClickEv extends Extendable {
  readonly notification: Notification
}
interface ChangeEv extends Extendable {
  readonly oldSubscription: PushSubscription | null
}
interface WindowLike {
  readonly url: string
  focus(): Promise<unknown>
  navigate?(url: string): Promise<unknown>
}
interface Scope {
  readonly location: Location
  readonly registration: {
    showNotification(title: string, options?: NotificationOptions): Promise<void>
    readonly pushManager: PushManager
  }
  readonly clients: {
    claim(): Promise<void>
    matchAll(options: { type: 'window'; includeUncontrolled: boolean }): Promise<readonly WindowLike[]>
    openWindow(url: string): Promise<unknown>
  }
  skipWaiting(): Promise<void>
  addEventListener(type: 'install' | 'activate', listener: (event: Extendable) => void): void
  addEventListener(type: 'fetch', listener: (event: FetchEv) => void): void
  addEventListener(type: 'push', listener: (event: PushEv) => void): void
  addEventListener(type: 'notificationclick', listener: (event: ClickEv) => void): void
  addEventListener(type: 'pushsubscriptionchange', listener: (event: ChangeEv) => void): void
}

const scope = self as unknown as Scope
const version = `site-${__BUILD__}`
const shell = ['/offline.html', '/site.css', '/fonts.css', '/favicon.svg', '/icons/icon-192.png']
const cacheable = /^\/(?:fonts\/|icons\/|site\.css$|fonts\.css$|favicon\.svg$)/

scope.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(version)
      .then((cache) => cache.addAll(shell))
      .then(() => scope.skipWaiting())
  )
})

scope.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('site-') && key !== version).map((key) => caches.delete(key))))
      .then(() => scope.clients.claim())
  )
})

async function page(request: Request): Promise<Response> {
  try {
    const response = await fetch(request)
    const url = new URL(request.url)
    if (response.ok && url.pathname === '/' && url.search === '' && (response.headers.get('content-type') ?? '').includes('text/html')) {
      const copy = response.clone()
      void caches.open(version).then((cache) => cache.put('/', copy))
    }
    return response
  } catch {
    const cache = await caches.open(version)
    return (await cache.match('/', { ignoreVary: true })) ?? (await cache.match('/offline.html')) ?? Response.error()
  }
}

async function fresh(request: Request): Promise<Response> {
  const cache = await caches.open(version)
  try {
    const response = await fetch(request)
    if (response.ok) void cache.put(request, response.clone())
    return response
  } catch {
    return (await cache.match(request, { ignoreVary: true })) ?? Response.error()
  }
}

async function revalidate(request: Request): Promise<Response> {
  const cache = await caches.open(version)
  const cached = await cache.match(request, { ignoreVary: true })
  const network = fetch(request)
    .then((response) => {
      if (response.ok) void cache.put(request, response.clone())
      return response
    })
    .catch(() => undefined)
  if (cached !== undefined) return cached
  return (await network) ?? Response.error()
}

scope.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== scope.location.origin || url.pathname.startsWith('/api/')) return
  if (request.mode === 'navigate') event.respondWith(page(request))
  else if (url.pathname.startsWith('/assets/')) event.respondWith(fresh(request))
  else if (cacheable.test(url.pathname)) event.respondWith(revalidate(request))
})

type Payload = { title: string; body: string; url: string; tag: string }

function readPayload(event: PushEv): Payload {
  const fallback: Payload = { title: 'thenolle.com', body: '', url: '/', tag: 'update' }
  try {
    const raw = event.data?.json()
    if (typeof raw !== 'object' || raw === null) return fallback
    const record = raw as Record<string, unknown>
    const text = (value: unknown, otherwise: string): string => (typeof value === 'string' && value !== '' ? value : otherwise)
    return {
      title: text(record['title'], fallback.title),
      body: text(record['body'], ''),
      url: text(record['url'], '/'),
      tag: text(record['tag'], 'update')
    }
  } catch {
    return fallback
  }
}

// A notification must always be shown. Browsers (Safari especially) revoke permission otherwise.
scope.addEventListener('push', (event) => {
  const payload = readPayload(event)
  event.waitUntil(
    scope.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icons/icon-192.png',
      badge: '/icons/badge-96.png',
      tag: payload.tag,
      data: { url: payload.url }
    })
  )
})

function sameOrigin(raw: string): string {
  const home = `${scope.location.origin}/`
  try {
    const url = new URL(raw, scope.location.origin)
    return url.origin === scope.location.origin ? url.href : home
  } catch {
    return home
  }
}

async function open(target: string): Promise<void> {
  const windows = await scope.clients.matchAll({ type: 'window', includeUncontrolled: true })
  for (const window of windows) {
    if (new URL(window.url).origin !== scope.location.origin) continue
    await window.focus()
    await window.navigate?.(target)
    return
  }
  await scope.clients.openWindow(target)
}

scope.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const data: unknown = event.notification.data
  const raw = typeof data === 'object' && data !== null && 'url' in data && typeof data.url === 'string' ? data.url : '/'
  event.waitUntil(open(sameOrigin(raw)))
})

async function resubscribe(old: PushSubscription | null): Promise<void> {
  const key = old?.options.applicationServerKey
  if (key === null || key === undefined) return
  const subscription = await scope.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
  await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ subscription: subscription.toJSON(), locale: navigator.language.slice(0, 2) })
  })
}

scope.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(resubscribe(event.oldSubscription))
})