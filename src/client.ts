import { hydrateRoutes } from '@gambrel/browser'
import { components, routes } from '../.gambrel/manifest.client.ts'
import { installContact } from './client/contact.ts'
import { installInteractions } from './client/interactions.ts'
import { installNavigation } from './client/navigation.ts'
import { installProjects } from './client/projects.ts'
import { installApp } from './client/pwa.ts'
import { installPush } from './client/push.ts'
import { installStats } from './client/stats.ts'

try {
  hydrateRoutes({ routes, components })
} catch (error) {
  console.error('[gambrel] hydration failed; the server-rendered page stays as it is', error)
}

installNavigation()
installContact()
installInteractions()
installApp()
installPush()
installProjects()
installStats()