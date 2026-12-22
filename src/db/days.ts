import { db, type DayRating, type DayRow, type PlanSnapshotItem, type Settings } from './db'
import { getSettings } from './actions'
import { listenedOn } from './listen'
import { addDayKey, dayKey, endOfDay, parseDay, startOfDay } from '../engine/dates'
import {
  blocksDoneFrom,
  unfinishedItems,
  type CarriedItem,
  type Energy,
  type ListenMinutes,
  type PlanItem,
  type PlanKind,
  type TimeChoice,
} from '../engine/queue'

export interface CheckIn {
  choice: TimeChoice
  listenMinutes: ListenMinutes
  energy: Energy
}

/** How yesterday went sets where today's energy question starts. */
export const RATING_ENERGY: Record<DayRating, Energy> = { good: 'fresh', ok: 'normal', hard: 'tired' }
export const RATING_LABEL: Record<DayRating, string> = { good: 'Went well', ok: 'OK', hard: 'Hard going' }

/** Unfinished items only roll from a day this recent. */
const CARRY_WINDOW_DAYS = 7

export function getDay(date = dayKey()): Promise<DayRow | undefined> {
  return db.days.get(date)
}

export interface CheckInDefaults extends CheckIn {
  /** Yesterday's rating, when there was one. */
  yesterday?: DayRating
}

/** Starting answers for the check-in: time from your mode, listening from last time, energy from yesterday. */
export async function checkInDefaults(settings: Settings, date = dayKey()): Promise<CheckInDefaults> {
  const [prev, yesterday] = await Promise.all([db.days.where('date').below(date).last(), db.days.get(addDayKey(date, -1))])
  return {
    choice: settings.mode === 'work' ? { kind: '2h' } : { kind: 'full' },
    listenMinutes: prev?.listenMinutes ?? 0,
    energy: yesterday?.rating ? RATING_ENERGY[yesterday.rating] : 'normal',
    yesterday: yesterday?.rating,
  }
}

export async function examsDoneOn(date: string): Promise<Set<PlanKind>> {
  const rows = await db.exams.where('kind').anyOf('weekly', 'monthly').filter((e) => e.date === date).toArray()
  return new Set(rows.map((e) => (e.kind === 'weekly' ? 'exam-weekly' : 'exam-monthly')))
}

async function minutesOn(date: string): Promise<number> {
  return (await db.blocks.where('date').equals(date).toArray()).reduce((s, b) => s + b.minutes, 0)
}

/** What the last planned day before `date` left unfinished (looking back up to a week). */
export async function carriedInto(date: string, blockMinutes: number): Promise<CarriedItem[]> {
  const prev = await db.days
    .where('date')
    .below(date)
    .reverse()
    .filter((d) => !!d.plan?.length)
    .first()
  if (!prev?.plan) return []
  const gap = Math.round((parseDay(date).getTime() - parseDay(prev.date).getTime()) / 86_400_000)
  if (gap > CARRY_WINDOW_DAYS) return []
  const done = blocksDoneFrom(prev.blocksStarted, await minutesOn(prev.date), blockMinutes)
  return unfinishedItems(prev.plan, done, await examsDoneOn(prev.date), prev.date)
}

/** Saves the check-in. The first one of the day also works out what rolls over. */
export async function saveCheckIn(input: CheckIn, now = Date.now(), reviewMinutes?: number): Promise<void> {
  const date = dayKey(now)
  const existing = await db.days.get(date)
  if (existing) {
    await db.days.put({ ...existing, ...input })
    return
  }
  const s = await getSettings()
  const carried = await carriedInto(date, s.blockMinutes)
  await db.days.put({ date, checkedInAt: now, ...input, carried, skipped: [], swapped: {}, shortened: {}, done: [], short: false, blocksStarted: 0, ...(reviewMinutes !== undefined ? { reviewMinutes } : {}) })
}

async function modifyDay(date: string, fn: (d: DayRow) => void): Promise<void> {
  await db.transaction('rw', db.days, async () => {
    const d = await db.days.get(date)
    if (!d) return
    fn(d)
    await db.days.put(d)
  })
}

