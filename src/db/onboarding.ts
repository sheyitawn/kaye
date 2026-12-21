import { db } from './db'
import { DEFAULT_SETTINGS } from './actions'
import { hasLocalProgress, signedIn } from './sync'

/**
 * The intro shows once, on a device with nothing on it yet. Devices with progress, ones signed in
 * to sync, and anyone who has finished or skipped it go straight to Today.
 */
export async function needsOnboarding(): Promise<boolean> {
  const s = await db.settings.get('main')
  if (s?.onboardedAt) return false
  if (signedIn()) return false
  return !(await hasLocalProgress())
}

/** Marks the intro done. Only that field changes, so it can't overwrite synced settings. */
export async function finishOnboarding(now = Date.now()): Promise<void> {
  if (await db.settings.update('main', { onboardedAt: now })) return
  // No settings yet. While signed in they're still on their way down; the intro won't show anyway.
  if (signedIn()) return
  await db.settings.put({ ...DEFAULT_SETTINGS, createdAt: now, onboardedAt: now })
}
