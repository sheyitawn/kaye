import { CLOUD_URL, db, TABLES, type Settings } from './db'
import { DEFAULT_SETTINGS } from './actions'
import { exportBackup, importBackup, resetAll, type Backup } from './backup'

/** Sync is on when the build has a Dexie Cloud database URL. */
export const SYNC_ON = !!CLOUD_URL

export function signedIn(): boolean {
  if (!SYNC_ON) return false
  const id = db.cloud.currentUserId
  return !!id && id !== 'unauthorized'
}

/** Anything worth keeping on this device; settings alone don't count. */
export async function hasLocalProgress(): Promise<boolean> {
  for (const t of TABLES) if (t !== 'settings' && (await db.table(t).count()) > 0) return true
  return false
}

/** Settings nobody changed: on first sync they'd overwrite the account's own. */
export function isDefault(s: Settings): boolean {
  const { createdAt: _a, onboardedAt: _o, ...mine } = s
  const { createdAt: _b, onboardedAt: _p, ...defaults } = { ...DEFAULT_SETTINGS }
  return JSON.stringify(Object.entries(mine).sort()) === JSON.stringify(Object.entries(defaults).sort())
}

/**
 * What happens to this device's progress on the first sign-in:
 * keep: it's added to the account (where both have the same item, this device's copy wins).
 * replace: it's removed and the account's progress comes down instead.
 */
export type FirstSync = 'keep' | 'replace'

export async function signIn(first: FirstSync): Promise<void> {
  let restore: Backup | null = null
  let settings: Settings | undefined
  if (first === 'replace') {
    restore = await exportBackup()
    await resetAll()
  } else {
    settings = await db.settings.get('main')
    if (settings && isDefault(settings)) await db.settings.delete('main')
    else settings = undefined
  }
  try {
    await db.cloud.login()
  } catch (err) {
    // Cancelled or failed: put back what was set aside.
    if (restore) await importBackup(restore)
    if (settings && !(await db.settings.get('main'))) await db.settings.put(settings)
    throw err
  }
}

/** Signing out clears this device; your progress stays in the account. */
export async function signOut(): Promise<void> {
  await db.cloud.logout()
}

export async function syncNow(): Promise<void> {
  await db.cloud.sync({ purpose: 'pull', wait: true })
}
