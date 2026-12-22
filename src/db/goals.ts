import { db, type ChestRow } from './db'
import { activeDays, getSettings } from './actions'
import { content } from '../content'
import { addDayKey, dayKey, parseDay } from '../engine/dates'
import { MAX_FREEZES, streakInfo, type StreakInfo } from '../engine/streak'
import {
  DEFAULT_GOAL,
  REVIEW_XP,
  bestRunOf,
  chestFor,
  type ChestTier,
  type Prize,
  questDone,
  questsFor,
  stepXp,
  type DayStats,
  type Quest,
} from '../engine/goals'

function bounds(day: string): [number, number] {
  return [parseDay(day).getTime(), parseDay(addDayKey(day, 1)).getTime()]
}

/**
 * Whether a chest has been opened on its own screen. Ones opened before that screen existed have
 * no tier: they can be opened again, once, and keep what they gave until then.
 */
export function isOpened(c: ChestRow | null | undefined): c is ChestRow & { tier: ChestTier } {
  return !!c?.openedAt && !!c.tier
}

/** Whether a chest opened the day before made this a double XP day. */
export async function isDoubleDay(day: string): Promise<boolean> {
  const [from, to] = bounds(addDayKey(day, -1))
  return (await db.chests.filter((c) => c.extra === 'double' && c.openedAt >= from && c.openedAt < to).count()) > 0
}

/** Flame colours you've found in chests. */
export async function ownedFlames(): Promise<Set<string>> {
  const rows = await db.chests.filter((c) => !!c.flame).toArray()
  return new Set(rows.map((c) => c.flame!))
}

/** XP, answers, reviews, lessons, minutes and recalls for one day. */
export async function dayStats(day = dayKey()): Promise<DayStats> {
  const [start, end] = bounds(day)
  const [doubled, steps, reviews, blocks, answered, lessons, opened] = await Promise.all([
    isDoubleDay(day),
    db.stepResults.where('time').between(start, end, true, false).toArray(),
    db.reviewLog.where('time').between(start, end, true, false).count(),
    db.blocks.where('date').equals(day).toArray(),
    db.tomorrowQs.where('done').equals(1).filter((q) => (q.answeredAt ?? 0) >= start && (q.answeredAt ?? 0) < end).toArray(),
    db.lessonProgress.filter((p) => p.lastDone >= start && p.lastDone < end).count(),
    // A chest's XP counts on the day you open it, whenever you earned it.
    db.chests.filter((c) => c.openedAt >= start && c.openedAt < end).toArray(),
  ])
  const typeOf = (stepId: string) => content.steps.get(stepId)?.step.type
  let xp = reviews * REVIEW_XP
  let recalls = answered.length
  for (const r of steps) {
    const type = typeOf(r.stepId)
    xp += stepXp(r, type)
    if (type === 'recall') recalls++
  }
  for (const q of answered) xp += 10 * (q.score ?? 0)
  return {
    // A double XP day doubles what you earn, not what the chest itself holds.
    xp: Math.round(xp * (doubled ? 2 : 1)) + opened.reduce((a, c) => a + c.xp, 0),
    doubled,
    correct: steps.filter((r) => r.scored && r.correct).length,
    bestRun: bestRunOf(steps),
    reviews,
    lessons,
    minutes: blocks.reduce((a, b) => a + b.minutes, 0),
    recalls,
  }
}

/** The day's goal, quests, progress and chest. */
export interface DailyQuests {
  day: string
  goal: number
  stats: DayStats
  quests: Quest[]
  allDone: boolean
  chest: ChestRow | undefined
}

export async function dailyQuests(day = dayKey()): Promise<DailyQuests> {
  const [start] = bounds(day)
  const [settings, stats, cardsBefore, waiting, chest] = await Promise.all([
    getSettings(),
    dayStats(day),
    db.cardState.filter((c) => c.addedAt < start).count(),
    db.tomorrowQs.filter((q) => q.due <= day && q.createdAt < start && (!q.done || (q.answeredAt ?? 0) >= start)).count(),
    db.chests.get(day),
  ])
  const goal = settings.dailyGoal ?? DEFAULT_GOAL
  const quests = questsFor(day, { goal, hasCards: cardsBefore >= 10, hasRecalls: waiting >= 3 })
  return { day, goal, stats, quests, allDone: quests.every((q) => questDone(q, stats)), chest }
}

/**
 * Days a freeze came out of a chest, for the streak replay. It counts from the day the chest was
 * opened, so a chest opened late can't rescue a streak that had already ended.
 */
export async function chestFreezeDays(): Promise<Set<string>> {
  const days = new Set<string>()
  await db.chests.each((c) => {
    if (c.freeze) days.add(dayKey(new Date(c.openedAt)))
    if (c.earlierFreeze) days.add(c.earlierFreeze)
  })
  return days
}

/** The streak, counting freezes found in chests. */
export async function currentStreak(today = dayKey()): Promise<StreakInfo> {
  const [active, bonus] = await Promise.all([activeDays(), chestFreezeDays()])
  return streakInfo(active, today, bonus)
}

/** Keeps a finished day's chest, unopened, so it's still there tomorrow. */
export async function earnChest(day: string): Promise<void> {
  await db.transaction('rw', db.chests, async () => {
    if (!(await db.chests.get(day))) await db.chests.add({ date: day, openedAt: 0, xp: 0, freeze: false })
  })
}

/** What a day's chest will hold if you open it now. */
export async function peekPrize(day: string, now = Date.now()): Promise<Prize> {
  const today = dayKey(now)
  const [streak, flames, doubled, before] = await Promise.all([
    currentStreak(today),
    ownedFlames(),
    isDoubleDay(addDayKey(today, 1)),
    db.chests.filter((c) => !!c.tier).count(),
  ])
  return chestFor(day, { freezes: streak.freezes, maxFreezes: MAX_FREEZES, flames, doubled, first: before === 0 })
}

/** A day's chest for the opening screen: ready to open, opened before, or not earned. */
export async function chestToOpen(day: string): Promise<{ row: ChestRow | null; prize: Prize | null }> {
  const row = (await db.chests.get(day)) ?? null
  if (isOpened(row)) return { row, prize: null }
  if (!row && !(await dailyQuests(day)).allDone) return { row: null, prize: null }
  return { row, prize: await peekPrize(day) }
}

/** Opens a day's chest, once: one already earned, or today's as soon as its quests are done. */
export async function openChest(day = dayKey(), now = Date.now()): Promise<ChestRow | null> {
  const kept = await db.chests.get(day)
  if (isOpened(kept)) return kept
  if (!kept && !(await dailyQuests(day)).allDone) return null
  const { tier, xp, extra, flame } = await peekPrize(day, now)
  // A freeze from the first time round may already have saved a day, so it stays counted.
  const earlierFreeze = kept?.freeze ? dayKey(new Date(kept.openedAt)) : undefined
  const row: ChestRow = { date: day, openedAt: now, xp, freeze: extra === 'freeze', tier, extra, ...(flame && { flame }), ...(earlierFreeze && { earlierFreeze }) }
  await db.chests.put(row)
  return row
}

/** Days whose chest you've earned and not opened yet, oldest first. */
export async function waitingChests(): Promise<string[]> {
  const rows = await db.chests.filter((c) => !isOpened(c)).toArray()
  return rows.map((c) => c.date).sort()
}
