export interface QuickCandidate {
  stepId: string
  lessonId: string
  moduleId: string
  /** Its lesson is due for a re-check. */
  lessonDue: boolean
  /** Answered wrong at least once before. */
  wrongBefore: boolean
  /** Last answered right but with confidence 1–2. */
  unsureRight: boolean
  /** From a module finished more than a month ago. */
  oldModule: boolean
}

export const OLD_MODULE_SHARE = 0.2
export const MAX_RUN_FROM_ONE_LESSON = 2

/** ×3 if its lesson is due, ×2 if wrong before, ×1.5 if right but unsure. */
export function weightOf(c: QuickCandidate): number {
  return (c.lessonDue ? 3 : 1) * (c.wrongBefore ? 2 : 1) * (c.unsureRight ? 1.5 : 1)
}

/** Quick session length: 5 min → 8 items, 10 → 12, 15 → 15. */
export function quickCount(minutes: number): number {
  if (minutes <= 5) return 8
  if (minutes <= 10) return 12
  return 15
}

function weightedSample<T>(pool: T[], k: number, weight: (t: T) => number, rng: () => number): T[] {
  const left = [...pool]
  const out: T[] = []
  while (out.length < k && left.length) {
    const total = left.reduce((s, t) => s + weight(t), 0)
    let r = rng() * total
    let idx = 0
    for (; idx < left.length - 1; idx++) {
      r -= weight(left[idx])
      if (r <= 0) break
    }
    out.push(left.splice(idx, 1)[0])
  }
  return out
}

/**
 * Orders the picked items so no lesson appears more than twice in a row, preferring a
 * different lesson (and module) from the previous item whenever one is available.
 */
export function interleave(items: QuickCandidate[]): QuickCandidate[] {
  const left = [...items]
  const out: QuickCandidate[] = []
  const counts = () => {
    const m = new Map<string, number>()
    for (const c of left) m.set(c.lessonId, (m.get(c.lessonId) ?? 0) + 1)
    return m
  }
  // Can the remaining items still be placed with runs of at most two, given the current run?
  const feasible = (m: Map<string, number>, last: string | null, run: number) => {
    let total = 0
    for (const n of m.values()) total += n
    for (const [lesson, n] of m) {
      const others = total - n
      const allowed = MAX_RUN_FROM_ONE_LESSON * (others + 1) - (lesson === last ? run : 0)
      if (n > allowed) return false
    }
    return true
  }
  while (left.length) {
    const prev = out[out.length - 1]
    const run = prev ? (out[out.length - 2]?.lessonId === prev.lessonId ? 2 : 1) : 0
    const preference = [
      (c: QuickCandidate) => !prev || (c.lessonId !== prev.lessonId && c.moduleId !== prev.moduleId),
      (c: QuickCandidate) => !prev || c.lessonId !== prev.lessonId,
      (c: QuickCandidate) => !prev || run < MAX_RUN_FROM_ONE_LESSON || c.lessonId !== prev.lessonId,
    ]
    let idx = -1
    for (const ok of preference) {
      idx = left.findIndex((c, i) => {
        if (!ok(c)) return false
        const m = counts()
        m.set(c.lessonId, m.get(c.lessonId)! - 1)
        if (!m.get(c.lessonId)) m.delete(c.lessonId)
        const newRun = prev && prev.lessonId === c.lessonId ? run + 1 : 1
        return i >= 0 && feasible(m, c.lessonId, newRun)
      })
      if (idx >= 0) break
    }
    if (idx < 0) idx = left.findIndex((c) => !prev || run < MAX_RUN_FROM_ONE_LESSON || c.lessonId !== prev.lessonId)
    if (idx < 0) idx = 0 // only one lesson left: nothing else to place
    out.push(left.splice(idx, 1)[0])
  }
  return out
}

/**
 * Draws a Quick session from scored steps of finished lessons: weighted by due / wrong /
 * unsure, about 20% from modules finished over a month ago, then interleaved.
 */
export function buildQuickSession(candidates: QuickCandidate[], count: number, rng: () => number = Math.random): string[] {
  const old = candidates.filter((c) => c.oldModule)
  const recent = candidates.filter((c) => !c.oldModule)
  const oldTarget = old.length ? Math.max(1, Math.round(count * OLD_MODULE_SHARE)) : 0
  const pickedOld = weightedSample(old, oldTarget, weightOf, rng)
  const pickedRecent = weightedSample(recent, count - pickedOld.length, weightOf, rng)
  let picked = [...pickedOld, ...pickedRecent]
  if (picked.length < count) {
    const rest = old.filter((c) => !picked.includes(c))
    picked = picked.concat(weightedSample(rest, count - picked.length, weightOf, rng))
  }
  // Shuffle before ordering so equal-weight items don't always come out in content order.
  for (let i = picked.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[picked[i], picked[j]] = [picked[j], picked[i]]
  }
  return interleave(picked).map((c) => c.stepId)
}
