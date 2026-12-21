import { describe, expect, it } from 'vitest'
import {
  adjustPlan,
  blocksDoneFrom,
  buildDayPlan,
  buildShortPlan,
  estimateReviewMinutes,
  newLessonsUnlocked,
  planMinutes,
  unfinishedItems,
  type PlanInput,
  type PlanItem,
  type TimeChoice,
} from '../src/engine/queue'
import { buildQuickSession, interleave, quickCount, weightOf, type QuickCandidate } from '../src/engine/quickMix'

// Wednesday 6 Jan 2027: not the exam day (Sunday) and not the 1st.
const WED = new Date(2027, 0, 6, 8)
const base: PlanInput = { choice: { kind: 'full' }, date: WED, examDay: 0, deepModule: 'm1', broadModule: 'nutr', reviewMinutesNeeded: 20 }

describe('daily queue', () => {
  it('a full day matches the routine: Review, L, L, P, L, P, broad L, evening recall, close', () => {
    const plan = buildDayPlan(base)
    expect(plan.map((p) => p.label)).toEqual([
      'Review',
      'Learn',
      'Learn',
      'Practice',
      'Learn',
      'Practice (interleaved)',
      'Learn (broad)',
      'Evening recall, then stop',
      'Close the day',
    ])
    expect(plan[0].block).toBe(1)
    expect(plan.filter((p) => p.moduleId === 'm1').length).toBe(5)
    expect(plan.filter((p) => p.moduleId === 'nutr').length).toBe(1)
  })

  it('review always comes first, and a backlog takes more Blocks', () => {
    const plan = buildDayPlan({ ...base, reviewMinutesNeeded: 140 })
    expect(plan.slice(0, 3).map((p) => p.kind)).toEqual(['review', 'review', 'review'])
    expect(plan[0].kind).toBe('review')
  })

  it('a 2-hour day is Review 25, Practice 25, Learn, then Close the day', () => {
    const plan = buildDayPlan({ ...base, choice: { kind: '2h' } })
    expect(plan.map((p) => [p.kind, p.minutes])).toEqual([
      ['review', 25],
      ['practice', 25],
      ['learn', 55],
      ['close', 5],
    ])
  })

  it('30 minutes is review then a Quick session, and still closes the day', () => {
    const plan = buildDayPlan({ ...base, choice: { kind: '30m' } })
    expect(plan[0].kind).toBe('review')
    expect(plan.at(-1)!.kind).toBe('close')
    expect(plan.reduce((s, p) => s + p.minutes, 0)).toBe(30)
  })

  it('1 hour is review, then Learn, then Close the day, in one Block', () => {
    const plan = buildDayPlan({ ...base, choice: { kind: '1h' } })
    expect(plan.map((p) => p.kind)).toEqual(['review', 'learn', 'close'])
    expect(plan.every((p) => p.block === 1)).toBe(true)
    expect(planMinutes(plan)).toBe(55)
    const nothingDue = buildDayPlan({ ...base, choice: { kind: '1h' }, reviewMinutesNeeded: 0 })
    expect(nothingDue[0].kind).toBe('learn')
  })

  it('gives every item a one-line reason and a unique key', () => {
    const choices: TimeChoice[] = [{ kind: '30m' }, { kind: '1h' }, { kind: '2h' }, { kind: 'half' }, { kind: 'full' }, { kind: 'blocks', blocks: 9 }]
    for (const choice of choices) {
      for (const energy of ['fresh', 'normal', 'tired'] as const) {
        const plan = buildDayPlan({ ...base, choice, energy, date: new Date(2027, 1, 7, 8) })
        expect(plan.every((p) => p.reason.length > 10)).toBe(true)
        expect(new Set(plan.map((p) => p.key)).size).toBe(plan.length)
      }
    }
  })

  it('deep module gets about 70–75% of non-review Blocks on long days', () => {
    const plan = buildDayPlan({ ...base, choice: { kind: 'blocks', blocks: 10 } })
    const work = plan.filter((p) => p.kind === 'learn' || p.kind === 'practice')
    const deepShare = work.filter((p) => p.moduleId === 'm1').length / work.length
    expect(deepShare).toBeGreaterThanOrEqual(0.7)
    expect(deepShare).toBeLessThanOrEqual(0.8)
  })

  it('adds the 90-minute weekly exam on exam day and the 2-hour exam on the 1st', () => {
    const sunday = buildDayPlan({ ...base, date: new Date(2027, 0, 10, 8) })
    expect(sunday.some((p) => p.kind === 'exam-weekly' && p.minutes === 90)).toBe(true)
    const first = buildDayPlan({ ...base, date: new Date(2027, 1, 1, 8) })
    expect(first.some((p) => p.kind === 'exam-monthly' && p.minutes === 120)).toBe(true)
  })

  it('marks Learn items as held when the new-card limit is reached', () => {
    const plan = buildDayPlan({ ...base, newLimitReached: true })
    expect(plan.filter((p) => p.kind === 'learn').every((p) => p.held)).toBe(true)
  })

  it('falls back to the deep module when there is no separate broad module', () => {
    const plan = buildDayPlan({ ...base, broadModule: undefined })
    expect(plan.some((p) => p.label === 'Learn (broad)')).toBe(false)
  })

  it('locks new lessons until reviews are cleared or 25 minutes are done', () => {
    expect(newLessonsUnlocked(12, 10)).toBe(false)
    expect(newLessonsUnlocked(12, 25)).toBe(true)
    expect(newLessonsUnlocked(0, 0)).toBe(true)
    expect(estimateReviewMinutes(100, 2, 3)).toBe(Math.ceil(20 + 6 + 4.5))
  })
})

