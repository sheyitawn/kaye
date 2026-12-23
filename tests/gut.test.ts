import { describe, expect, it } from 'vitest'
import { culpritGoal, culpritSolved, gutAt, HELPERS, helpersDone, ordersAt, ordersGoal, routeNext, suspects, TUBE, unfoldAt, wallGoal, wallSolved, wallStart, wallStep, type CulpritSetup, type WallSetup } from '../src/engine/gut'
import { drops, GUT_MODELS as M, mixed } from '../src/engine/gutPlots'
import { seeded } from '../src/engine/filters'

describe('the tube and its helpers', () => {
  it('runs from mouth to rectum, and leaves out the organs food never enters', () => {
    expect(TUBE).toEqual(['mouth', 'gullet', 'stomach', 'small', 'large', 'rectum'])
    expect(routeNext([])).toBe('mouth')
    expect(routeNext(['mouth', 'gullet'])).toBe('stomach')
    expect(helpersDone(HELPERS)).toBe(true)
    expect(helpersDone([...HELPERS, 'stomach'])).toBe(false)
    expect(helpersDone(HELPERS.slice(1))).toBe(false)
  })
  it('knows where the meal is after so many hours', () => {
    expect([1, 5, 12, 40].map((t) => gutAt({}, { t }).at)).toEqual(['stomach', 'small', 'large', 'rectum'])
    expect(gutAt({}, {}).out.total).toBe(23.5)
  })
})
describe('a wall and three ways through', () => {
  const p: WallSetup = { what: [{ name: 'fat', loose: 1 }, { name: 'glucose', loose: 0 }], ways: ['loose', 'door', 'pump'], count: 40, doors: 3, pumps: 2, fuel: 60, goal: { text: '', what: 1, in: [36, 40] } }
  const after = (way: 'loose' | 'door' | 'pump', what: number, n: number) => { const dice = seeded(7); let s = wallStart(p); for (let i = 0; i < n; i++) s = wallStep(s, p, what, way, dice); return s }
  it('never loses a molecule', () => {
    for (const way of ['loose', 'door', 'pump'] as const) { const s = after(way, 0, 200); expect(s.in + s.out).toBe(40) }
  })
  it('evens out with doors, and only a pump goes beyond that', () => {
    const dice = seeded(9); let s = wallStart(p), sum = 0
    for (let i = 0; i < 2000; i++) { s = wallStep(s, p, 1, 'door', dice); if (i >= 500) sum += s.in }
    expect(sum / 1500).toBeCloseTo(20, 0)
    expect(after('loose', 1, 300).in).toBe(0)
    expect(after('pump', 1, 30)).toMatchObject({ in: 40, spent: 40 })
    expect(wallSolved(p, after('pump', 1, 30), 1)).toBe(true)
    expect(wallGoal(p)).toBe('open')
  })
  it('stops pumping when the fuel is gone', () => {
    let s = wallStart(p)
    for (let i = 0; i < 50; i++) s = wallStep(s, { ...p, fuel: 12 }, 1, 'pump', seeded(1))
    expect(s).toMatchObject({ in: 12, spent: 12 })
  })
})
describe('the four signals', () => {
  it('cuts up nearly all fat with all four, and hardly any without CCK or secretin', () => {
    expect(ordersAt([1, 1, 1, 1]).fat).toBeCloseTo(100, 6)
    expect(ordersAt([1, 1, 1, 0]).fat).toBeLessThan(5)
    expect(ordersAt([1, 1, 0, 1]).fat).toBeLessThan(5)
    expect(ordersAt([1, 0, 1, 1]).fat).toBeCloseTo(100, 6)
  })
  it('lets every patient with one missing signal be told apart', () => {
    for (let k = 0; k < 4; k++) expect(ordersGoal({ on: [1, 1, 1, 1], patient: [0, 1, 2, 3].map((i) => (i === k ? 0 : 1)), goal: { text: '' } }), `signal ${k}`).toBe('open')
  })
})
describe('the culprit in the diary', () => {
  const p: CulpritSetup = { foods: ['bread', 'milk', 'beans', 'onion'], truth: 'milk', days: [['bread', 'milk'], ['beans']], goal: { text: '' } }
  it('keeps every food that fits all days', () => {
    expect(suspects(p, p.days)).toEqual(['bread', 'milk'])
    expect(culpritGoal(p)).toBe('impossible')
    expect(culpritGoal({ ...p, plan: 1 })).toBe('open')
    expect(culpritSolved({ ...p, plan: 1 }, [['bread']])).toBe(true)
    expect(culpritSolved({ ...p, plan: 1 }, [['bread', 'milk']])).toBe(false)
  })
})
describe('areas, drops, acid and water', () => {
  it('reproduces the textbook’s figure and the newer one', () => {
    expect(unfoldAt({}, { len: 3, dia: 2.5 }).out.tube).toBeCloseTo(0.2356, 4)
    expect(unfoldAt({}, { folds: 3, villi: 10, micro: 20 }).out.times).toBe(600)
  })
  it('doubles the surface when every drop is halved in width', () => {
    const a = drops(10, 0), b = drops(10, 1)
    expect(a.d).toBeCloseTo(26.73, 1)
    expect(b.area / a.area).toBeCloseTo(2, 9)
    expect(b.count).toBe(8)
  })
  it('turns from acid to nearly neutral once base and acid balance', () => {
    expect(mixed(2, 0)).toBeCloseTo(2, 2)
    expect(mixed(2, 9)).toBeLessThan(3.2)
    expect(mixed(2, 10)).toBeGreaterThan(4)
    expect(mixed(2, 12)).toBeGreaterThan(6)
  })
  it('halves the liquid and the solid at the measured times', () => {
    expect(M.emptying({ t: 44 }).out.soup).toBeCloseTo(50, 9)
    expect(M.emptying({ t: 162 }).out.solid).toBeCloseTo(50, 9)
  })
  it('keeps the cells safe with full mucus, and not with 60 percent of both', () => {
    expect(M.mucus({}).out.cells).toBe(7)
    expect(M.mucus({ slime: 60, base: 60 }).out.cells).toBeCloseTo(4.34, 2)
  })
  it('gives carriers a top speed', () => {
    expect(M.uptake({ c: 10 }).out.busy).toBeCloseTo(50, 9)
    expect(M.uptake({ c: 100 }).out.rate).toBeLessThan(120)
    expect(M.cleared({ t: M.cleared({ half: 2 }).out.peak, half: 2 }).out.left).toBeCloseTo(100, 9)
  })
  it('gets the litres right', () => {
    const w = M.waters({ into: 9, small: 90, large: 85 }).out, k = M.returned({ filtered: 180, back: 99 }).out
    expect(w.reach).toBeCloseTo(0.9, 9)
    expect(w.leave).toBeCloseTo(0.135, 9)
    expect([k.urine, k.minute]).toEqual([expect.closeTo(1.8, 9), 125])
  })
})
