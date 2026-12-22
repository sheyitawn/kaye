/**
 * The daily loop: an XP goal, three quests drawn fresh each day, and a chest for finishing all
 * three. Quests favour what makes memory stick (reviews, answering from memory), not just volume.
 */

export const DAILY_GOALS = [
  { xp: 30, label: 'Easy' },
  { xp: 60, label: 'Steady' },
  { xp: 100, label: 'Strong' },
  { xp: 150, label: 'All in' },
] as const
export const DEFAULT_GOAL = 60

/** XP per flashcard reviewed. */
export const REVIEW_XP = 3

/** What a day held, for XP and quests. */
export interface DayStats {
  xp: number
  /** Auto-checked answers you got right. */
  correct: number
  /** Most auto-checked answers right in a row. */
  bestRun: number
  /** Flashcards reviewed. */
  reviews: number
  /** Lessons finished. */
  lessons: number
  /** Minutes of study logged. */
  minutes: number
  /** Answers from memory: tomorrow questions and recall steps. */
  recalls: number
  /** A chest made this a double XP day (already counted in `xp`). */
  doubled: boolean
}

export const EMPTY_STATS: DayStats = { xp: 0, correct: 0, bestRun: 0, reviews: 0, lessons: 0, minutes: 0, recalls: 0, doubled: false }

export type QuestKind = 'xp' | 'correct' | 'run' | 'reviews' | 'lesson' | 'minutes' | 'recall'

export interface Quest {
  kind: QuestKind
  target: number
  title: string
  icon: string
}

/** What was possible at the start of the day, so the draw stays the same all day. */
export interface QuestOptions {
  goal: number
  /** At least 10 cards in the deck before today. */
  hasCards: boolean
  /** At least 3 tomorrow questions waiting at the start of today. */
  hasRecalls: boolean
}

/** A small seeded generator, so the same date always draws the same quests. */
export function seeded(seed: string): () => number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Today's three quests: the XP goal, then two drawn by date from what's possible. */
export function questsFor(day: string, o: QuestOptions): Quest[] {
  const pool: Quest[] = [
    { kind: 'correct', target: 15, title: 'Get 15 answers right', icon: 'check' },
    { kind: 'run', target: 5, title: 'Get 5 right in a row', icon: 'bolt' },
    { kind: 'lesson', target: 1, title: 'Finish a lesson', icon: 'path' },
    { kind: 'minutes', target: 20, title: 'Study for 20 minutes', icon: 'clock' },
  ]
  if (o.hasCards) pool.push({ kind: 'reviews', target: 10, title: 'Review 10 cards', icon: 'review' })
  if (o.hasRecalls) pool.push({ kind: 'recall', target: 3, title: 'Answer 3 from memory', icon: 'sparkle' })
  const rnd = seeded(`quests:${day}`)
  const picked: Quest[] = []
  while (picked.length < 2 && pool.length) picked.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0])
  return [{ kind: 'xp', target: o.goal, title: `Earn ${o.goal} XP`, icon: 'star' }, ...picked]
}

const STAT: Record<QuestKind, Exclude<keyof DayStats, 'doubled'>> = {
  xp: 'xp',
  correct: 'correct',
  run: 'bestRun',
  reviews: 'reviews',
  lesson: 'lessons',
  minutes: 'minutes',
  recall: 'recalls',
}

export function questProgress(q: Quest, s: DayStats): number {
  return Math.min(q.target, Math.floor(s[STAT[q.kind]]))
}

export function questDone(q: Quest, s: DayStats): boolean {
  return questProgress(q, s) >= q.target
}

/** How good a chest is; its looks give it away as you tap it open. */
export type ChestTier = 'wood' | 'silver' | 'gold'
/** What a chest can hold besides XP. */
export type ChestExtra = 'double' | 'flame' | 'freeze' | 'jackpot'

/** Streak flame colours to collect from chests. */
export const FLAMES = [
  { id: 'ocean', name: 'Ocean' },
  { id: 'violet', name: 'Violet' },
  { id: 'rose', name: 'Rose' },
  { id: 'ice', name: 'Ice' },
  { id: 'ruby', name: 'Ruby' },
  { id: 'prism', name: 'Prism' },
] as const
export const flameName = (id?: string): string => FLAMES.find((f) => f.id === id)?.name ?? 'Ember'

export interface Prize {
  tier: ChestTier
  xp: number
  extra: ChestExtra | null
  flame?: string
}

/** What you already have, so a chest never holds something you can't use. */
export interface PrizeContext {
  freezes: number
  maxFreezes: number
  flames: Set<string>
  /** Tomorrow is already a double XP day. */
  doubled: boolean
  /** The first chest of this kind you open: always a flame. */
  first: boolean
}

/**
 * A day's chest, the same however often you look. About half are wooden (20–40 XP), four in ten
 * silver (a new flame colour, or double XP tomorrow) and one in seven gold (a 100–150 XP
 * jackpot, or a streak freeze, about one chest in seventeen).
 */
export function chestFor(day: string, have: PrizeContext): Prize {
  const rnd = seeded(`chest:${day}`)
  const roll = rnd()
  const small = 20 + Math.floor(rnd() * 5) * 5
  const big = 100 + Math.floor(rnd() * 6) * 10
  const left = FLAMES.filter((f) => !have.flames.has(f.id))
  const pick = left[Math.floor(rnd() * left.length)]
  const flame = (): Prize => ({ tier: 'silver', xp: small, extra: 'flame', flame: pick.id })
  const double = (): Prize => ({ tier: 'silver', xp: small, extra: 'double' })

  if (have.first && pick) return flame()
  if (roll < 0.06 && have.freezes < have.maxFreezes) return { tier: 'gold', xp: 50, extra: 'freeze' }
  if (roll < 0.14) return { tier: 'gold', xp: big, extra: 'jackpot' }
  if (roll < 0.52) {
    const wantsFlame = roll < 0.33
    if (pick && (wantsFlame || have.doubled)) return flame()
    if (!have.doubled) return double()
    return { tier: 'silver', xp: 60, extra: null }
  }
  return { tier: 'wood', xp: small, extra: null }
}

/** XP for one answered step: 10 per right answer (partial credit counts), 5 per self-marked recall or notebook step. */
export function stepXp(r: { scored: boolean; score: number }, type?: string): number {
  if (r.scored) return 10 * r.score
  return type === 'recall' || type === 'notebook' ? 5 : 0
}

/** Most auto-checked answers right in a row, in time order. */
export function bestRunOf(results: { time: number; scored: boolean; correct: boolean }[]): number {
  let run = 0
  let best = 0
  for (const r of [...results].sort((a, b) => a.time - b.time)) {
    if (!r.scored) continue
    run = r.correct ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best
}
