import { content } from '../content'
import type { Outcome, PlayerItem } from '../player/Player'

/** An exam in progress, kept on this device for a day, so a closed app doesn't cost the answers given so far. */
interface Draft {
  at: number
  ids: string[]
  done: Omit<Outcome, 'item'>[]
}

const DAY = 86_400_000
const keyOf = (kind: string, moduleId?: string) => `kaye-exam-${kind}-${moduleId ?? 'all'}`

export function readExamDraft(kind: string, moduleId?: string, now = Date.now()): { items: PlayerItem[]; outcomes: Outcome[] } | null {
  try {
    const d = JSON.parse(localStorage.getItem(keyOf(kind, moduleId)) ?? 'null') as Draft | null
    if (!d || now - d.at > DAY || !d.done.length || d.done.length >= d.ids.length) return null
    const items = d.ids.map((id) => content.steps.get(id)).map((ref) => ref && { step: ref.step, lessonId: ref.lesson.id, moduleId: ref.module.id })
    // A question changed or went away in an update: better a fresh exam than a crooked one.
    if (items.some((x) => !x)) return null
    return { items: items as PlayerItem[], outcomes: d.done.map((o, i) => ({ ...o, item: items[i]! })) }
  } catch {
    return null
  }
}

export function writeExamDraft(kind: string, moduleId: string | undefined, items: PlayerItem[], outcomes: Outcome[], now = Date.now()) {
  try {
    const d: Draft = { at: now, ids: items.map((i) => i.step.id), done: outcomes.map(({ item: _, ...o }) => o) }
    localStorage.setItem(keyOf(kind, moduleId), JSON.stringify(d))
  } catch {
    // Storage is full or blocked: the exam still works, it just can't be resumed.
  }
}

export function clearExamDraft(kind: string, moduleId?: string) {
  try {
    localStorage.removeItem(keyOf(kind, moduleId))
  } catch {
    // Nothing to clear.
  }
}
