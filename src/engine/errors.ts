import { addDays, startOfDay } from './dates'

export const ERROR_TYPES = ['concept', 'method', 'algebra', 'units'] as const
export type ErrorType = (typeof ERROR_TYPES)[number]
export const ERROR_TYPE_LABELS: Record<ErrorType, string> = {
  concept: 'Concept',
  method: 'Wrong method',
  algebra: 'Algebra',
  units: 'Units',
}

/** Re-try gaps after an error: +3 days and +2 weeks. Illusions of knowing get +1 day first. */
export const RETRY_DAYS = [3, 14]
export const ILLUSION_RETRY_DAYS = [1, 3, 14]

export type ErrorSource = 'step' | 'problem' | 'notebook' | 'card'

export interface ErrorEntry {
  id?: number
  moduleId: string
  source: ErrorSource
  /** Step, problem or card ID; absent for free notebook entries. */
  refId?: string
  page?: string
  errorType: ErrorType
  note: string
  prompt?: string
  createdAt: number
  retries: number[]
  retryIndex: number
  nextRetry: number
  /** 0 or 1 so it can be indexed. */
  resolved: 0 | 1
  illusion: boolean
  attempts: { time: number; correct: boolean }[]
}

function schedule(now: number, days: number[]): number[] {
  return days.map((d) => startOfDay(addDays(now, d)))
}

export function newErrorEntry(input: {
  moduleId: string
  source: ErrorSource
  refId?: string
  page?: string
  errorType?: ErrorType
  note?: string
  prompt?: string
  illusion?: boolean
  now: number
}): ErrorEntry {
  const retries = schedule(input.now, input.illusion ? ILLUSION_RETRY_DAYS : RETRY_DAYS)
  return {
    moduleId: input.moduleId,
    source: input.source,
    refId: input.refId,
    page: input.page,
    errorType: input.errorType ?? 'concept',
    note: input.note ?? '',
    prompt: input.prompt,
    createdAt: input.now,
    retries,
    retryIndex: 0,
    nextRetry: retries[0],
    resolved: 0,
    illusion: !!input.illusion,
    attempts: [],
  }
}

export const NEVER = 8.64e15

/** A correct re-try moves to the next date (resolved after the last); a wrong one restarts the schedule. */
export function applyRetry(e: ErrorEntry, correct: boolean, now: number): ErrorEntry {
  const attempts = [...e.attempts, { time: now, correct }]
  if (!correct) {
    const retries = schedule(now, RETRY_DAYS)
    return { ...e, attempts, retries, retryIndex: 0, nextRetry: retries[0], resolved: 0 }
  }
  const retryIndex = e.retryIndex + 1
  if (retryIndex >= e.retries.length) return { ...e, attempts, retryIndex, nextRetry: NEVER, resolved: 1 }
  return { ...e, attempts, retryIndex, nextRetry: e.retries[retryIndex] }
}
