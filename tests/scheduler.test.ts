import { describe, expect, it } from 'vitest'
import { applyLessonResult, isLessonDue, lessonState, RECHECK_DAYS, type LessonProgress } from '../src/engine/lessons'
import { addDays, daysBetween, startOfDay } from '../src/engine/dates'
import { newFsrsCard, previewFsrsCard, rehydrate, reviewFsrsCard } from '../src/engine/fsrs'
import { applyRetry, newErrorEntry, NEVER } from '../src/engine/errors'
import { isIllusion, newCardPolicy, rollingAccuracy } from '../src/engine/difficulty'
import { mapRebuildSchedule, moduleCompletion } from '../src/engine/completion'
import { measuredRetention, streak } from '../src/engine/stats'

const T0 = new Date(2027, 0, 4, 9, 0).getTime() // Monday 4 Jan 2027, 09:00 local

describe('lesson spacing', () => {
  const ids = { id: 'm0-u1-l1', moduleId: 'm0' }

  it('first pass reaches mastery 1 with a re-check tomorrow', () => {
    const p = applyLessonResult(undefined, { ...ids, accuracy: 0.8, now: T0 })
    expect(p.passed).toBe(true)
    expect(p.mastery).toBe(1)
    expect(daysBetween(T0, p.nextDue!)).toBe(1)
  })

  it('a first attempt below 70% is not a pass', () => {
    const p = applyLessonResult(undefined, { ...ids, accuracy: 0.6, now: T0 })
    expect(p.passed).toBe(false)
    expect(p.mastery).toBe(0)
    expect(p.nextDue).toBeNull()
  })

  it('passing each due re-check walks the gaps +1, +3, +7, +21, +60 days up to mastery 5', () => {
    let p = applyLessonResult(undefined, { ...ids, accuracy: 1, now: T0 })
    const gaps = [daysBetween(T0, p.nextDue!)]
    let now = p.nextDue! + 10 * 3600_000
    for (let i = 0; i < 4; i++) {
      p = applyLessonResult(p, { ...ids, accuracy: 0.9, now })
      gaps.push(daysBetween(now, p.nextDue!))
      now = p.nextDue! + 10 * 3600_000
    }
    expect(gaps).toEqual([...RECHECK_DAYS])
    expect(p.mastery).toBe(5)
    p = applyLessonResult(p, { ...ids, accuracy: 0.9, now })
    expect(p.mastery).toBe(5)
  })

  it('a failed re-check drops one level and brings the date forward to tomorrow', () => {
    let p = applyLessonResult(undefined, { ...ids, accuracy: 1, now: T0 })
    p = applyLessonResult(p, { ...ids, accuracy: 1, now: addDays(T0, 1) }) // mastery 2, due +3
    expect(p.mastery).toBe(2)
    const failAt = addDays(T0, 4)
    p = applyLessonResult(p, { ...ids, accuracy: 0.5, now: failAt })
    expect(p.mastery).toBe(1)
    expect(daysBetween(failAt, p.nextDue!)).toBe(1)
    expect(p.passed).toBe(true)
  })

  it('redoing a lesson early is practice and does not raise mastery', () => {
    const p1 = applyLessonResult(undefined, { ...ids, accuracy: 1, now: T0 })
    const p2 = applyLessonResult(p1, { ...ids, accuracy: 1, now: T0 + 3600_000 })
    expect(p2.mastery).toBe(1)
    expect(p2.nextDue).toBe(p1.nextDue)
    expect(p2.attempts).toBe(2)
  })

  it('reports lesson states', () => {
    const p: LessonProgress = applyLessonResult(undefined, { ...ids, accuracy: 1, now: T0 })
    expect(lessonState(undefined, false, T0)).toBe('locked')
    expect(lessonState(undefined, true, T0)).toBe('open')
    expect(lessonState(p, true, T0)).toBe('done')
    expect(lessonState(p, true, addDays(T0, 1))).toBe('due')
    expect(isLessonDue(p, addDays(T0, 1))).toBe(true)
  })
})

describe('FSRS through ts-fsrs', () => {
  it('previews four ratings with growing intervals', async () => {
    const card = await newFsrsCard(new Date(T0))
    const prev = await previewFsrsCard(card, new Date(T0))
    expect(prev.map((p) => p.label)).toEqual(['Again', 'Hard', 'Good', 'Easy'])
    expect(prev[0].days).toBeLessThan(prev[2].days)
    expect(prev[2].days).toBeLessThan(prev[3].days)
  })

  it('successive Good reviews push the gap from days to weeks', async () => {
    let card = await newFsrsCard(new Date(T0))
    let now = new Date(T0)
    const gaps: number[] = []
    for (let i = 0; i < 4; i++) {
      const r = await reviewFsrsCard(card, 3, now)
      gaps.push((r.due - now.getTime()) / 86_400_000)
      card = r.card
      now = new Date(r.due)
    }
    expect(gaps[3]).toBeGreaterThan(gaps[0])
    expect(gaps[3]).toBeGreaterThan(20)
  })

  it('Again sends a review card back within the day and logs predicted recall', async () => {
    let card = await newFsrsCard(new Date(T0))
    const r1 = await reviewFsrsCard(card, 3, new Date(T0))
    card = r1.card
    const r2 = await reviewFsrsCard(card, 1, new Date(r1.due))
    expect(r2.due - r1.due).toBeLessThan(86_400_000)
    expect(r2.log.predictedRecall).not.toBeNull()
    expect(r2.log.stateBefore).toBe(2)
  })

  it('survives a JSON backup round trip', async () => {
    const card = (await reviewFsrsCard(await newFsrsCard(new Date(T0)), 3, new Date(T0))).card
    const restored = rehydrate(JSON.parse(JSON.stringify(card)))
    const r = await reviewFsrsCard(restored, 3, new Date(addDays(T0, 7)))
    expect(r.due).toBeGreaterThan(addDays(T0, 7))
  })
})

