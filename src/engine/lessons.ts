import { addDays, startOfDay, endOfDay } from './dates'

/** Re-check gaps after a lesson reaches mastery 1, 2, 3, 4 and 5. */
export const RECHECK_DAYS = [1, 3, 7, 21, 60] as const
/** Gap once a lesson is at mastery 5 and passes again. */
export const MAINTENANCE_DAYS = 120
export const LESSON_PASS = 0.7
export const MAX_MASTERY = 5

export interface LessonProgress {
  id: string
  moduleId: string
  attempts: number
  bestAccuracy: number
  lastAccuracy: number
  mastery: number
  passed: boolean
  firstPassedAt: number | null
  lastDone: number
  /** Start of the day the next re-check is due; null until first passed. */
  nextDue: number | null
}

function dueIn(now: number, days: number): number {
  return startOfDay(addDays(now, days))
}

export function isLessonDue(p: LessonProgress | undefined, now = Date.now()): boolean {
  return !!p && p.passed && p.nextDue !== null && p.nextDue <= endOfDay(now)
}

/**
 * Lessons are spaced like cards. First pass: mastery 1, re-check tomorrow. Each due re-check
 * passed raises mastery by one (max 5) and moves to the next gap (+1, +3, +7, +21, +60 days).
 * A failed attempt (below 70%) after passing drops one level and brings the date forward to
 * tomorrow. Redoing a lesson before it's due is practice: it doesn't raise mastery.
 */
export function applyLessonResult(
  prev: LessonProgress | undefined,
  input: { id: string; moduleId: string; accuracy: number; now: number },
): LessonProgress {
  const { id, moduleId, accuracy, now } = input
  const pass = accuracy >= LESSON_PASS
  const base: LessonProgress = prev ?? {
    id,
    moduleId,
    attempts: 0,
    bestAccuracy: 0,
    lastAccuracy: 0,
    mastery: 0,
    passed: false,
    firstPassedAt: null,
    lastDone: now,
    nextDue: null,
  }
  const next: LessonProgress = {
    ...base,
    attempts: base.attempts + 1,
    bestAccuracy: Math.max(base.bestAccuracy, accuracy),
    lastAccuracy: accuracy,
    lastDone: now,
  }

  if (!base.passed) {
    if (pass) {
      next.passed = true
      next.firstPassedAt = now
      next.mastery = 1
      next.nextDue = dueIn(now, RECHECK_DAYS[0])
    }
    return next
  }

  if (!pass) {
    next.mastery = Math.max(0, base.mastery - 1)
    next.nextDue = dueIn(now, 1)
    return next
  }

  if (!isLessonDue(base, now)) return next // early practice: schedule unchanged

  if (base.mastery >= MAX_MASTERY) {
    next.mastery = MAX_MASTERY
    next.nextDue = dueIn(now, MAINTENANCE_DAYS)
  } else {
    next.mastery = base.mastery + 1
    next.nextDue = dueIn(now, RECHECK_DAYS[next.mastery - 1])
  }
  return next
}

export type LessonState = 'locked' | 'open' | 'done' | 'due'

/**
 * Lessons open in order: a lesson is locked until the one before it has been passed.
 * "Review first" gating of new lessons is applied separately (see newLessonsUnlocked).
 */
export function lessonState(
  p: LessonProgress | undefined,
  previousPassed: boolean,
  now = Date.now(),
): LessonState {
  if (p?.passed) return isLessonDue(p, now) ? 'due' : 'done'
  return previousPassed ? 'open' : 'locked'
}
