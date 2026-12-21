import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, KaDB, useDatabase } from '../src/db/db'
import { getSettings, logMinutes, recordExam } from '../src/db/actions'
import { carriedInto, checkInDefaults, closeDay, daySummary, getDay, savePlanSnapshot, saveCheckIn, setShortened, setSwap, toggleDone, toggleSkip } from '../src/db/days'
import { adjustPlan, buildDayPlan } from '../src/engine/queue'
import { exportBackup, importBackup, parseBackup } from '../src/db/backup'

let n = 0
beforeEach(async () => {
  useDatabase(new KaDB(`ka-days-${n++}`))
  await db.open()
})

const TUE = new Date(2027, 0, 5, 9).getTime()
const WED = new Date(2027, 0, 6, 9).getTime()

async function planTuesday(blocksStarted: number) {
  await saveCheckIn({ choice: { kind: 'half' }, listenMinutes: 30, energy: 'normal' }, TUE)
  await db.days.update('2027-01-05', {
    blocksStarted,
    plan: [
      { kind: 'review', block: 1, minutes: 50, label: 'Review' },
      { kind: 'learn', block: 2, minutes: 50, label: 'Learn', moduleId: 'm0' },
      { kind: 'learn', block: 3, minutes: 50, label: 'Learn', moduleId: 'm0' },
      { kind: 'practice', block: 4, minutes: 50, label: 'Practice', moduleId: 'm0' },
      { kind: 'close', block: 4, minutes: 5, label: 'Close the day' },
    ],
  })
}

describe('daily check-in', () => {
  it('saves the answers, and the first check-in carries over what yesterday left', async () => {
    await planTuesday(2)
    await saveCheckIn({ choice: { kind: 'full' }, listenMinutes: 15, energy: 'fresh' }, WED)
    const day = await getDay('2027-01-06')
    expect(day).toMatchObject({ choice: { kind: 'full' }, listenMinutes: 15, energy: 'fresh', short: false })
    expect(day!.carried.map((c) => [c.kind, c.from])).toEqual([
      ['learn', '2027-01-05'],
      ['practice', '2027-01-05'],
    ])
  })

  it('counts logged study minutes as Blocks when the timer wasn’t used', async () => {
    await planTuesday(0)
    await logMinutes('learn', 'm0', 130, TUE)
    await saveCheckIn({ choice: { kind: 'full' }, listenMinutes: 0, energy: 'normal' }, WED)
    expect((await getDay('2027-01-06'))!.carried.map((c) => c.kind)).toEqual(['practice'])
  })

  it('does not carry from a plan more than a week old', async () => {
    await planTuesday(0)
    await saveCheckIn({ choice: { kind: 'full' }, listenMinutes: 0, energy: 'normal' }, new Date(2027, 0, 14, 9).getTime())
    expect((await getDay('2027-01-14'))!.carried).toEqual([])
  })

  it('a recorded exam does not roll over', async () => {
    await planTuesday(4)
    await db.days.update('2027-01-05', { plan: [{ kind: 'exam-weekly', block: 2, minutes: 90, label: 'Weekly exam' }] })
    await recordExam({ kind: 'weekly', moduleId: null, correct: 8, total: 10, score: 0.8, passed: true }, TUE)
    await saveCheckIn({ choice: { kind: 'full' }, listenMinutes: 0, energy: 'normal' }, WED)
    expect((await getDay('2027-01-06'))!.carried).toEqual([])
  })

  it('changing the check-in later keeps the day’s carried items and changes', async () => {
    await planTuesday(1)
    await saveCheckIn({ choice: { kind: 'full' }, listenMinutes: 0, energy: 'normal' }, WED)
    await toggleSkip('learn-2', '2027-01-06')
    await saveCheckIn({ choice: { kind: '2h' }, listenMinutes: 60, energy: 'tired' }, WED + 3600_000)
    const day = (await getDay('2027-01-06'))!
    expect(day.choice).toEqual({ kind: '2h' })
    expect(day.skipped).toEqual(['learn-2'])
    expect(day.carried.length).toBe(3)
  })

  it('stores swaps, skips and shortened review, and undoes them', async () => {
    await saveCheckIn({ choice: { kind: 'full' }, listenMinutes: 0, energy: 'normal' }, WED)
    const d = '2027-01-06'
    await toggleSkip('learn-1', d)
    await setSwap('learn-2', 'read', d)
    await setShortened('review-1', 15, d)
    expect(await getDay(d)).toMatchObject({ skipped: ['learn-1'], swapped: { 'learn-2': 'read' }, shortened: { 'review-1': 15 } })
    await toggleSkip('learn-1', d)
    await setSwap('learn-2', null, d)
    await setShortened('review-1', null, d)
    expect(await getDay(d)).toMatchObject({ skipped: [], swapped: {}, shortened: {} })
  })
})

