import { describe, expect, it } from 'vitest'
import { beads, bloodSolved, bloodStart, bloodTurn, bloodWay, cutBy, EVERY, granuleAt, granuleGoal, pancreasGoal, PLATE, snipAt, snipGoal, snipSolved, starchAt, starchGoal, type Act, type PancreasSetup, type SnipSetup, type StarchSetup } from '../src/engine/sugar'
import { hazard, LOADED, SUGAR_MODELS as M } from '../src/engine/sugarPlots'

const foods = ['starch', 'sugar', 'milk', 'fibre'], all = [1, 1, 1, 1, 1]

describe('chains with free ends', () => {
  it('has more ends the more it branches, with the same number of rings', () => {
    const ends = [0, 1, 2].map((shape) => starchAt({}, { n: 28, shape }).out.ends)
    expect(ends[0]).toBe(1)
    expect(ends[1]).toBeGreaterThan(ends[0])
    expect(ends[2]).toBeGreaterThan(ends[1])
    for (const every of EVERY) expect(beads(28, every).list).toHaveLength(28)
  })
  it('frees rings from the ends, faster when branched, and never through the other link', () => {
    const free = (shape: number, cuts: number, bond = 0) => starchAt({}, { n: 28, shape, cuts, bond }).out.free
    expect(free(0, 3)).toBe(3)
    expect(free(2, 3)).toBeGreaterThan(free(1, 3))
    expect(free(2, 50)).toBe(28)
    expect(free(2, 50, 1)).toBe(0)
    for (const shape of [0, 1, 2]) for (let c = 0; c < 30; c++) expect(free(shape, c + 1)).toBeGreaterThanOrEqual(free(shape, c))
  })
  it('tells an open goal from a solved and an impossible one', () => {
    const p = (value: number, lo: number): StarchSetup => ({ set: { n: 28 }, sliders: [{ param: 'shape', min: 0, max: 2, step: 1, value }, { param: 'cuts', min: 0, max: 3, step: 1, value: 3 }], goal: { text: '', out: { free: [lo, 99] } } })
    expect([starchGoal(p(0, 12)), starchGoal(p(2, 12)), starchGoal(p(0, 60))]).toEqual(['open', 'solved at the start', 'impossible'])
  })
})

describe('five enzymes', () => {
  it('leaves only cellulose when all five work', () => {
    const { out } = snipAt(foods, all)
    expect(out.left).toBe(PLATE.fibre.rings.length)
    expect(out.starch).toBe(PLATE.starch.rings.length)
    expect(out).toMatchObject({ fructose: 1, galactose: 1 })
  })
  it('lets the enzymes on the wall do nothing for starch without amylase', () => {
    expect(snipAt(['starch'], [0, 1, 1, 0, 0]).out.free).toBe(0)
    expect(cutBy([0, 1, 1, 1, 1], 'short')).toBe(false)
    expect(cutBy(all, 'beta')).toBe(false)
  })
  it('knows a patient by what is left, and refuses two faults that look the same', () => {
    const p: SnipSetup = { foods, on: all, patient: [1, 1, 1, 1, 0], goal: { text: '', out: {} } }
    expect(snipGoal(p)).toBe('open')
    expect(snipSolved(p, [1, 1, 1, 1, 0])).toBe(true)
    expect(snipSolved(p, all)).toBe(false)
    expect(snipGoal({ ...p, patient: [0, 1, 1, 1, 1] })).toBe('impossible')
    expect(snipGoal({ ...p, foods: ['starch'], patient: [1, 1, 1, 1, 0] })).toBe('impossible')
  })
})

describe('you are the pancreas', () => {
  const p: PancreasSetup = { meals: [[0, 75]], walk: [120, 165, 2], turns: 14, band: [70, 140], goal: { text: '' } }
  const play = (acts: Act[], q = p) => acts.reduce((s, a) => bloodTurn(s, a, q), bloodStart())
  it('goes too high when nobody acts, and too low after too much too late', () => {
    expect(play(Array(14).fill('wait')).high).toBeGreaterThan(0)
    expect(play(['wait', 'wait', 'lots', 'lots', 'lots', 'lots', 'wait', 'wait', 'wait', 'wait', 'wait', 'wait', 'wait', 'wait']).low).toBeGreaterThan(0)
    expect(bloodSolved(p, play(Array(14).fill('wait')))).toBe(false)
  })
  it('can be done with both hormones, but not with insulin alone', () => {
    expect(bloodWay(p)).toBe(true)
    expect(bloodWay(p, ['wait', 'some', 'lots'])).toBe(false)
    expect(pancreasGoal(p)).toBe('open')
  })
  it('stays put on an empty stomach', () => {
    const s = play(Array(14).fill('wait'), { ...p, meals: [], walk: undefined })
    expect(s.G).toBeGreaterThan(80)
    expect(s.G).toBeLessThan(100)
  })
})

