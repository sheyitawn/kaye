import { describe, expect, it } from 'vitest'
import { CELL, CUFF_NEAR, bathAt, bathGoal, bathSolved, cuffGoal, cuffRight, jugAfter, jugGoal, jugSolved, seasAt, seasGoal, taps, toteAt, toteGoal, totePossible, toteSolved, type BathSetup, type CuffSetup, type JugSetup, type SeasSetup, type ToteSetup } from '../src/engine/water'
import { DASH, WATER_MODELS, acidity, blurAt, mixAt, pressureClass } from '../src/engine/waterPlots'
import u9 from '../content/modules/nutr/u9.json'

type Step = { diagram?: { widget: string; params: unknown } }
const pictures = <T,>(widget: string) => (u9 as unknown as { unit: { lessons: { steps: Step[] }[] } }).unit.lessons.flatMap((l) => l.steps).filter((s) => s.diagram?.widget === widget).map((s) => s.diagram!.params as T)
const out = (model: keyof typeof WATER_MODELS, input: Record<string, number>) => WATER_MODELS[model](input).out

describe('a cell in a bath', () => {
  const p: BathSetup = { solutes: [{ name: 'Salt', mol: 58.4, parts: 2 }, { name: 'Glucose', mol: 180, parts: 1 }], g: 0, max: 80, step: 0.5, goal: { text: '', size: [0.97, 1.03], all: true } }
  it('counts pieces, not grams', () => {
    expect(bathAt(p, 0, 9).pieces).toBeCloseTo(308.2, 1)
    expect(bathAt(p, 1, 52.2).pieces).toBeCloseTo(CELL, 6)
    expect(bathAt(p, 1, 52.2).size).toBeCloseTo(1, 6)
  })
  it('swells in thin water, shrinks in thick, and never beyond the picture', () => {
    expect(bathAt(p, 0, 0).size).toBe(1.75)
    expect(bathAt(p, 0, 4).size).toBeGreaterThan(1.3)
    expect(bathAt(p, 0, 35).size).toBeLessThan(0.45)
  })
  it('wants every solute once when it asks for all', () => {
    expect(bathSolved(p, 0, 8.5)).toBe(false)
    expect(bathSolved(p, 0, 8.5, [1])).toBe(true)
    expect(bathSolved(p, 0, 20, [0, 1])).toBe(true)
  })
})

describe('two seas', () => {
  it('starts with 28 litres inside, 14 outside and 140', () => {
    const s = seasAt({})
    expect(s.conc).toBe(140); expect(s.outside).toBeCloseTo(14, 9); expect(s.inside).toBeCloseTo(28, 9)
  })
  it('spreads plain water over both, and keeps salt water outside', () => {
    const water = seasAt({ drink: 3 })
    expect(water.dIn).toBeCloseTo(2, 6); expect(water.dOut).toBeCloseTo(1, 6); expect(water.conc).toBeCloseTo(130.67, 2)
    const drip = seasAt({ drink: 1, salt: 140 / 17.1 })
    expect(drip.conc).toBeCloseTo(140, 6); expect(drip.dOut).toBeCloseTo(1, 6)
  })
  it('takes water out of the cells for salt without water', () => { const s = seasAt({ salt: 12 }); expect(s.conc).toBeGreaterThan(144); expect(s.dIn).toBeLessThan(-0.8); expect(s.kg).toBe(0) })
  it('gets saltier with sweat, although salt goes too', () => expect(seasAt({ sweat: 3 }).conc).toBeGreaterThan(146))
})

describe('a cuff, a jug and a day', () => {
  it('lets the blood tap between the two pressures only', () => {
    const who = { name: 'a', top: 128, bottom: 82, say: '' }
    expect([190, 128, 100, 82, 70].map((mm) => taps(who, mm))).toEqual([false, true, true, true, false])
    expect(cuffRight(who, { top: 128 + CUFF_NEAR, bottom: 82 })).toBe(true)
    expect(cuffRight(who, { top: 128 + CUFF_NEAR + 1, bottom: 82 })).toBe(false)
    expect(cuffRight(who, { top: 128 })).toBe(false)
  })
  it('lets chlorine and sun fail in muddy water', () => {
    expect(jugAfter(['mud', 'bacteria'], ['chlorine', 'settle'])).toEqual({ left: ['bacteria'], idle: [0] })
    expect(jugAfter(['mud', 'bacteria'], ['settle', 'chlorine']).left).toEqual([])
    expect(jugAfter(['bacteria', 'viruses', 'parasites'], ['filter']).left).toEqual(['viruses'])
    expect(jugAfter(['bacteria', 'chemicals'], ['boil']).left).toEqual(['chemicals'])
    expect(jugGoal({ dirt: ['chemicals'], tools: ['boil', 'lid'], max: 2, goal: { text: '' } })).toBe('impossible')
  })
  it('adds up a day, and knows when it can’t work', () => {
    const p: ToteSetup = { rows: [{ name: 'a', unit: '', each: { x: 2, y: 1 }, max: 4 }, { name: 'b', unit: '', each: { x: 1 }, n: 1, max: 3 }], sums: [{ out: 'x', label: 'x', lo: 5, hi: 6, top: 10 }, { out: 'y', label: 'y', hi: 2, top: 5 }], goal: { text: '' } }
    expect(toteAt(p, [2, 1])).toEqual({ x: 5, y: 2 })
    expect(toteSolved(p, [2, 1])).toBe(true); expect(toteSolved(p, [3, 0])).toBe(false)
    expect(totePossible(p)).toBe(true)
    expect(totePossible({ ...p, sums: [{ ...p.sums[0], lo: 9, hi: 9 }, p.sums[1]] })).toBe(false)
  })
})