describe('ticking items off', () => {
  it('marks items done and undoes it; done items do not roll to tomorrow', async () => {
    await saveCheckIn({ choice: { kind: 'half' }, listenMinutes: 0, energy: 'normal' }, TUE, 40)
    const date = '2027-01-05'
    expect(await getDay(date)).toMatchObject({ done: [], reviewMinutes: 40 })
    await toggleDone('learn-1', date)
    await toggleDone('practice-1', date)
    await toggleDone('practice-1', date)
    const day = (await getDay(date))!
    expect(day.done).toEqual(['learn-1'])
    const plan = adjustPlan(buildDayPlan({ choice: day.choice, date: new Date(TUE), examDay: 0, deepModule: 'm0', reviewMinutesNeeded: 40 }), day)
    expect(plan.find((p) => p.key === 'learn-1')?.done).toBe(true)
    await savePlanSnapshot(plan, date)
    const s = await getSettings()
    const carried = await carriedInto('2027-01-06', s.blockMinutes)
    // Nothing ran on the timer, so every Learn/Practice rolls, except the one ticked off.
    const learns = plan.filter((p) => p.kind === 'learn').length
    expect(carried.filter((c) => c.kind === 'learn')).toHaveLength(learns - 1)
  })
})

describe('closing the day', () => {
  it('saves how it went, and tomorrow’s energy question starts from it', async () => {
    await saveCheckIn({ choice: { kind: 'full' }, listenMinutes: 0, energy: 'normal' }, TUE)
    await closeDay('hard', TUE + 10 * 3600_000)
    expect(await getDay('2027-01-05')).toMatchObject({ rating: 'hard' })
    const s = await getSettings()
    expect(await checkInDefaults(s, '2027-01-06')).toMatchObject({ energy: 'tired', yesterday: 'hard' })
    // Two days later, the old rating no longer applies.
    expect(await checkInDefaults(s, '2027-01-08')).toMatchObject({ energy: 'normal' })
  })

  it('works even without a check-in', async () => {
    await closeDay('good', WED)
    expect(await getDay('2027-01-06')).toMatchObject({ rating: 'good', energy: 'normal' })
  })

  it('summarises the day: Blocks, minutes, accuracy, what rolls over', async () => {
    await saveCheckIn({ choice: { kind: 'half' }, listenMinutes: 30, energy: 'normal' }, WED)
    await db.days.update('2027-01-06', {
      plan: [
        { kind: 'review', block: 1, minutes: 50, label: 'Review' },
        { kind: 'learn', block: 2, minutes: 50, label: 'Learn', moduleId: 'm0' },
      ],
    })
    await logMinutes('review', null, 45, WED)
    await db.stepResults.bulkAdd([
      { id: 's1', stepId: 'a', lessonId: 'l', moduleId: 'm0', time: WED, scored: true, correct: true, score: 1, confidence: null, mode: 'lesson', illusion: false },
      { id: 's2', stepId: 'b', lessonId: 'l', moduleId: 'm0', time: WED, scored: true, correct: false, score: 0, confidence: null, mode: 'lesson', illusion: false },
    ])
    const s = await daySummary(0, WED)
    expect(s).toMatchObject({ blocksDone: 1, minutes: 45, answers: 2, accuracy: 0.5, listenMinutes: 30 })
    expect(s.unfinished.map((u) => u.kind)).toEqual(['learn'])
  })

  it('days are part of the backup', async () => {
    await saveCheckIn({ choice: { kind: 'full' }, listenMinutes: 15, energy: 'fresh' }, WED)
    const backup = parseBackup(JSON.stringify(await exportBackup()))
    await db.days.clear()
    await importBackup(backup)
    expect(await getDay('2027-01-06')).toMatchObject({ listenMinutes: 15, energy: 'fresh' })
  })
})
