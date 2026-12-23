import { db } from './db'
import { finishedModules } from './actions'
import { content, examPool, liveModules, moduleLessons, scoredSteps, type Module, type Step } from '../content'
import { buildQuickSession, quickCount, type QuickCandidate } from '../engine/quickMix'
import { drawExam } from '../engine/exam'
import { isLessonDue } from '../engine/lessons'
import { addDays } from '../engine/dates'
import type { PlayerItem } from '../player/Player'
import { shuffle } from '../ui/common'

function toItem(stepId: string): PlayerItem | null {
  const ref = content.steps.get(stepId)
  return ref ? { step: ref.step, lessonId: ref.lesson.id, moduleId: ref.module.id } : null
}

/** Scored steps from every lesson passed so far, with what the quick mix needs to weight them. */
export async function quickCandidates(now = Date.now(), moduleFilter?: string): Promise<QuickCandidate[]> {
  const [progress, results, finished] = await Promise.all([db.lessonProgress.toArray(), db.stepResults.toArray(), finishedModules()])
  const passed = new Map(progress.filter((p) => p.passed).map((p) => [p.id, p]))
  const history = new Map<string, { wrong: boolean; lastRightUnsure: boolean; lastTime: number }>()
  for (const r of results.filter((r) => r.scored).sort((a, b) => a.time - b.time)) {
    const h = history.get(r.stepId) ?? { wrong: false, lastRightUnsure: false, lastTime: 0 }
    if (!r.correct) h.wrong = true
    h.lastRightUnsure = r.correct && r.confidence !== null && r.confidence <= 2
    h.lastTime = r.time
    history.set(r.stepId, h)
  }
  const monthAgo = addDays(now, -30)
  const out: QuickCandidate[] = []
  for (const m of liveModules()) {
    if (moduleFilter && m.id !== moduleFilter) continue
    const old = (finished.get(m.id) ?? Infinity) < monthAgo
    for (const l of moduleLessons(m)) {
      const p = passed.get(l.id)
      if (!p) continue
      for (const s of scoredSteps(l)) {
        const h = history.get(s.id)
        out.push({
          stepId: s.id,
          lessonId: l.id,
          moduleId: m.id,
          lessonDue: isLessonDue(p, now),
          wrongBefore: !!h?.wrong,
          unsureRight: !!h?.lastRightUnsure,
          oldModule: old,
        })
      }
    }
  }
  return out
}

export async function quickSession(minutes: number, moduleFilter?: string): Promise<PlayerItem[]> {
  const cands = await quickCandidates(Date.now(), moduleFilter)
  return buildQuickSession(cands, quickCount(minutes))
    .map(toItem)
    .filter((x): x is PlayerItem => !!x)
}

export function moduleExamItems(m: Module): PlayerItem[] {
  const pool = examPool(m).flatMap((id) => {
    const ref = content.steps.get(id)
    return ref ? [{ id, unitId: ref.unit.id, lessonId: ref.lesson.id }] : []
  })
  return drawExam(pool, m.exam.draw)
    .map(toItem)
    .filter((x): x is PlayerItem => !!x)
}

/** A paper problem from a module, as a notebook step the player can show. */
function problemItem(m: Module, i: number): PlayerItem {
  const p = m.problems[i]
  const step: Step = { id: p.id, type: 'notebook', prompt: p.prompt, modelAnswer: p.solution }
  return { step, lessonId: `${m.id}-problems`, moduleId: m.id }
}

/**
 * Weekly exam: 10 interleaved items from lessons passed so far, two of them paper problems
 * when the modules have any. The teach-back and next week's plan follow in the exam screen.
 */
export async function weeklyExamItems(): Promise<PlayerItem[]> {
  const cands = await quickCandidates()
  const steps = buildQuickSession(cands, 8)
    .map(toItem)
    .filter((x): x is PlayerItem => !!x)
  const passedModules = new Set(cands.map((c) => c.moduleId))
  const passed = new Set((await db.lessonProgress.toArray()).filter((p) => p.passed).map((p) => p.id))
  /** Problems use a whole unit, so they wait until every lesson in it is passed. */
  const unitDone = (m: Module, unitId?: string) => !unitId || !!m.units.find((u) => u.id === unitId)?.lessons.every((l) => passed.has(l.id))
  const problems = liveModules()
    .filter((m) => passedModules.has(m.id))
    .flatMap((m) => m.problems.flatMap((p, i) => (unitDone(m, p.unitId) ? [problemItem(m, i)] : [])))
  const picked = shuffle(problems).slice(0, 10 - steps.length >= 2 ? 2 : Math.max(0, 10 - steps.length))
  return [...steps, ...picked]
}

/** Monthly exam: closed-book across every module with passed lessons, about 30 items. */
export async function monthlyExamItems(): Promise<PlayerItem[]> {
  const cands = await quickCandidates()
  const ids = shuffle(cands.map((c) => c.stepId)).slice(0, 30)
  return ids.map(toItem).filter((x): x is PlayerItem => !!x)
}

/** A lesson the learner has passed, for the weekly teach-back. */
export async function teachBackLesson(): Promise<{ title: string; keyPoints: string[]; moduleId: string } | null> {
  const passed = (await db.lessonProgress.toArray()).filter((p) => p.passed)
  if (!passed.length) return null
  const p = passed[Math.floor(Math.random() * passed.length)]
  const ref = content.lessons.get(p.id)
  if (!ref) return null
  const recall = [...ref.lesson.steps].reverse().find((s) => s.type === 'recall')
  return {
    title: ref.lesson.title,
    keyPoints: recall && recall.type === 'recall' ? recall.keyPoints : ref.lesson.cards.map((c) => c.back),
    moduleId: ref.module.id,
  }
}

export function stepItem(stepId: string): PlayerItem | null {
  return toItem(stepId)
}
