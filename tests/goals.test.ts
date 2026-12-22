import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, KaDB, useDatabase, type StepResultRow } from '../src/db/db'
import { newId } from '../src/db/ids'
import { chestShelf, currentStreak, dailyQuests, dayStats, earnChest, openChest } from '../src/db/goals'
import { addDayKey, dayKey, parseDay } from '../src/engine/dates'
import { bestRunOf, chestFor, questDone, questProgress, questsFor, seeded, stepXp, EMPTY_STATS } from '../src/engine/goals'
import { MAX_FREEZES, streakInfo } from '../src/engine/streak'

let n = 0
beforeEach(async () => {
  useDatabase(new KaDB(`ka-goals-${n++}`))
  await db.open()
})

const DAY = '2027-01-12'
const at = (h: number, m = 0) => new Date(2027, 0, 12, h, m).getTime()

function step(stepId: string, time: number, correct: boolean, scored = true): StepResultRow {
  return { id: newId(time), stepId, lessonId: 'm0-u1-l1', moduleId: 'm0', time, scored, correct, score: correct ? 1 : 0, confidence: null, mode: 'lesson', illusion: false }
}

describe('quests', () => {
  const opts = { goal: 60, hasCards: true, hasRecalls: true }

  it('draws the same three quests all day, with the XP goal first', () => {
    const a = questsFor(DAY, opts)
    expect(a).toEqual(questsFor(DAY, opts))
    expect(a).toHaveLength(3)
    expect(a[0]).toMatchObject({ kind: 'xp', target: 60 })
    expect(new Set(a.map((q) => q.kind)).size).toBe(3)
  })

  it('varies from day to day', () => {
    const days = Array.from({ length: 14 }, (_, i) => questsFor(addDayKey(DAY, i), opts).map((q) => q.kind).join())
    expect(new Set(days).size).toBeGreaterThan(3)
  })

  it('only draws reviews and recall quests when there is something to review or recall', () => {
    for (let i = 0; i < 30; i++) {
      const kinds = questsFor(addDayKey(DAY, i), { goal: 30, hasCards: false, hasRecalls: false }).map((q) => q.kind)
      expect(kinds).not.toContain('reviews')
      expect(kinds).not.toContain('recall')
    }
  })

  it('measures progress against the day, capped at the target', () => {
    const [xp] = questsFor(DAY, opts)
    expect(questProgress(xp, { ...EMPTY_STATS, xp: 45 })).toBe(45)
    expect(questDone(xp, { ...EMPTY_STATS, xp: 45 })).toBe(false)
    expect(questProgress(xp, { ...EMPTY_STATS, xp: 90 })).toBe(60)
    expect(questDone(xp, { ...EMPTY_STATS, xp: 90 })).toBe(true)
  })

  it('chests hold 15–30 XP, and a freeze in roughly a quarter of them', () => {
    let freezes = 0
    for (let i = 0; i < 400; i++) {
      const c = chestFor(addDayKey(DAY, i))
      expect(c.xp).toBeGreaterThanOrEqual(15)
      expect(c.xp).toBeLessThanOrEqual(30)
      if (c.freeze) freezes++
    }
    expect(freezes).toBeGreaterThan(60)
    expect(freezes).toBeLessThan(160)
  })

  it('seeded draws repeat for the same seed', () => {
    const a = seeded('x')
    const b = seeded('x')
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })
})

describe('XP and runs', () => {
  it('gives 10 per right answer, partial credit, 5 for self-marked recall, nothing for a warm-up guess', () => {
    expect(stepXp({ scored: true, score: 1 })).toBe(10)
    expect(stepXp({ scored: true, score: 0.5 })).toBe(5)
    expect(stepXp({ scored: false, score: 1 }, 'recall')).toBe(5)
    expect(stepXp({ scored: false, score: 1 }, 'pretest')).toBe(0)
  })

  it('finds the longest run of right answers in time order', () => {
    const rows = [true, true, false, true, true, true, false].map((c, i) => ({ time: 10 - i, scored: true, correct: c }))
    // Reversed times: read in time order the run is still three.
    expect(bestRunOf(rows)).toBe(3)
    expect(bestRunOf([{ time: 1, scored: false, correct: true }])).toBe(0)
  })
})

