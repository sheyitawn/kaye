import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App'
import { ensureSettings } from './db/actions'
import { loadModules } from './content'
import { loadDiagrams } from './widgets/LazyDiagram'
// Catches the browser's install prompt early, for the intro's Install button.
import './ui/install'
import '@fontsource-variable/nunito'
import './styles.css'

/** Settings and the lessons kept in separate files come first, so every link into the app finds its page. */
async function start() {
  await ensureSettings()
  await loadModules()
}

void start()
  .catch((e) => console.error(e))
  .then(() =>
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  )
  // The first screen has no pictures; by the time a lesson shows one, they're here.
  .then(() => loadDiagrams())

// Offline support: the service worker caches the app; updates install on the next visit.
registerSW({ immediate: true })

// Ask the browser not to clear Kàyé's data under storage pressure (progress lives only here).
void navigator.storage?.persist?.().catch(() => {})
