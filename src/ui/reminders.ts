/* The app's side of the evening reminder: permission, the periodic wake-up, and the state note
   the service worker reads (public/reminder-sw.js). */

const CACHE = 'kaye-state'
const KEY = 'kaye-reminder-state'
const TAG = 'kaye-reminder'

export interface ReminderState {
  on: boolean
  hour: number
  /** Last day with study, YYYY-MM-DD. */
  lastActive: string | null
  streak: number
  freezes: number
}

interface PeriodicSync {
  register(tag: string, opts: { minInterval: number }): Promise<void>
  unregister(tag: string): Promise<void>
}

/** The service worker's registration, or null when there isn't one (e.g. in development). */
async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null
  return (await navigator.serviceWorker.getRegistration()) ?? null
}

/** Reminders need notifications and periodic background sync: Chrome on Android, installed. */
export function remindersSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator && 'PeriodicSyncManager' in window
}

export type ReminderResult = 'on' | 'denied' | 'unsupported'

export async function turnOnReminders(): Promise<ReminderResult> {
  if (!remindersSupported()) return 'unsupported'
  if ((await Notification.requestPermission()) !== 'granted') return 'denied'
  const reg = await registration()
  const sync = (reg as unknown as { periodicSync?: PeriodicSync } | null)?.periodicSync
  if (!reg || !sync) return 'unsupported'
  try {
    // Chrome decides the real interval (about twice a day at most); asking for less keeps it frequent.
    await sync.register(TAG, { minInterval: 4 * 60 * 60 * 1000 })
  } catch {
    return 'unsupported'
  }
  return 'on'
}

export async function turnOffReminders(): Promise<void> {
  const reg = await registration()
  await (reg as unknown as { periodicSync?: PeriodicSync } | null)?.periodicSync?.unregister(TAG).catch(() => {})
}

/** A notification right away, so you can see what reminders look like. */
export async function sendTestReminder(): Promise<boolean> {
  const reg = await registration()
  if (!reg || !('Notification' in window) || Notification.permission !== 'granted') return false
  await reg.showNotification('Reminders are on', {
    body: 'If you haven’t studied by evening, Kàyé will nudge you once.',
    tag: 'kaye-test',
    icon: `${import.meta.env.BASE_URL}pwa-192.png`,
  })
  return true
}

/** Keeps the note the service worker reads up to date; keeps its record of today's reminder. */
export async function writeReminderState(state: ReminderState): Promise<void> {
  if (typeof caches === 'undefined') return
  try {
    const cache = await caches.open(CACHE)
    const url = new URL(`${import.meta.env.BASE_URL}${KEY}`, location.origin).href
    const old = (await (await cache.match(url))?.json().catch(() => null)) as { notified?: string } | null
    await cache.put(url, new Response(JSON.stringify({ ...state, notified: old?.notified }), { headers: { 'content-type': 'application/json' } }))
  } catch {
    // Storage can be unavailable (private mode); reminders just won't come.
  }
}
