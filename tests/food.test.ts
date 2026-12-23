import { describe, expect, it } from 'vitest'
import { FOODS, heapAt, huntAt, huntGoal, mealAt, mealGoal, needsAt, needsGoal, packetAt, packetGoal, type MealSetup } from '../src/engine/food'
import { MODELS } from '../src/engine/plotModels'

describe('foods', () => {
  it('energy fits the grams within what the 4-4-9 rule can do', () => { for (const [id, f] of Object.entries(FOODS)) { const rule = 4 * f.c + 4 * f.p + 9 * f.f; expect(Math.abs(rule - f.kcal) / Math.max(f.kcal, 30), `${id}: ${rule} against ${f.kcal}`).toBeLessThan(0.21) } })
  it('parts are never more than the whole', () => { for (const [id, f] of Object.entries(FOODS)) { expect(f.c + f.p + f.f, id).toBeLessThanOrEqual(101); expect(f.fib, id).toBeLessThanOrEqual(f.c); expect(f.sat ?? 0, id).toBeLessThanOrEqual(f.f) } })
})
describe('a meal', () => {
  const p: MealSetup = { rows: [{ id: 'rice', unit: 'spoon', g: 100, n: 2, max: 4, nova: 1 }, { id: 'palmoil', unit: 'spoon', g: 10, n: 1, max: 3, nova: 2 }, { id: 'cola', unit: 'bottle', g: 500, n: 0, max: 1, nova: 4 }], goal: { text: '', out: { kcal: [500, 700] } } }
  it('adds up', () => { const { out } = mealAt(p, {}); expect(out.g).toBe(210); expect(out.kcal).toBeCloseTo(2 * 130 + 88.4, 6); expect(out.fE).toBeCloseTo((900 * 10.56) / (4 * 56.4 + 4 * 5.38 + 9 * 10.56), 0); expect(out.cE + out.pE + out.fE).toBeCloseTo(100, 6) })
  it('counts a little oil as much energy', () => { const { rows } = mealAt(p, {}); expect(rows[1].g / 210).toBeLessThan(0.05); expect(rows[1].kcal / 348.4).toBeGreaterThan(0.25) })
  it('knows a solvable goal from a hopeless one', () => { expect(mealGoal(p)).toBe('open'); expect(mealGoal({ ...p, goal: { text: '', out: { kcal: [5000, 9999] } } })).toBe('impossible'); expect(mealGoal({ ...p, goal: { text: '', out: { kcal: [300, 400] } } })).toBe('solved at the start') })
  it('shares energy out over the processing groups', () => { const { out } = mealAt(p, { cola: 1 }); expect(out.nova1 + out.nova2 + out.nova4).toBeCloseTo(100, 6); expect(out.nova4).toBeCloseTo((100 * 210) / (348.4 + 210), 6) })
})
describe('a packet', () => {
  const p = { name: 'x', unit: 'g' as const, size: 300, serving: 30, per: { kcal: 500, sugar: 20 }, day: { sugar: 50 }, goal: { text: '', out: { sugarDay: [99, 101] as [number, number] } } }
  it('scales with what you eat', () => { const o = packetAt(p, 300); expect(o.kcal).toBe(1500); expect(o.servings).toBe(10); expect(o.sugarDay).toBeCloseTo(120, 6) })
  it('has a goal within reach', () => expect(packetGoal(p)).toBe('open'))
})
it('a hunt counts hits and misses', () => { const p = { ask: '', words: [{ t: 'a', hit: true }, { t: 'b' }, { t: 'c', hit: true }] }; expect(huntAt(p, [0, 1])).toEqual({ found: 1, all: 2, wrong: 1 }); expect(huntGoal(p)).toBe('open') })
describe('needs', () => {
  const p = { set: { mean: 60, sd: 8 }, x: { min: 0, max: 100, unit: 'g', label: '' }, sliders: [{ param: 'eat', min: 0, max: 100, step: 1, value: 60 }] }
  it('the average need is enough for half, two spreads more for 39 of 40', () => { expect(needsAt(p, { eat: 60 }).out.met).toBe(50); expect(needsAt(p, { eat: 76 }).out.enough).toBe(39); expect(needsAt(p, { eat: 76 }).out.rda).toBe(76) })
  it('has a goal within reach', () => expect(needsGoal({ ...p, goal: { text: '', out: { enough: [39, 39] } } })).toBe('open'))
})
it('a heap twice as wide holds about four times as much', () => { const one = heapAt({ food: 'rice', ml: 0.67, sliders: [] }, { w: 9, h: 1.5 }).out.g, two = heapAt({ food: 'rice', ml: 0.67, sliders: [] }, { w: 18, h: 1.5 }).out.g; expect(two / one).toBeGreaterThan(3.7); expect(two / one).toBeLessThan(4.05) })
describe('a diary', () => {
  it('leaving out a fifth stays, however many days', () => { for (const days of [3, 7, 14]) expect(MODELS.diary({ miss: 20, swing: 0, slip: 0, days }).out.gap).toBeCloseTo(-460, 6) })
  it('honest slips shrink with more days', () => { const off = (days: number) => { let s = 0; for (let seed = 1; seed <= 60; seed++) s += Math.abs(MODELS.diary({ swing: 0, slip: 20, days, seed }).out.gap); return s / 60 }; expect(off(14)).toBeLessThan(0.6 * off(3)) })
  it('four times the days, half the error', () => expect(MODELS.manydays({ cv: 30, days: 4 }).out.off).toBeCloseTo(15, 6))
})
