import { standalone } from './platform.ts'

interface InstallPrompt extends Event {
  prompt(): Promise<void>
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>
}

let deferred: InstallPrompt | undefined

function setInstall(state: 'ready' | 'installed' | 'none'): void {
  for (const button of document.querySelectorAll<HTMLElement>('[data-install]')) button.hidden = state !== 'ready'
  for (const note of document.querySelectorAll<HTMLElement>('[data-install-done]')) note.hidden = state !== 'installed'
}

export function installApp(): void {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((error: unknown) => console.warn('[pwa] the service worker could not start', error))
    })
  }
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferred = event as InstallPrompt
    setInstall('ready')
  })
  window.addEventListener('appinstalled', () => {
    deferred = undefined
    setInstall('installed')
  })
  document.addEventListener('click', (event) => {
    if (!((event.target as Element | null)?.closest('button[data-install]') instanceof HTMLButtonElement) || deferred === undefined) return
    const prompt = deferred
    deferred = undefined
    setInstall('none')
    void prompt.prompt().then(() => prompt.userChoice).then((choice) => setInstall(choice.outcome === 'accepted' ? 'installed' : 'none'))
  })
  setInstall(standalone() ? 'installed' : 'none')
}