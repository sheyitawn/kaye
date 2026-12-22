import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, KaDB, useDatabase } from '../src/db/db'
import {
  addTomorrowQuestions,
  dayStatus,
  dueTomorrowQs,
  finishLesson,
  getSettings,
  logMinutes,
  normalizePageId,
  rateCard,
  recordStep,
  reviewQueue,
  updateSettings,
} from '../src/db/actions'
import { exportBackup, importBackup, parseBackup } from '../src/db/backup'
import { addDays } from '../src/engine/dates'

let n = 0
beforeEach(async () => {
  useDatabase(new KaDB(`ka-test-${n++}`))
  await db.open()
})

const T0 = new Date(2027, 0, 4, 9).getTime()

describe('progress database', () => {
  it('passing a lesson adds its cards as new cards, once', async () => {
    const r = await finishLesson('m0-u1-l1', 0.9, T0)
    expect(r.firstPass).toBe(true)
    expect(r.cardsAdded).toBe(3)
    const again = await finishLesson('m0-u1-l1', 0.9, T0 + 1000)
    expect(again.cardsAdded).toBe(0)
    expect(await db.cardState.count()).toBe(3)
  })

  it('a failed first attempt adds no cards', async () => {
    const r = await finishLesson('m0-u1-l1', 0.5, T0)
    expect(r.cardsAdded).toBe(0)
    expect(r.progress.passed).toBe(false)
  })

  it('limits new cards per day but never caps due reviews', async () => {
    await updateSettings({ newPerDay: 10 })
    for (const id of ['m0-u1-l1', 'm0-u1-l2', 'm0-u2-l1', 'm0-u2-l2']) await finishLesson(id, 1, T0)
    const q = await reviewQueue(T0)
    expect(q.fresh).toHaveLength(10)
    for (const c of q.fresh) await rateCard(c.id, 3, T0)
    const q2 = await reviewQueue(T0 + 60_000)
    expect(q2.fresh).toHaveLength(0)
    expect(q2.newToday).toBe(10)
    const later = await reviewQueue(addDays(T0, 60))
    expect(later.due.length).toBe(10)
  })

  it('a confident wrong answer logs an illusion with a re-try inside 48 hours', async () => {
    const r = await recordStep({
      stepId: 'm0-u1-l1-s5',
      lessonId: 'm0-u1-l1',
      moduleId: 'm0',
      scored: true,
      correct: false,
      score: 0,
      confidence: 5,
      mode: 'lesson',
      time: T0,
    })
    expect(r.illusion).toBe(true)
    const e = await db.errorLog.get(r.errorId!)
    expect(e!.illusion).toBe(true)
    expect(e!.nextRetry - T0).toBeLessThanOrEqual(48 * 3600_000)
  })

  it('a second miss on the same step reuses its open Error Log entry', async () => {
    const base = { stepId: 'm0-u1-l1-s5', lessonId: 'm0-u1-l1', moduleId: 'm0', scored: true, correct: false, score: 0, confidence: 2, mode: 'lesson' as const }
    const a = await recordStep({ ...base, time: T0 })
    const b = await recordStep({ ...base, time: T0 + 5000 })
    expect(a.errorId).toBe(b.errorId)
    expect(await db.errorLog.count()).toBe(1)
  })

  it('locks new lessons until due reviews are cleared or 25 minutes are done', async () => {
    await finishLesson('m0-u1-l1', 1, T0)
    const q = await reviewQueue(T0)
    for (const c of q.fresh) await rateCard(c.id, 3, T0)
    const later = addDays(T0, 30)
    let s = await dayStatus(later)
    expect(s.dueCards).toBeGreaterThan(0)
    expect(s.unlocked).toBe(false)
    await logMinutes('review', 'm0', 25, later)
    s = await dayStatus(later)
    expect(s.unlocked).toBe(true)
  })

  it('tomorrow questions come due the next day', async () => {
    await addTomorrowQuestions([{ question: 'Q?', keyPoints: ['A'] }], T0)
    expect(await dueTomorrowQs(T0)).toHaveLength(0)
    expect(await dueTomorrowQs(addDays(T0, 1))).toHaveLength(1)
  })

  it('backup export and import round-trips every table', async () => {
    await getSettings()
    await finishLesson('m0-u1-l1', 1, T0)
    const q = await reviewQueue(T0)
    await rateCard(q.fresh[0].id, 3, T0)
    const json = JSON.stringify(await exportBackup())
    useDatabase(new KaDB(`ka-test-${n++}`))
    await db.open()
    const counts = await importBackup(parseBackup(json))
    expect(counts.cardState).toBe(3)
    expect(counts.reviewLog).toBe(1)
    const restored = await db.cardState.get(q.fresh[0].id)
    expect(restored!.fsrs.dueAt).toBeInstanceOf(Date)
    // The restored card can still be scheduled.
    const out = await rateCard(q.fresh[0].id, 3, addDays(T0, 10))
    expect(out!.due).toBeGreaterThan(addDays(T0, 10))
  })

  it('rejects files that are not Kàyé backups', () => {
    expect(() => parseBackup('nope')).toThrow(/not valid JSON/)
    expect(() => parseBackup('{"a":1}')).toThrow(/not a Kàyé backup/)
  })

  it('normalises page IDs', () => {
    expect(normalizePageId('a12')).toBe('A-12')
    expect(normalizePageId(' b - 047 ')).toBe('B-47')
    expect(normalizePageId('m3')).toBe('M-3')
    expect(normalizePageId('C-1')).toBeNull()
  })
})
