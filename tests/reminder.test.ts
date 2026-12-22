import { beforeAll, describe, expect, it } from 'vitest'

type Reminder = { title: string; body: string; url: string } | null
let reminderFor: (state: unknown, now: Date) => Reminder

beforeAll(async () => {
  // The service worker script, outside a service worker: it only sets up its helpers.
  const script: string = '../public/reminder-sw.js'
  await import(/* @vite-ignore */ script)
  reminderFor = (globalThis as unknown as { kayeReminder: { reminderFor: typeof reminderFor } }).kayeReminder.reminderFor
})

const evening = new Date(2027, 0, 12, 20, 15)
const base = { on: true, hour: 19, lastActive: '2027-01-11', streak: 6, freezes: 0 }

describe('evening reminder', () => {
  it('warns about the streak in the evening when today has no study yet', () => {
    const r = reminderFor(base, evening)
    expect(r?.title).toBe('Your 6-day streak ends at midnight')
    expect(r?.url).toBe('#/today')
  })

  it('stays quiet once you have studied today, before the hour, late at night, or when off', () => {
    expect(reminderFor({ ...base, lastActive: '2027-01-12' }, evening)).toBeNull()
    expect(reminderFor(base, new Date(2027, 0, 12, 18, 59))).toBeNull()
    expect(reminderFor(base, new Date(2027, 0, 12, 23, 10))).toBeNull()
    expect(reminderFor({ ...base, on: false }, evening)).toBeNull()
  })

  it('sends one a day at most', () => {
    expect(reminderFor({ ...base, notified: '2027-01-12' }, evening)).toBeNull()
  })

  it('after a lapse, invites you back to a quick session instead', () => {
    const r = reminderFor({ ...base, lastActive: '2027-01-02', streak: 0 }, evening)
    expect(r?.title).toBe('Your cards are waiting')
    expect(r?.url).toBe('#/quick/5')
  })
})
