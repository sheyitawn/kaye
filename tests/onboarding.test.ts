import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, KaDB, useDatabase } from '../src/db/db'
import { DEFAULT_SETTINGS, ensureSettings, getSettings, logMinutes, updateSettings } from '../src/db/actions'
import { finishOnboarding, needsOnboarding } from '../src/db/onboarding'
import { isDefault } from '../src/db/sync'

let n = 0
beforeEach(async () => {
  useDatabase(new KaDB(`ka-onboarding-${n++}`))
  await db.open()
})

const T0 = new Date(2027, 0, 4, 9).getTime()

describe('first-run intro', () => {
  it('shows on a fresh device, even after default settings are saved', async () => {
    expect(await needsOnboarding()).toBe(true)
    await ensureSettings()
    expect(await needsOnboarding()).toBe(true)
  })

  it('stops showing once finished or skipped', async () => {
    await ensureSettings()
    await finishOnboarding(T0)
    expect(await needsOnboarding()).toBe(false)
    expect((await db.settings.get('main'))?.onboardedAt).toBe(T0)
  })

  it('finishing with no settings yet saves the defaults', async () => {
    await finishOnboarding(T0)
    const s = await db.settings.get('main')
    expect(s?.onboardedAt).toBe(T0)
    expect(s?.blockMinutes).toBe(DEFAULT_SETTINGS.blockMinutes)
  })

  it('does not show on a device that already has progress', async () => {
    await ensureSettings()
    await logMinutes('learn', 'm0', 30, T0)
    expect(await needsOnboarding()).toBe(false)
  })
})

describe('saving settings', () => {
  it('changes only the given fields', async () => {
    await ensureSettings()
    await db.settings.update('main', { newPerDay: 18 })
    await updateSettings({ blockMinutes: 25, examDay: 3 })
    const s = await getSettings()
    expect(s).toMatchObject({ newPerDay: 18, blockMinutes: 25, examDay: 3 })
  })

  it('creates the settings when there are none', async () => {
    await updateSettings({ sprintEnd: '2027-06-01' })
    const s = await db.settings.get('main')
    expect(s?.sprintEnd).toBe('2027-06-01')
    expect(s?.desiredRetention).toBe(DEFAULT_SETTINGS.desiredRetention)
  })

  it('settings count as untouched whatever the start and intro dates', () => {
    expect(isDefault({ ...DEFAULT_SETTINGS, createdAt: T0, onboardedAt: T0 })).toBe(true)
    expect(isDefault({ ...DEFAULT_SETTINGS, blockMinutes: 25 })).toBe(false)
  })
})