export function toggleSkip(key: string, date = dayKey()) {
  return modifyDay(date, (d) => {
    d.skipped = d.skipped.includes(key) ? d.skipped.filter((k) => k !== key) : [...d.skipped, key]
  })
}

export function toggleDone(key: string, date = dayKey()) {
  return modifyDay(date, (d) => {
    const done = d.done ?? []
    d.done = done.includes(key) ? done.filter((k) => k !== key) : [...done, key]
  })
}

export function setSwap(key: string, kind: PlanKind | null, date = dayKey()) {
  return modifyDay(date, (d) => {
    const next = { ...d.swapped }
    if (kind) next[key] = kind
    else delete next[key]
    d.swapped = next
  })
}

export function setShortened(key: string, minutes: number | null, date = dayKey()) {
  return modifyDay(date, (d) => {
    const next = { ...d.shortened }
    if (minutes) next[key] = minutes
    else delete next[key]
    d.shortened = next
  })
}

export function setShort(short: boolean, date = dayKey()) {
  return modifyDay(date, (d) => {
    d.short = short
  })
}

export function noteBlockStarted(block: number, date = dayKey()) {
  return modifyDay(date, (d) => {
    d.blocksStarted = Math.max(d.blocksStarted, block)
  })
}

export function snapshotOf(items: PlanItem[]): PlanSnapshotItem[] {
  return items.map((it) => ({ kind: it.kind, block: it.block, minutes: it.minutes, label: it.label, ...(it.moduleId ? { moduleId: it.moduleId } : {}), ...(it.skipped ? { skipped: true } : {}), ...(it.done ? { done: true } : {}) }))
}

/** Keeps the day's latest plan, so whatever is left unfinished can roll to tomorrow. */
export async function savePlanSnapshot(items: PlanItem[], date = dayKey()): Promise<void> {
  const next = snapshotOf(items)
  await modifyDay(date, (d) => {
    if (JSON.stringify(d.plan) !== JSON.stringify(next)) d.plan = next
  })
}

/** Saves how the day went; tomorrow's check-in starts from it. Works without a check-in too. */
export async function closeDay(rating: DayRating, now = Date.now()): Promise<void> {
  const date = dayKey(now)
  if (!(await db.days.get(date))) {
    const s = await getSettings()
    await saveCheckIn({ choice: s.mode === 'work' ? { kind: '2h' } : { kind: 'full' }, listenMinutes: 0, energy: 'normal' }, now)
  }
  await modifyDay(date, (d) => {
    d.closedAt = now
    d.rating = rating
  })
}

export interface DaySummary {
  blocksDone: number
  minutes: number
  answers: number
  accuracy: number | null
  newCards: number
  /** Listening planned at check-in, and done. */
  listenMinutes: number
  listened: number
  unfinished: CarriedItem[]
}

/** End-of-day numbers. `timerBlocks` is today's count from the Block timer. */
export async function daySummary(timerBlocks: number, now = Date.now()): Promise<DaySummary> {
  const date = dayKey(now)
  const [day, s, minutes, results, newCards, examsDone, listened] = await Promise.all([
    db.days.get(date),
    getSettings(),
    minutesOn(date),
    db.stepResults
      .where('time')
      .between(startOfDay(now), endOfDay(now), true, true)
      .filter((r) => r.scored)
      .toArray(),
    db.cardState.where('addedAt').between(startOfDay(now), endOfDay(now), true, true).count(),
    examsDoneOn(date),
    listenedOn(date),
  ])
  const blocksDone = blocksDoneFrom(Math.max(timerBlocks, day?.blocksStarted ?? 0), minutes, s.blockMinutes)
  return {
    blocksDone,
    minutes,
    answers: results.length,
    accuracy: results.length ? results.reduce((a, r) => a + r.score, 0) / results.length : null,
    newCards,
    listenMinutes: day?.listenMinutes ?? 0,
    listened,
    unfinished: day?.plan ? unfinishedItems(day.plan, blocksDone, examsDone, date) : [],
  }
}
