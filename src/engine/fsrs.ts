import { DefaultScheduler, Rating, type DefaultSchedulerCard } from 'ts-fsrs'

/**
 * Flashcard scheduling through the official ts-fsrs library (default FSRS model and
 * parameters, interval fuzz on). Kàyé never hand-rolls FSRS maths.
 */
type Scheduler = DefaultScheduler<'FSRS-7'>
/** FSRS-7 card (the library default; it adds a fast-stability field to FSRS-6). */
export type FsrsCard = DefaultSchedulerCard<'FSRS-7'>
export type Grade = 1 | 2 | 3 | 4

export const GRADES: { grade: Grade; label: string; key: string }[] = [
  { grade: Rating.Again as Grade, label: 'Again', key: '1' },
  { grade: Rating.Hard as Grade, label: 'Hard', key: '2' },
  { grade: Rating.Good as Grade, label: 'Good', key: '3' },
  { grade: Rating.Easy as Grade, label: 'Easy', key: '4' },
]

/** FSRS card states: 0 new, 1 learning, 2 review, 3 relearning. */
export const STATE_NEW = 0
export const STATE_REVIEW = 2

const cache = new Map<string, Promise<Scheduler>>()

export function getScheduler(desiredRetention = 0.9, enableFuzz = true): Promise<Scheduler> {
  const key = `${desiredRetention}|${enableFuzz}`
  let s = cache.get(key)
  if (!s) {
    s = DefaultScheduler<'FSRS-7'>({ desiredRetention, enableFuzz })
    cache.set(key, s)
  }
  return s
}

/** Cards loaded from a JSON backup have ISO strings where FSRS expects Dates. */
export function rehydrate(card: FsrsCard): FsrsCard {
  const c = card as unknown as Record<string, unknown>
  const out: Record<string, unknown> = { ...c }
  for (const k of ['dueAt', 'lastReviewAt']) {
    const v = c[k]
    if (typeof v === 'string' || typeof v === 'number') out[k] = new Date(v)
  }
  return out as unknown as FsrsCard
}

export async function newFsrsCard(now: Date, desiredRetention = 0.9): Promise<FsrsCard> {
  const s = await getScheduler(desiredRetention)
  return s.newCard({ now })
}

export interface ReviewOutcome {
  card: FsrsCard
  due: number
  state: number
  log: {
    rating: Grade
    stateBefore: number
    elapsedDays: number
    scheduledDays: number
    predictedRecall: number | null
  }
}

export async function reviewFsrsCard(
  card: FsrsCard,
  grade: Grade,
  now: Date,
  desiredRetention = 0.9,
): Promise<ReviewOutcome> {
  const s = await getScheduler(desiredRetention)
  const before = rehydrate(card)
  const predictedRecall = retrievability(s, before, now)
  const elapsedDays = before.lastReviewAt ? Math.max(0, s.chrono.difference(before.lastReviewAt, now)) : 0
  const result = s.review({ card: before, grade, now })
  const next = result.card as FsrsCard
  return {
    card: next,
    due: new Date(next.dueAt).getTime(),
    state: next.state,
    log: {
      rating: grade,
      stateBefore: before.state,
      elapsedDays,
      scheduledDays: next.scheduledDays,
      predictedRecall,
    },
  }
}

export interface PreviewItem {
  grade: Grade
  label: string
  due: number
  days: number
}

/** What each rating would do to the next review date, shown on the buttons before you choose. */
export async function previewFsrsCard(card: FsrsCard, now: Date, desiredRetention = 0.9): Promise<PreviewItem[]> {
  const s = await getScheduler(desiredRetention)
  const items: PreviewItem[] = []
  for (const p of s.preview({ card: rehydrate(card), now })) {
    const due = new Date(p.card.dueAt).getTime()
    items.push({
      grade: p.grade as Grade,
      label: GRADES.find((g) => g.grade === p.grade)?.label ?? String(p.grade),
      due,
      days: (due - now.getTime()) / 86_400_000,
    })
  }
  return items
}

function retrievability(s: Scheduler, card: FsrsCard, now: Date): number | null {
  if (card.state === STATE_NEW || !card.lastReviewAt) return null
  try {
    const elapsed = Math.max(0, s.chrono.difference(card.lastReviewAt, now))
    const r = s.model.forgettingCurve(card as never, elapsed)
    return Number.isFinite(r) ? r : null
  } catch {
    return null
  }
}

/** Predicted recall right now, for the Progress screen. */
export async function currentRecall(card: FsrsCard, now: Date, desiredRetention = 0.9): Promise<number | null> {
  const s = await getScheduler(desiredRetention)
  return retrievability(s, rehydrate(card), now)
}
