import { describe, expect, it } from 'vitest'
import katex from 'katex'
import catalog from '../content/catalog.json'
import { buildIndex, isScored, joinModule, moduleLessons, type Step } from '../src/content'
import { equationsIn } from '../src/engine/richtext'
import { checkAnswer } from '../src/engine/answer'
import { MODELS } from '../src/engine/plotModels'
import { fewestTaps, type Vehicle } from '../src/engine/drive'
import { BOAT } from '../src/engine/hull'

const files = import.meta.glob('../content/modules/m1/*.json', { eager: true, import: 'default' }) as Record<string, unknown>
const index = buildIndex(catalog, { 'content/modules/m1': joinModule(files) })
const outline = import.meta.glob('../authoring/m1/outline.mjs', { eager: true, import: 'units' }) as Record<string, { title: string }[]>
const m1 = index.modules.get('m1')!
const lessons = m1 ? moduleLessons(m1) : []
const steps = lessons.flatMap((l) => l.steps)

/** Every piece of text in a value, with where it was found. */
function texts(v: unknown, path = ''): [string, string][] {
  if (typeof v === 'string') return [[path, v]]
  if (Array.isArray(v)) return v.flatMap((x, i) => texts(x, `${path}[${i}]`))
  if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => texts(x, `${path}.${k}`))
  return []
}