describe('Error Log re-tries', () => {
  it('schedules +3 days and +2 weeks, resolving after both pass', () => {
    let e = newErrorEntry({ moduleId: 'm0', source: 'step', refId: 'x', now: T0 })
    expect(e.retries.map((r) => daysBetween(T0, r))).toEqual([3, 14])
    e = applyRetry(e, true, e.retries[0])
    expect(e.nextRetry).toBe(e.retries[1])
    e = applyRetry(e, true, e.retries[1])
    expect(e.resolved).toBe(1)
    expect(e.nextRetry).toBe(NEVER)
  })
  it('an illusion of knowing gets a re-try within 48 hours', () => {
    const e = newErrorEntry({ moduleId: 'm0', source: 'step', illusion: true, now: T0 })
    expect(e.nextRetry - T0).toBeLessThanOrEqual(48 * 3600_000)
  })
  it('a wrong re-try restarts the schedule', () => {
    let e = newErrorEntry({ moduleId: 'm0', source: 'step', now: T0 })
    const at = addDays(T0, 3)
    e = applyRetry(e, false, at)
    expect(e.retryIndex).toBe(0)
    expect(daysBetween(at, e.nextRetry)).toBe(3)
  })
})

describe('difficulty and calibration', () => {
  const answers = (n: number, right: number) =>
    Array.from({ length: n }, (_, i) => ({ time: T0 + i, correct: i < right }))

  it('uses the last 50 answers only', () => {
    const old = Array.from({ length: 50 }, (_, i) => ({ time: i, correct: false }))
    const recent = Array.from({ length: 50 }, (_, i) => ({ time: T0 + i, correct: true }))
    expect(rollingAccuracy([...old, ...recent]).accuracy).toBe(1)
  })

  it('applies the four zones', () => {
    expect(newCardPolicy(15, 0.95, 50)).toMatchObject({ zone: 'too-easy', limit: 20 })
    expect(newCardPolicy(15, 0.85, 50)).toMatchObject({ zone: 'target', limit: 15 })
    expect(newCardPolicy(15, 0.75, 50)).toMatchObject({ zone: 'hold', limit: 10 })
    expect(newCardPolicy(15, 0.6, 50)).toMatchObject({ zone: 'struggling', limit: 7, suggestReview: true })
    expect(newCardPolicy(15, 0.2, 5)).toMatchObject({ zone: 'warming-up', limit: 15 })
    expect(rollingAccuracy(answers(50, 40)).accuracy).toBe(0.8)
  })

  it('flags confident wrong answers as illusions of knowing', () => {
    expect(isIllusion(5, false)).toBe(true)
    expect(isIllusion(4, false)).toBe(true)
    expect(isIllusion(3, false)).toBe(false)
    expect(isIllusion(5, true)).toBe(false)
    expect(isIllusion(null, false)).toBe(false)
  })
})

describe('module completion and stats', () => {
  it('needs lessons, reading, exam ≥ 80% and a Module Map', () => {
    const base = { unitsComing: 0, lessonsPassed: 13, lessonsTotal: 13, chunksDone: 12, chunksTotal: 12, examBest: 0.85, passMark: 0.8, mapWritten: true }
    expect(moduleCompletion(base).complete).toBe(true)
    expect(moduleCompletion({ ...base, unitsComing: 15 })).toMatchObject({ complete: false, missing: ['Every unit out'] })
    expect(moduleCompletion({ ...base, examBest: 0.75 }).missing).toEqual(['Module exam ≥ 80%'])
    expect(moduleCompletion({ ...base, mapWritten: false }).complete).toBe(false)
  })
  it('schedules Module Map rebuilds at +1 w, +1 m, +3 m, +6 m', () => {
    const r = mapRebuildSchedule(T0)
    expect(r.map((x) => x.label)).toEqual(['+1 week', '+1 month', '+3 months', '+6 months'])
    expect(daysBetween(T0, r[0].due)).toBe(7)
    expect(new Date(r[1].due).getMonth()).toBe(1)
    expect(new Date(r[3].due).getMonth()).toBe(6)
    expect(r[0].due).toBe(startOfDay(r[0].due))
  })
  it('counts the streak back from today or yesterday', () => {
    expect(streak(new Set(['2027-01-02', '2027-01-03', '2027-01-04']), '2027-01-04')).toBe(3)
    expect(streak(new Set(['2027-01-02', '2027-01-03']), '2027-01-04')).toBe(2)
    expect(streak(new Set(['2027-01-01']), '2027-01-04')).toBe(0)
  })
  it('measures retention on review-state cards only', () => {
    const r = measuredRetention([
      { time: 1, rating: 3, stateBefore: 2 },
      { time: 2, rating: 1, stateBefore: 2 },
      { time: 3, rating: 1, stateBefore: 0 },
      { time: 4, rating: 2, stateBefore: 2 },
    ])
    expect(r.count).toBe(3)
    expect(r.retention).toBeCloseTo(2 / 3)
  })
})