describe('the plots', () => {
  it('keeps pH at 7.40 in health, and moves it as in the clinic', () => {
    expect(acidity(24, 40)).toBeCloseTo(7.4, 2)
    expect(out('breathing', { air: 200 }).ph).toBeGreaterThan(7.6)
    expect(out('breathing', { air: 100, base: 12 }).ph).toBeCloseTo(7.1, 1)
    expect(out('breathing', { air: 80, base: 36 }).ph).toBeLessThan(out('breathing', { air: 100, base: 36 }).ph)
  })
  it('puts the trial’s own numbers behind DASH and salt', () => {
    expect(out('dashsalt', { who: 4, less: 1, dash: 1 }).fall).toBe(20.79)
    expect(out('dashsalt', { who: 2, less: 1, dash: 1 }).fall).toBeLessThan(DASH.salt[1])
    expect(out('dashsalt', { who: 1 }).fall).toBe(0)
  })
  it('sorts a reading by its worse number', () => { expect(pressureClass(118, 68)).toBe(0); expect(pressureClass(118, 92)).toBe(2); expect(pressureClass(125, 65)).toBe(1); expect(pressureClass(150, 80)).toBe(2) })
  it('mixes the drink for diarrhoea thinner than blood', () => { const m = mixAt(6, 1, 1); expect(m.pieces).toBeLessThan(CELL); expect(m.sodium).toBeCloseTo(51.3, 1); expect(mixAt(6, 4, 1).pieces).toBeGreaterThan(CELL) })
  it('flattens a true line with one day of urine, and finds it again with many', () => {
    expect(out('blur', { days: 1 }).share).toBeLessThan(70); expect(out('blur', { days: 10 }).share).toBeGreaterThan(90)
    expect(blurAt(1e6).slope).toBeCloseTo(18, 1)
  })
  it('lets more salt less bring more, and most with high pressure', () => {
    expect(out('saltbp', { from: 10, to: 6, high: 1 }).fall).toBeGreaterThan(out('saltbp', { from: 10, to: 6, high: 0 }).fall)
    expect(out('saltbp', { from: 10, to: 10, high: 1 }).fall).toBe(0)
  })
  it('thins sodium when somebody drinks far more than they sweat', () => { expect(out('dilute', { drink: 2, sweat: 2 }).conc).toBeGreaterThan(135); expect(out('dilute', { drink: 8, sweat: 2 }).conc).toBeLessThan(125) })
})

describe('the puzzles of the unit', () => {
  it('start unsolved and can be solved', () => {
    const all = [...pictures<BathSetup>('bath').map(bathGoal), ...pictures<SeasSetup>('seas').map(seasGoal), ...pictures<CuffSetup>('cuff').map(cuffGoal), ...pictures<JugSetup>('jug').map(jugGoal), ...pictures<ToteSetup>('tote').map(toteGoal)]
    expect(all.length).toBeGreaterThan(9)
    for (const v of all) expect(v).toBe('open')
  })
  it('take the ways the lessons name', () => {
    const jug = pictures<JugSetup>('jug')[0]
    for (const steps of [['settle', 'sun', 'lid'], ['filter', 'chlorine', 'lid']] as const) expect(jugSolved(jug, [...steps])).toBe(true)
    expect(jugSolved(jug, ['lid', 'settle', 'sun'])).toBe(false)
    const dash = pictures<ToteSetup>('tote').find((p) => p.sums.some((s) => s.out === 'grain'))!
    expect(toteSolved(dash, [2, 2, 1, 2, 0, 1, 2, 2])).toBe(true)
  })
})