function cand(stepId: string, lessonId: string, moduleId: string, extra: Partial<QuickCandidate> = {}): QuickCandidate {
  return { stepId, lessonId, moduleId, lessonDue: false, wrongBefore: false, unsureRight: false, oldModule: false, ...extra }
}

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

describe('quick-session mix', () => {
  it('weights ×3 due, ×2 wrong before, ×1.5 right-but-unsure', () => {
    expect(weightOf(cand('a', 'l', 'm'))).toBe(1)
    expect(weightOf(cand('a', 'l', 'm', { lessonDue: true }))).toBe(3)
    expect(weightOf(cand('a', 'l', 'm', { lessonDue: true, wrongBefore: true, unsureRight: true }))).toBe(9)
  })

  it('sizes sessions at 8–15 items', () => {
    expect(quickCount(5)).toBe(8)
    expect(quickCount(10)).toBe(12)
    expect(quickCount(15)).toBe(15)
  })

  it('never puts more than two items from one lesson in a row', () => {
    const pool = [
      ...Array.from({ length: 10 }, (_, i) => cand(`a${i}`, 'LA', 'm0')),
      ...Array.from({ length: 3 }, (_, i) => cand(`b${i}`, 'LB', 'm0')),
    ]
    for (let s = 1; s < 30; s++) {
      const ids = buildQuickSession(pool, 8, seeded(s))
      expect(ids).toHaveLength(8)
      const lessons = ids.map((id) => pool.find((c) => c.stepId === id)!.lessonId)
      // With 3 B items at most, a valid order exists whenever A ≤ 2·(B+1); check runs where possible.
      const bCount = lessons.filter((l) => l === 'LB').length
      if (lessons.length - bCount <= 2 * (bCount + 1)) {
        for (let i = 2; i < lessons.length; i++) expect(lessons[i] === lessons[i - 1] && lessons[i] === lessons[i - 2]).toBe(false)
      }
    }
  })

  it('alternates modules when it can', () => {
    const items = [cand('a1', 'LA', 'm0'), cand('a2', 'LA', 'm0'), cand('b1', 'LB', 'math'), cand('b2', 'LB', 'math')]
    const mods = interleave(items).map((c) => c.moduleId)
    expect(mods).toEqual(['m0', 'math', 'm0', 'math'])
  })

  it('takes about 20% from modules finished over a month ago', () => {
    const pool = [
      ...Array.from({ length: 30 }, (_, i) => cand(`r${i}`, `L${i % 6}`, 'm1')),
      ...Array.from({ length: 30 }, (_, i) => cand(`o${i}`, `O${i % 6}`, 'm0', { oldModule: true })),
    ]
    const ids = buildQuickSession(pool, 15, seeded(7))
    expect(ids.filter((id) => id.startsWith('o')).length).toBe(3)
  })

  it('favours heavily weighted items', () => {
    const pool = [cand('due', 'L1', 'm0', { lessonDue: true, wrongBefore: true }), ...Array.from({ length: 30 }, (_, i) => cand(`x${i}`, `L${i}`, 'm0'))]
    let hits = 0
    for (let s = 1; s <= 200; s++) if (buildQuickSession(pool, 8, seeded(s)).includes('due')) hits++
    // Weight 6 vs 1: should be picked far more often than the ~26% a uniform draw gives.
    expect(hits / 200).toBeGreaterThan(0.6)
  })
})