describe('M1 content', () => {
  it('joins and loads without errors', () => {
    expect(index.errors).toEqual([])
  })

  it('lists every unit that is still to come, so it cannot be finished early', () => {
    expect([...m1.units.map((u) => u.title), ...m1.coming]).toEqual(Object.values(outline)[0].map((u) => u.title))
  })

  it('has no equation KaTeX cannot draw', () => {
    const bad: string[] = []
    for (const [path, text] of texts(m1))
      for (const { tex, display } of equationsIn(text)) {
        try {
          katex.renderToString(tex, { displayMode: display, throwOnError: true, strict: 'error' })
        } catch (e) {
          bad.push(`${path}: ${(e as Error).message}`)
        }
      }
    expect(bad).toEqual([])
  })

  it('leaves no stray dollar signs or empty text', () => {
    for (const [path, text] of texts(m1)) {
      expect(text.trim(), path).not.toBe('')
      const left = equationsIn(text).reduce((t, e) => t.replace(e.tex, ''), text).replace(/\$\$\s*\$\$|\$\$/g, '')
      expect((left.match(/\$/g) ?? []).length % 2, `${path}: ${text}`).toBe(0)
    }
  })

  it('every lesson follows the recipe', () => {
    for (const l of lessons) {
      expect(l.minutes, l.id).toBeGreaterThanOrEqual(8)
      expect(l.minutes, l.id).toBeLessThanOrEqual(15)
      expect(l.cards.length, l.id).toBeGreaterThanOrEqual(3)
      expect(l.cards.length, l.id).toBeLessThanOrEqual(6)
      const doing = l.steps.filter((s) => s.type !== 'concept' && s.type !== 'pretest')
      expect(doing.length / l.steps.length, `${l.id} interactive share`).toBeGreaterThanOrEqual(0.6)
      expect(new Set(l.steps.filter(isScored).map((s) => s.type)).size, `${l.id} kinds of question`).toBeGreaterThanOrEqual(3)
      l.steps.forEach((s, i) => {
        if (s.type !== 'concept') return
        expect(l.steps[i + 1]?.type, `${s.id} is followed by another concept`).not.toBe('concept')
        const words = s.body.replace(/\$\$[\s\S]*?\$\$/g, ' ').match(/\S+/g) ?? []
        expect(words.length, `${s.id} words`).toBeLessThanOrEqual(120)
      })
    }
  })

  it('every step, card and reading chunk can be traced to a page', () => {
    for (const x of lessons.flatMap((l) => [...l.steps, ...l.cards])) expect(x.source, x.id).toBeTruthy()
    for (const c of index.chunks.values()) {
      expect(c.chunk.pages, c.chunk.id).toMatch(/\d/)
      expect(c.chunk.preQuestions.length, c.chunk.id).toBeGreaterThanOrEqual(1)
      expect(c.chunk.cueQuestions.length, c.chunk.id).toBeGreaterThanOrEqual(2)
    }
  })

  it('every number question accepts its own model answer', () => {
    for (const s of steps) {
      if (s.type !== 'typed' || !s.number) continue
      expect(checkAnswer(s, { type: 'text', value: String(s.number.value) }).correct, s.id).toBe(true)
      expect(s.modelAnswer, s.id).toBeTruthy()
    }
  })

  it('every model answer to a "why" question passes its own keywords, and a shrug does not', () => {
    for (const s of steps) {
      if (s.type !== 'typed' || !s.keywords) continue
      expect(checkAnswer(s, { type: 'text', value: s.modelAnswer! }).correct, s.id).toBe(true)
      expect(checkAnswer(s, { type: 'text', value: 'I do not know' }).correct, s.id).toBe(false)
    }
  })

  it('plots name real models, sliders that do something, and at most three curves', () => {
    const plots = steps.flatMap((s) => ('diagram' in s && s.diagram?.widget === 'plot' ? [{ id: s.id, p: s.diagram.params as Record<string, any> }] : []))
    expect(plots.length).toBeGreaterThan(5)
    for (const { id, p } of plots) {
      const model = MODELS[p.model as keyof typeof MODELS]
      expect(model, id).toBeTypeOf('function')
      expect((p.curves ?? []).length, id).toBeLessThanOrEqual(3)
      const start = Object.fromEntries((p.sliders ?? []).map((s: { param: string; value: number }) => [s.param, s.value]))
      for (const s of p.sliders ?? []) {
        expect(s.value, `${id} ${s.param}`).toBeGreaterThanOrEqual(s.min)
        expect(s.value, `${id} ${s.param}`).toBeLessThanOrEqual(s.max)
        const at = (v: number) => JSON.stringify((p.curves ?? [{}]).map((c: { set?: object }) => model({ ...p.set, ...start, [s.param]: v, ...c.set })))
        expect(at(s.min), `${id}: ${s.param} changes nothing`).not.toBe(at(s.max))
      }
      for (const r of p.read ?? []) expect(model({ ...p.set }).out, `${id} reads ${r.out}`).toHaveProperty(r.out)
    }
  })

  it('boat diagrams start inside their sliders, and driving puzzles say how few taps it takes', () => {
    const shown = steps.flatMap((s) => ('diagram' in s && s.diagram ? [{ id: s.id, d: s.diagram, p: s.diagram.params as Record<string, any> }] : []))
    for (const { id, p } of shown.filter((x) => x.d.widget === 'vessel-frame')) {
      const allowed = p.view === 'point' ? ['heading', 'ahead', 'right'] : ['heading', 'speed', 'current', 'toward']
      for (const s of p.sliders ?? []) {
        expect(allowed, id).toContain(s.param)
        expect(s.value, `${id} ${s.param}`).toBeGreaterThanOrEqual(s.min)
        expect(s.value, `${id} ${s.param}`).toBeLessThanOrEqual(s.max)
      }
    }
    for (const { id, p } of shown.filter((x) => x.d.widget === 'hull')) {
      for (const k of Object.keys(p.set ?? {})) expect(['heel', ...Object.keys(BOAT)], id).toContain(k)
      for (const s of p.sliders ?? []) {
        expect(['heel', 'kgcm', ...Object.keys(BOAT)], id).toContain(s.param)
        expect(s.value, `${id} ${s.param}`).toBeGreaterThanOrEqual(s.min)
        expect(s.value, `${id} ${s.param}`).toBeLessThanOrEqual(s.max)
      }
    }
    for (const { id, p } of shown.filter((x) => x.d.widget === 'drive'))
      expect(p.best, id).toBe(fewestTaps(p.vehicle as Vehicle, { x: p.goal.x, y: p.goal.y, phi: ((p.goal.turn ?? 0) * Math.PI) / 180 }))
  })

  it('option lists have no repeats', () => {
    const options = (s: Step) => ('options' in s ? s.options : s.type === 'match' ? s.pairs.map((p) => p[1]) : s.type === 'order' ? s.items : [])
    for (const s of steps) expect(new Set(options(s)).size, s.id).toBe(options(s).length)
  })
})
