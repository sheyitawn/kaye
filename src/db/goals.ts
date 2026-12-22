import { db, type ChestRow } from './db'
import { activeDays, getSettings } from './actions'
import { content } from '../content'
import { addDayKey, dayKey, parseDay } from '../engine/dates'
import { MAX_FREEZES, streakInfo, streakWeek, type StreakInfo, type WeekDayState } from '../engine/streak'
import {
  DEFAULT_GOAL,
  REVIEW_XP,
  bestRunOf,
  chestFor,
  questDone,
  questsFor,
  stepXp,
  type DayStats,
  type Quest,
} from '../engine/goals'

function bounds(day: string): [number, number] {
  return [parseDay(day).getTime(), parseDay(addDayKey(day, 1)).getTime()]
}

/** XP, answers, reviews, lessons, minutes and recalls for one day. */
export async function dayStats(day = dayKey()): Promise<DayStats> {
  const [start, end] = bounds(day)
  const [steps, reviews, blocks, answered, lessons, chest] = await Promise.all([
    db.stepResults.where('time').between(start, end, true, false).toArray(),
    db.reviewLog.where('time').between(start, end, true, false).count(),
    db.blocks.where('date').equals(day).toArray(),
    db.tomorrowQs.where('done').equals(1).filter((q) => (q.answeredAt ?? 0) >= start && (q.answeredAt ?? 0) < end).toArray(),
    db.lessonProgress.filter((p) => p.lastDone >= start && p.lastDone < end).count(),
    db.chests.get(day),
  ])
  const typeOf = (stepId: string) => content.steps.get(stepId)?.step.type
  let xp = reviews * REVIEW_XP + (chest?.xp ?? 0)
  let recalls = answered.length
  for (const r of steps) {
    const type = typeOf(r.stepId)
    xp += stepXp(r, type)
    if (type === 'recall') recalls++
  }
  for (const q of answered) xp += 10 * (q.score ?? 0)
  return {
    xp: Math.round(xp),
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

/**
 * Opens a day's chest, once: one already earned, or today's as soon as its quests are done. A
 * freeze only goes in when there's a free slot; otherwise the chest holds 10 more XP instead.
 */
export async function openChest(day = dayKey(), now = Date.now()): Promise<ChestRow | null> {
  const kept = await db.chests.get(day)
  if (kept?.openedAt) return kept
  if (!kept && !(await dailyQuests(day)).allDone) return null
  const prize = chestFor(day)
  const streak = await currentStreak(dayKey(new Date(now)))
  const freeze = prize.freeze && streak.freezes < MAX_FREEZES
  const row: ChestRow = { date: day, openedAt: now, xp: prize.xp + (prize.freeze && !freeze ? 10 : 0), freeze }
  await db.chests.put(row)
  return row
}

/** One day in the chest strips and calendar. */
export interface ChestDay {
  date: string
  state: WeekDayState
  chest: 'opened' | 'waiting' | null
  xp: number
  freeze: boolean
}

export interface ChestShelf {
  /** Weeks of seven days, Monday first, oldest first; the last one holds today. */
  weeks: ChestDay[][]
  opened: number
  xp: number
  freezes: number
  /** Earned and not opened yet, oldest first. */
  waiting: string[]
}

/** Your chests: the last few weeks day by day, and totals over all time. */
export async function chestShelf(weeks = 1, today = dayKey()): Promise<ChestShelf> {
  const [active, rows, bonus] = await Promise.all([activeDays(), db.chests.toArray(), chestFreezeDays()])
  const byDay = new Map(rows.map((r) => [r.date, r]))
  const { frozen } = streakInfo(active, today, bonus)
  const opened = rows.filter((r) => r.openedAt)
  // Each week as its own strip; earlier weeks are asked for by a day inside them.
  const strips = Array.from({ length: weeks }, (_, i) => streakWeek(active, frozen, today, i - weeks + 1))
  return {
    weeks: strips.map((week) =>
      week.map(({ date, state }) => {
        const r = byDay.get(date)
        return { date, state, chest: r ? (r.openedAt ? 'opened' : 'waiting') : null, xp: r?.xp ?? 0, freeze: !!r?.freeze }
      }),
    ),
    opened: opened.length,
    xp: opened.reduce((a, r) => a + r.xp, 0),
    freezes: opened.filter((r) => r.freeze).length,
    waiting: rows
      .filter((r) => !r.openedAt)
      .map((r) => r.date)
      .sort(),
  }
}