const kinds = (plan: PlanItem[]) => plan.map((p) => p.kind)

describe('daily check-in: energy', () => {
  it('tired swaps deep-module lessons for practice, keeps the broad module', () => {
    const plan = buildDayPlan({ ...base, energy: 'tired' })
    expect(plan.filter((p) => p.kind === 'learn').map((p) => p.moduleId)).toEqual(['nutr'])
    expect(plan.filter((p) => p.kind === 'practice').every((p) => p.moduleId === 'm1')).toBe(true)
    expect(plan.find((p) => p.key === 'learn-1')!.reason).toMatch(/tired/)
    expect(plan[0].kind).toBe('review')
  })

  it('tired keeps lessons when nothing is finished yet to practise', () => {
    const plan = buildDayPlan({ ...base, energy: 'tired', canPractise: false })
    expect(plan.filter((p) => p.kind === 'learn' && p.moduleId === 'm1').length).toBe(3)
  })

  it('fresh puts deep lessons first, straight after review, with Blocks in order', () => {
    const plan = buildDayPlan({ ...base, energy: 'fresh' })
    expect(kinds(plan)).toEqual(['review', 'learn', 'learn', 'learn', 'practice', 'practice', 'learn', 'evening-recall', 'close'])
    expect(plan.slice(1, 4).every((p) => p.moduleId === 'm1')).toBe(true)
    expect(plan.map((p) => p.block)).toEqual([1, 2, 3, 4, 5, 6, 7, 7, 7])
  })

  it('fresh on a 2-hour day: review, then Learn before Practice, same minutes', () => {
    const plan = buildDayPlan({ ...base, choice: { kind: '2h' }, energy: 'fresh' })
    expect(plan.map((p) => [p.kind, p.minutes, p.block])).toEqual([
      ['review', 25, 1],
      ['learn', 25, 1],
      ['learn', 30, 2],
      ['practice', 25, 2],
      ['close', 5, 2],
    ])
    expect(planMinutes(plan)).toBe(planMinutes(buildDayPlan({ ...base, choice: { kind: '2h' } })))
  })

  it('fresh on a short day with nothing due: the lesson before the Quick session', () => {
    const plan = buildDayPlan({ ...base, choice: { kind: '30m' }, reviewMinutesNeeded: 0, energy: 'fresh' })
    expect(kinds(plan)).toEqual(['learn', 'quick', 'close'])
  })
})

