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

/** Days whose chest held a freeze, for the streak replay. */
export async function chestFreezeDays(): Promise<Set<string>> {
  const days = new Set<string>()
  await db.chests.each((c) => {
    if (c.freeze) days.add(c.date)
  })
  return days
}

/** The streak, counting freezes found in chests. */
export async function currentStreak(today = dayKey()): Promise<StreakInfo> {
  const [active, bonus] = await Promise.all([activeDays(), chestFreezeDays()])
  return streakInfo(active, today, bonus)
}

/**
 * Opens today's chest once all three quests are done. A freeze only goes in when there's a
 * free slot; otherwise the chest holds 10 more XP instead.
 */
export async function openChest(day = dayKey(), now = Date.now()): Promise<ChestRow | null> {
  const q = await dailyQuests(day)
  if (!q.allDone) return null
  if (q.chest) return q.chest
  const prize = chestFor(day)
  const streak = await currentStreak(day)
  const freeze = prize.freeze && streak.freezes < MAX_FREEZES
  const row: ChestRow = { date: day, openedAt: now, xp: prize.xp + (prize.freeze && !freeze ? 10 : 0), freeze }
  await db.chests.put(row)
  return row
}
