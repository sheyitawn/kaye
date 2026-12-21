export const ROLLING_WINDOW = 50
/** Below this many answers the window is too small to act on. */
export const MIN_ANSWERS_FOR_POLICY = 20
export const NEW_CARDS_MIN = 10
export const NEW_CARDS_MAX = 20
export const NEW_CARDS_BOOST = 5

export interface ScoredAnswer {
  time: number
  correct: boolean
}

export function rollingAccuracy(answers: ScoredAnswer[], window = ROLLING_WINDOW): { accuracy: number | null; count: number } {
  const recent = [...answers].sort((a, b) => b.time - a.time).slice(0, window)
  if (!recent.length) return { accuracy: null, count: 0 }
  return { accuracy: recent.filter((a) => a.correct).length / recent.length, count: recent.length }
}

export type Zone = 'warming-up' | 'too-easy' | 'target' | 'hold' | 'struggling'

export interface NewCardPolicy {
  limit: number
  zone: Zone
  suggestReview: boolean
  message: string
}

/**
 * Keeps difficulty desirable (target 80–90% success) by adjusting today's new-card limit:
 * above 92% allow more; 80–92% no change; 70–80% hold at the minimum; below 70% halve and
 * suggest a Review session.
 */
export function newCardPolicy(base: number, accuracy: number | null, count: number): NewCardPolicy {
  const b = Math.round(Math.min(NEW_CARDS_MAX, Math.max(NEW_CARDS_MIN, base)))
  if (accuracy === null || count < MIN_ANSWERS_FOR_POLICY)
    return { limit: b, zone: 'warming-up', suggestReview: false, message: 'Not enough answers yet to adjust difficulty.' }
  if (accuracy > 0.92)
    return {
      limit: b + NEW_CARDS_BOOST,
      zone: 'too-easy',
      suggestReview: false,
      message: 'Above 92%: too easy. More new cards allowed, and mixing gets harder.',
    }
  if (accuracy >= 0.8) return { limit: b, zone: 'target', suggestReview: false, message: 'In the 80–92% target zone.' }
  if (accuracy >= 0.7)
    return { limit: NEW_CARDS_MIN, zone: 'hold', suggestReview: false, message: '70–80%: new cards held at the minimum.' }
  return {
    limit: Math.max(1, Math.floor(b / 2)),
    zone: 'struggling',
    suggestReview: true,
    message: 'Below 70%: new cards halved. A Review session will help.',
  }
}

/** Confident (4–5) and wrong: an illusion of knowing. */
export function isIllusion(confidence: number | null | undefined, correct: boolean): boolean {
  return !correct && (confidence ?? 0) >= 4
}
