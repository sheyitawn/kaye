export const DAY_MS = 24 * 60 * 60 * 1000

/** Local calendar date as YYYY-MM-DD. */
export function dayKey(t: number | Date = Date.now()): string {
  const d = new Date(t)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function parseDay(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function startOfDay(t: number | Date = Date.now()): number {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function endOfDay(t: number | Date = Date.now()): number {
  return startOfDay(t) + DAY_MS - 1
}

/** Same local time-of-day, n calendar days later (DST-safe). */
export function addDays(t: number | Date, n: number): number {
  const d = new Date(t)
  d.setDate(d.getDate() + n)
  return d.getTime()
}

export function addMonths(t: number | Date, n: number): number {
  const d = new Date(t)
  d.setMonth(d.getMonth() + n)
  return d.getTime()
}

export function addDayKey(key: string, n: number): string {
  return dayKey(addDays(parseDay(key), n))
}

/** Whole calendar days from a to b. */
export function daysBetween(a: number | Date, b: number | Date): number {
  return Math.round((startOfDay(b) - startOfDay(a)) / DAY_MS)
}

export function formatRelativeDays(days: number): string {
  if (days <= 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days < 14) return `in ${days} days`
  if (days < 60) return `in ${Math.round(days / 7)} weeks`
  if (days < 365) return `in ${Math.round(days / 30)} months`
  return `in ${(days / 365).toFixed(1)} years`
}

/** Short interval label for a number of days (fractions allowed). */
export function formatInterval(days: number): string {
  const mins = days * 24 * 60
  if (mins < 60) return `${Math.max(1, Math.round(mins))}m`
  if (days < 1) return `${Math.round(mins / 60)}h`
  if (days < 30) return `${Math.round(days)}d`
  if (days < 365) return `${(days / 30).toFixed(days < 90 ? 1 : 0).replace(/\.0$/, '')}mo`
  return `${(days / 365).toFixed(1)}y`
}
