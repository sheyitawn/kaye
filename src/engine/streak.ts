import { addDayKey, dayKey, parseDay } from './dates'

/** Most freezes you can hold at once. */
export const MAX_FREEZES = 2
/** Days in a row that earn one freeze. */
export const FREEZE_EVERY = 7

export interface StreakInfo {
  /** Days in a row, counting today once you've studied. */
  current: number
  best: number
  /** Freezes ready to cover a missed day. */
  freezes: number
  /** Days a freeze covered. */
  frozen: Set<string>
  /** Studied today: the streak is safe. */
  todayDone: boolean
  /** Days in a row still needed for the next freeze (0 when you hold the most). */
  toNextFreeze: number
  /** The last day with study, up to today. */
  lastActive: string | null
}

/**
 * Replays your study history day by day. A day with study extends the streak; every 7 in a
 * row earns a freeze (hold up to 2); a missed day uses a freeze if you have one, otherwise
 * the streak ends. Today only counts once you've studied, and never breaks the streak.
 * `bonus` holds days whose quest chest held a freeze.
 */
export function streakInfo(active: Set<string>, today = dayKey(), bonus: Set<string> = new Set()): StreakInfo {
  let current = 0
  let best = 0
  let freezes = 0
  let run = 0
  const frozen = new Set<string>()
  const days = [...active].filter((d) => d <= today).sort()
  if (days.length) {
    for (let d = days[0]; d <= today; d = addDayKey(d, 1)) {
      if (active.has(d)) {
        current++
        run++
        best = Math.max(best, current)
        if (run >= FREEZE_EVERY) {
          run = 0
          freezes = Math.min(MAX_FREEZES, freezes + 1)
        }
      } else if (d === today) {
        // Today isn't over yet.
      } else if (current > 0 && freezes > 0) {
        freezes--
        frozen.add(d)
      } else {
        current = 0
        run = 0
      }
      if (bonus.has(d)) freezes = Math.min(MAX_FREEZES, freezes + 1)
    }
  }
  return {
    current,
    best,
    freezes,
    frozen,
    todayDone: active.has(today),
    toNextFreeze: freezes >= MAX_FREEZES ? 0 : FREEZE_EVERY - run,
    lastActive: days.length ? days[days.length - 1] : null,
  }
}

export type WeekDayState = 'done' | 'frozen' | 'missed' | 'today' | 'future'

/** Monday to Sunday of the week holding `today` (or `offset` weeks from it), for the streak strip. */
export function streakWeek(active: Set<string>, frozen: Set<string>, today = dayKey(), offset = 0): { date: string; label: string; state: WeekDayState }[] {
  const dow = (parseDay(today).getDay() + 6) % 7
  const monday = addDayKey(today, offset * 7 - dow)
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDayKey(monday, i)
    const state: WeekDayState = active.has(date) ? 'done' : frozen.has(date) ? 'frozen' : date === today ? 'today' : date > today ? 'future' : 'missed'
    return { date, label: parseDay(date).toLocaleDateString('en-GB', { weekday: 'narrow' }), state }
  })
}