describe('a day of study', () => {
  it('adds up XP from answers, reviews, tomorrow questions and the chest', async () => {
    await db.stepResults.bulkAdd([
      step('m0-u1-l1-s1', at(9), false, false), // warm-up guess: 0 XP
      step('m0-u1-l1-s3', at(9, 1), true),
      step('m0-u1-l1-s5', at(9, 2), true),
      step('m0-u1-l1-s6', at(9, 3), true),
      step('m0-u1-l1-s8', at(9, 4), true, false), // recall, self-marked: 5 XP
      step('m0-u1-l1-s3', at(8, 0) - 86_400_000, true), // yesterday: not counted
    ])
    await db.reviewLog.bulkAdd(
      [0, 1].map((i) => ({ id: newId(at(10, i)), cardId: `c${i}`, moduleId: 'm0', time: at(10, i), rating: 3, stateBefore: 2, elapsedDays: 1, scheduledDays: 3, predictedRecall: 0.9 })),
    )
    await db.tomorrowQs.add({ id: newId(at(7)), question: 'q', keyPoints: [], due: DAY, createdAt: at(7) - 86_400_000, done: 1, score: 0.5, answeredAt: at(11) })
    const s = await dayStats(DAY)
    expect(s.xp).toBe(30 + 5 + 2 * 3 + 5)
    expect(s.correct).toBe(3)
    expect(s.bestRun).toBe(3)
    expect(s.reviews).toBe(2)
    expect(s.recalls).toBe(2)
  })

  it('opens the chest only when all three quests are done, once', async () => {
    expect(await openChest(DAY, at(12))).toBeNull()
    const q = await dailyQuests(DAY)
    // Do enough of everything to finish any quest the day might draw.
    const rows: StepResultRow[] = []
    for (let i = 0; i < 20; i++) rows.push(step('m0-u1-l1-s5', at(13, i), true))
    await db.stepResults.bulkAdd(rows)
    await db.blocks.add({ id: newId(at(13)), date: DAY, time: at(13), moduleId: 'm0', type: 'learn', minutes: 30 })
    await db.lessonProgress.put({ id: 'm0-u1-l1', moduleId: 'm0', attempts: 1, bestAccuracy: 1, lastAccuracy: 1, mastery: 1, passed: true, firstPassedAt: at(13), lastDone: at(13, 30), nextDue: null })
    const after = await dailyQuests(DAY)
    expect(after.quests).toEqual(q.quests)
    expect(after.allDone).toBe(true)
    const chest = await openChest(DAY, at(14))
    expect(chest).not.toBeNull()
    expect(chest!.xp).toBeGreaterThanOrEqual(15)
    // Opening again returns the same chest, not a second one.
    expect(await openChest(DAY, at(15))).toEqual(chest)
    expect(await db.chests.count()).toBe(1)
    expect((await dayStats(DAY)).xp).toBe(200 + chest!.xp)
  })

  it('counts a freeze from a chest in the streak, up to the most you can hold', async () => {
    const active = new Set(['2027-01-10', '2027-01-11'])
    expect(streakInfo(active, '2027-01-12').freezes).toBe(0)
    expect(streakInfo(active, '2027-01-12', new Set(['2027-01-11'])).freezes).toBe(1)
    // The freeze covers a missed day.
    const gap = new Set(['2027-01-09', '2027-01-10', '2027-01-12'])
    expect(streakInfo(gap, '2027-01-12').current).toBe(1)
    expect(streakInfo(gap, '2027-01-12', new Set(['2027-01-10'])).current).toBe(3)
    const many = new Set(Array.from({ length: 5 }, (_, i) => addDayKey('2027-01-01', i)))
    expect(streakInfo(many, '2027-01-05', many).freezes).toBe(MAX_FREEZES)
  })

  it('keeps an earned chest until you open it, on a later day too', async () => {
    await earnChest(DAY)
    expect(await db.chests.get(DAY)).toMatchObject({ openedAt: 0, xp: 0, freeze: false })
    expect((await chestShelf(1, '2027-01-14')).waiting).toEqual([DAY])
    const chest = await openChest(DAY, at(12) + 2 * 86_400_000)
    expect(chest!.xp).toBeGreaterThanOrEqual(15)
    // Earning it again never closes or refills it.
    await earnChest(DAY)
    expect(await db.chests.get(DAY)).toEqual(chest)
    const shelf = await chestShelf(1, '2027-01-14')
    expect(shelf).toMatchObject({ waiting: [], opened: 1, xp: chest!.xp })
  })

  it('counts a freeze from the day the chest is opened, so a late one saves no ended streak', async () => {
    let day = DAY
    while (!chestFor(day).freeze) day = addDayKey(day, 1)
    const noon = (d: string) => parseDay(d).getTime() + 12 * 3_600_000
    // Studied on the chest's day and two days later, with a missed day between.
    await db.stepResults.bulkAdd([step('m0-u1-l1-s5', noon(day), true), step('m0-u1-l1-s5', noon(addDayKey(day, 2)), true)])
    await earnChest(day)
    const later = addDayKey(day, 2)
    expect((await openChest(day, noon(later)))!.freeze).toBe(true)
    const s = await currentStreak(later)
    expect(s.current).toBe(1)
    expect(s.freezes).toBe(1)
  })

  it('lays chests out by week, Monday first, ending with this week', async () => {
    await db.stepResults.add(step('m0-u1-l1-s5', at(10), true))
    await db.chests.put({ date: DAY, openedAt: at(11), xp: 20, freeze: false })
    const { weeks } = await chestShelf(3, '2027-01-14')
    expect(weeks.map((w) => w[0].date)).toEqual(['2026-12-28', '2027-01-04', '2027-01-11'])
    expect(weeks[2][1]).toMatchObject({ date: DAY, chest: 'opened', state: 'done', xp: 20 })
    expect(weeks[2][3]).toMatchObject({ date: '2027-01-14', chest: null, state: 'today' })
  })

  it('reads chest freezes into the current streak', async () => {
    const today = dayKey()
    // A chest only opens on a day with study.
    await db.stepResults.add(step('m0-u1-l1-s5', Date.now(), true))
    await db.chests.put({ date: today, openedAt: Date.now(), xp: 20, freeze: true })
    expect((await currentStreak(today)).freezes).toBe(1)
  })
})