describe('rice, cooked and cooled', () => {
  it('matches the two measured points, 0.64 g fresh and 1.65 g after a day', () => {
    expect(granuleAt({}, { cook: 20, cold: 0 }).out.hidden).toBeCloseTo(0.64, 2)
    expect(granuleAt({}, { cook: 20, cold: 24, hot: 1 }).out.hidden).toBeCloseTo(1.65, 2)
    expect(granuleAt({}, { cook: 0 }).out.soft).toBe(0)
  })
  it('needs the pot before the fridge', () => {
    expect(granuleGoal({ sliders: [{ param: 'cook', min: 0, max: 20, step: 1, value: 0 }, { param: 'cold', min: 0, max: 48, step: 2, value: 0 }], goal: { text: '', out: { hidden: [1.6, 1.7] } } })).toBe('open')
    expect(granuleGoal({ sliders: [{ param: 'cold', min: 0, max: 48, step: 2, value: 0 }], goal: { text: '', out: { hidden: [1.6, 1.7] } } })).toBe('impossible')
  })
})

describe('the plots of sugar', () => {
  it('holds a healthy level, and loses it when insulin is missing or not heard', () => {
    const well = M.tolerance({}).out, none = M.tolerance({ made: 5 }).out, deaf = M.tolerance({ listen: 30 }).out
    expect(well.fast).toBeLessThan(100)
    expect(well.peak).toBeLessThan(180)
    expect(well.two).toBeLessThan(140)
    expect(none.peak).toBeGreaterThan(200)
    expect(none.insulin).toBeLessThan(well.insulin)
    expect(deaf.peak).toBeGreaterThan(well.peak)
    expect(deaf.insulin).toBeGreaterThan(well.insulin)
    expect(M.tolerance({ made: 40, listen: 30, wm: 40, wl: 30 }).out).toMatchObject({ off: 0, offI: 0 })
  })
  it('multiplies index and grams', () => {
    for (const [food, f] of LOADED.entries()) expect(M.load({ food, g: 200 }).out.gl).toBeCloseTo((f.gi * f.c * 2) / 100, 6)
  })
  it('gives glucose the index 100, and keeps the area when a food is late', () => {
    const area = (gi: number, late: number) => M['gi-rise']({ gi, late }).line.reduce((a, q) => a + q[1], 0)
    expect(area(100, 30)).toBeCloseTo(4500, -2)
    expect(area(50, 30) / area(50, 60)).toBeCloseTo(1, 1)
    expect(M['gi-rise']({ gi: 50, late: 60 }).out.peak).toBeLessThan(M['gi-rise']({ gi: 50, late: 30 }).out.peak)
  })
  it('comes closer to the truth with more mornings', () => {
    const gap = (n: number) => Array.from({ length: 40 }, (_, seed) => Math.abs(M.breakfasts({ n, a: 30, b: 22, swing: 11, seed }).out.gap - 8)).reduce((a, b) => a + b, 0)
    expect(gap(16)).toBeLessThan(gap(1) / 2)
    expect(M.breakfasts({ n: 1, swing: 11 }).out.off).toBeCloseTo(15.6, 1)
  })
  it('counts less time above a higher line', () => {
    const over = [110, 120, 140, 180].map((limit) => M.wornday({ limit, big: 59 }).out.minutes)
    for (let i = 1; i < over.length; i++) expect(over[i]).toBeLessThanOrEqual(over[i - 1])
    expect(over[2]).toBe(30)
  })
  it('empties a liver, later if it makes some anew', () => {
    expect(M.liver({ full: 90, use: 8, fresh: 40, h: 11 }).out.left).toBeCloseTo(37.2, 6)
    expect(M.liver({ full: 96, use: 8 }).out.empty).toBe(12)
    expect(M.liver({ full: 96, use: 8, fresh: 50 }).out.empty).toBe(24)
  })
  it('works out cans, and the curve of deaths through its published points', () => {
    expect(M.cans({ kg: 70, mg: 200 }).out.cans).toBe(14)
    expect(M.cans({ kg: 70, mg: 300 }).out.cans).toBeCloseTo(9.33, 2)
    expect(hazard(52.5)).toBe(1)
    expect(hazard(35)).toBeCloseTo(1.2, 6)
    expect(hazard(72.5)).toBeCloseTo(1.23, 6)
  })
})