describe('daily check-in: carried-over Blocks', () => {
  const from = '2027-01-05'

  it('unfinished items go straight after review, in place of a matching Block', () => {
    const plan = buildDayPlan({ ...base, carried: [{ kind: 'practice', moduleId: 'm1', label: 'Practice', minutes: 50, from }] })
    expect(plan[0].kind).toBe('review')
    expect(plan[1]).toMatchObject({ kind: 'practice', carriedFrom: from, block: 2 })
    expect(plan[1].reason).toMatch(/Tuesday/)
    // Same shape: still 7 Blocks, same mix.
    expect(plan.filter((p) => p.kind === 'practice').length).toBe(2)
    expect(plan.at(-1)!.block).toBe(7)
  })

  it('an unfinished exam is added after review and the last Blocks make room', () => {
    const plan = buildDayPlan({ ...base, carried: [{ kind: 'exam-weekly', label: 'Weekly exam', minutes: 90, from }] })
    expect(kinds(plan).slice(0, 2)).toEqual(['review', 'exam-weekly'])
    expect(plan[1].block).toBe(2)
    expect(plan[2].block).toBe(4)
    expect(plan.at(-1)!.block).toBe(7)
  })

  it('short days have no room for carried items', () => {
    const plan = buildDayPlan({ ...base, choice: { kind: '1h' }, carried: [{ kind: 'learn', moduleId: 'm1', label: 'Learn', minutes: 50, from }] })
    expect(plan.some((p) => p.carriedFrom)).toBe(false)
  })

  it('works out what a day left unfinished', () => {
    // Sunday: Review, Learn, Learn, Practice, Learn (broad), weekly exam (2 Blocks), recall, close.
    const plan = adjustPlan(buildDayPlan({ ...base, date: new Date(2027, 0, 10, 8) }), { skipped: ['practice-1'] })
    const done = new Set<PlanItem['kind']>()
    expect(unfinishedItems(plan.map((p) => (p.kind === 'exam-weekly' ? { ...p, done: true } : p)), 3, new Set(), from).some((c) => c.kind === 'exam-weekly')).toBe(false)
    const left = unfinishedItems(plan, 3, done, from)
    // Blocks 1–3 done; review and closing items never roll; the skipped Block doesn't either.
    expect(left.map((c) => [c.kind, c.moduleId])).toEqual([
      ['learn', 'nutr'],
      ['exam-weekly', undefined],
    ])
    expect(left.every((c) => c.from === from)).toBe(true)
    expect(unfinishedItems(plan, 3, new Set(['exam-weekly']), from).map((c) => c.kind)).toEqual(['learn'])
  })

  it('counts Blocks from the timer, or from logged minutes when the timer wasn’t used', () => {
    expect(blocksDoneFrom(3, 0, 50)).toBe(3)
    expect(blocksDoneFrom(0, 125, 50)).toBe(3)
    expect(blocksDoneFrom(1, 30, 50)).toBe(1)
  })
})

describe('daily check-in: adjusting the plan', () => {
  it('skips and swaps Blocks, shortens review but never removes it', () => {
    const plan = adjustPlan(buildDayPlan(base), {
      skipped: ['learn-2', 'review-1'],
      swapped: { 'learn-1': 'read' },
      shortened: { 'review-1': 15 },
    })
    expect(plan.find((p) => p.key === 'learn-2')!.skipped).toBe(true)
    expect(plan.find((p) => p.key === 'review-1')).toMatchObject({ minutes: 15, fullMinutes: 50 })
    expect(plan.find((p) => p.key === 'review-1')!.skipped).toBeUndefined()
    expect(plan.find((p) => p.key === 'learn-1')).toMatchObject({ kind: 'read', label: 'Read', swappedFrom: 'learn' })
    expect(planMinutes(plan)).toBe(planMinutes(buildDayPlan(base)) - 50 - 35)
  })

  it('"I only have 20 minutes now": review shortened, never dropped', () => {
    const due = buildShortPlan({ reviewMinutesNeeded: 40, deepModule: 'm1' })
    expect(kinds(due)).toEqual(['review', 'quick'])
    expect(planMinutes(due)).toBe(20)
    expect(kinds(buildShortPlan({ reviewMinutesNeeded: 0, deepModule: 'm1', energy: 'tired' }))).toEqual(['quick'])
    expect(kinds(buildShortPlan({ reviewMinutesNeeded: 0, deepModule: 'm1', canPractise: false }))).toEqual(['learn'])
  })
})
