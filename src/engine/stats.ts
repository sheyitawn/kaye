import { addDayKey, dayKey } from './dates'

/** Consecutive study days ending today (or yesterday, if nothing is logged yet today). */
export function streak(activeDays: Set<string>, today = dayKey()): number {
  let day = activeDays.has(today) ? today : addDayKey(today, -1)
  let n = 0
  while (activeDays.has(day)) {
    n++
    day = addDayKey(day, -1)
  }
  return n
}

export interface ReviewLogLike {
  time: number
  rating: number
  stateBefore: number
}

/**
 * Measured retention: share of reviews of cards already in the review state (not new or
 * learning) that were recalled (rated Hard or better). This is what FSRS targets at 0.90.
 */
export function measuredRetention(logs: ReviewLogLike[], since = 0): { retention: number | null; count: number } {
  const relevant = logs.filter((l) => l.time >= since && l.stateBefore === 2)
  if (!relevant.length) return { retention: null, count: 0 }
  return { retention: relevant.filter((l) => l.rating > 1).length / relevant.length, count: relevant.length }
}

/** 0–4 intensity for the calendar heatmap. */
export function heatLevel(minutes: number): number {
  if (minutes <= 0) return 0
  if (minutes < 30) return 1
  if (minutes < 120) return 2
  if (minutes < 300) return 3
  return 4
}
