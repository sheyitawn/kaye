import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { drawExam, type ExamCandidate } from '../src/engine/exam'
import { addModule, content, examPool, joinModule } from '../src/content'
import { clearExamDraft, readExamDraft, writeExamDraft } from '../src/db/examDraft'

// The big modules load on their own in the app; here they're needed at once.
const files = import.meta.glob('../content/modules/*/*.json', { eager: true, import: 'default' }) as Record<string, unknown>
for (const id of new Set(Object.keys(files).map((p) => p.split('/')[3]))) addModule(content, id, joinModule(Object.fromEntries(Object.entries(files).filter(([p]) => p.split('/')[3] === id))))

const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
const pool: ExamCandidate[] = [4, 30, 11].flatMap((lessons, u) => Array.from({ length: lessons * 2 }, (_, i) => ({ id: `u${u}-l${i >> 1}-q${i % 2}`, unitId: `u${u}`, lessonId: `u${u}-l${i >> 1}` })))
const count = <T,>(list: T[]) => [...list.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<T, number>()).values()]
const of = (ids: string[]) => ids.map((id) => pool.find((c) => c.id === id)!)

describe('module exam', () => {
  it('asks every unit equally often, however long the unit is', () => {
    for (let s = 1; s <= 50; s++) {
      const ids = drawExam(pool, 12, seeded(s))
      expect(new Set(ids).size).toBe(12)
      expect(count(of(ids).map((c) => c.unitId))).toEqual([4, 4, 4])
      expect(Math.max(...count(of(ids).map((c) => c.lessonId)))).toBe(1)
    }
  })

  it('uses a lesson twice only when its unit has run out of others', () => {
    const ids = drawExam(pool, 18, seeded(3))
    const small = of(ids).filter((c) => c.unitId === 'u0')
    expect(small).toHaveLength(6)
    expect(count(small.map((c) => c.lessonId)).sort()).toEqual([1, 1, 2, 2])
  })

  it('takes everything when there is less than asked for, and stops', () => {
    expect(drawExam(pool.slice(0, 5), 20, seeded(1)).sort()).toEqual(pool.slice(0, 5).map((c) => c.id).sort())
    expect(drawExam([], 20)).toEqual([])
  })

  it('does not come in the order of the units', () => {
    const units = of(drawExam(pool, 30, seeded(9))).map((c) => c.unitId)
    expect(units).not.toEqual([...units].sort())
  })

  it('every open exam can be filled, and its own questions cover every lesson', () => {
    expect(content.modules.get('math')!.exam.pool.length).toBeGreaterThan(300)
    for (const m of content.modules.values()) {
      if (m.coming.length) continue
      expect(examPool(m).length, m.id).toBeGreaterThanOrEqual(m.exam.draw)
      if (!m.exam.pool.length) continue
      expect(new Set(m.exam.pool).size, m.id).toBe(m.exam.pool.length)
      const lessons = new Set(m.exam.pool.map((id) => content.steps.get(id)!.lesson.id))
      for (const l of m.units.flatMap((u) => u.lessons)) expect(lessons.has(l.id), l.id).toBe(true)
      for (const id of m.exam.pool) {
        const s = content.steps.get(id)!.step
        const text = 'prompt' in s ? s.prompt : 'text' in s ? s.text : ''
        expect(text, id).not.toMatch(/^(Go on|Same|Now |From (unit|lesson) )/)
      }
    }
  })
})

describe('an exam that was interrupted', () => {
  const store = new Map<string, string>()
  const ids = examPool(content.modules.get('math')!).slice(0, 5)
  const items = ids.map((id) => {
    const r = content.steps.get(id)!
    return { step: r.step, lessonId: r.lesson.id, moduleId: r.module.id }
  })
  const answers = (n: number) => items.slice(0, n).map((item, i) => ({ item, scored: true, correct: i % 2 === 0, score: i % 2 === 0 ? 1 : 0, confidence: 3, illusion: false, selfMarked: false }))
  beforeEach(() => {
    store.clear()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('comes back with the same questions and the answers given', () => {
    writeExamDraft('module', 'math', items, answers(3), 1000)
    const d = readExamDraft('module', 'math', 2000)!
    expect(d.items.map((i) => i.step.id)).toEqual(ids)
    expect(d.outcomes).toEqual(answers(3))
    expect(readExamDraft('monthly', undefined, 2000)).toBeNull()
    clearExamDraft('module', 'math')
    expect(readExamDraft('module', 'math', 2000)).toBeNull()
  })

  it('is gone after a day, when it is finished, or when a question no longer exists', () => {
    writeExamDraft('module', 'math', items, answers(3), 1000)
    expect(readExamDraft('module', 'math', 1000 + 86_400_001)).toBeNull()
    writeExamDraft('module', 'math', items, answers(5), 1000)
    expect(readExamDraft('module', 'math', 2000)).toBeNull()
    store.set('kaye-exam-module-math', JSON.stringify({ at: 1000, ids: [...ids, 'gone'], done: [{}] }))
    expect(readExamDraft('module', 'math', 2000)).toBeNull()
    store.set('kaye-exam-module-math', '{broken')
    expect(readExamDraft('module', 'math', 2000)).toBeNull()
  })
})
