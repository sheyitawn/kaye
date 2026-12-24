import { describe, expect, it } from 'vitest'
import { PER_KILO, dayAt, dayGoal, dayMissing, dayPossible, lossAt, mifflin, planAt, planGoal, planSolved, ruleAt, tankAt, tankGoal, underFor, walkKcal, type DaySetup, type PlanSetup, type TankSetup } from '../src/engine/energy'
import { ENERGY_MODELS, averaged, fatFrom, labelRates, lifeAt, perLitre, pulled, weighIns } from '../src/engine/energyPlots'
import u8 from '../content/modules/nutr/u8.json'

type Step = { diagram?: { widget: string; params: unknown } }
const pictures = <T,>(widget: string) => (u8 as unknown as { unit: { lessons: { steps: Step[] }[] } }).unit.lessons.flatMap((l) => l.steps).filter((s) => s.diagram?.widget === widget).map((s) => s.diagram!.params as T)
const out = (model: keyof typeof ENERGY_MODELS, input: Record<string, number>) => ENERGY_MODELS[model](input).out

describe('a day of 24 hours', () => {
  const p: DaySetup = { kg: 60, acts: [{ name: 'Sleep', met: 1, hours: [7, 9] }, { name: 'Sit', met: 1 }, { name: 'Walk', met: 4 }], start: Array(24).fill(1), goal: { text: '', pal: [1.5, 1.6] } }
  it('adds up energy and level', () => {
    expect(dayAt(p, p.start)).toEqual({ kcal: 1440, pal: 1, count: [0, 24, 0] })
    const d = dayAt(p, [...Array(8).fill(0), ...Array(12).fill(1), ...Array(4).fill(2)])
    expect(d.kcal).toBe(60 * 36)
    expect(d.pal).toBe(1.5)
  })
  it('says what is missing, and knows when a day cannot work', () => {
    expect(dayMissing(p, p.start)).toEqual(['more sleep', 'a higher level'])
    expect(dayMissing(p, [...Array(8).fill(0), ...Array(12).fill(1), ...Array(4).fill(2)])).toEqual([])
    expect(dayPossible(p)).toBe(true)
    expect(dayPossible({ ...p, goal: { text: '', pal: [3.5, 4] } })).toBe(false)
    expect(dayPossible({ ...p, locked: Array.from({ length: 20 }, (_, i) => i) })).toBe(false)
  })
})

describe('weighed under water', () => {
  it('gives the density and the fat of the book’s formula, there and back', () => {
    const t = tankAt({ kg: 80, under: 3, air: 1.3 })
    expect(t.density).toBeCloseTo(1.0535, 3)
    expect(t.fat).toBeCloseTo(19.8, 1)
    for (const fat of [8, 20, 35]) expect(tankAt({ kg: 70, under: underFor(70, fat, 1.2), air: 1.2 }).fat).toBeCloseTo(fat, 6)
  })
  it('takes forgotten air for fat', () => expect(tankAt({ kg: 80, under: 3, air: 1.3 }).fat).toBeGreaterThan(tankAt({ kg: 80, under: 3, air: 1.9 }).fat + 3))
})

describe('a forecast', () => {
  it('ends where the need has caught up, and starts like the simple rule', () => {
    expect(lossAt(480, 1e6)).toBeCloseTo(480 / PER_KILO, 6)
    expect(lossAt(500, 1) / ruleAt(500, 1)).toBeGreaterThan(0.7)
    expect(lossAt(500, 1)).toBeLessThan(ruleAt(500, 1))
    expect(lossAt(500, 52) / lossAt(500, 1e6)).toBeGreaterThan(0.5)
    expect(lossAt(500, 156) / lossAt(500, 1e6)).toBeGreaterThan(0.9)
  })
  it('uses the resting formula of the book', () => { expect(mifflin('m', 80, 180, 40)).toBeCloseTo(1732.4, 1); expect(mifflin('f', 73, 165, 40)).toBeCloseTo(1402.7, 1) })
  it('warns, and gives no plan to people who should have none', () => {
    const who = { name: 'x', sex: 'f' as const, age: 30, cm: 165, kg: 52, level: 1.4 }
    expect(planAt({ who, weeks: 8, goal: { text: '' } }, { cut: 600, walk: 0 }).flags).toHaveLength(2)
    const p: PlanSetup = { who: { ...who, no: 'She’s light enough.' }, weeks: 8, goal: { text: '' } }
    expect(planSolved(p, { cut: 500, walk: 60 }, false)).toBe(false)
    expect(planSolved(p, { cut: 0, walk: 0 }, true)).toBe(true)
  })
  it('counts only what walking adds to sitting', () => expect(walkKcal(76, 60)).toBeCloseTo(212.8, 6))
})

describe('the plots', () => {
  it('gives a litre of oxygen between 4.69 and 5.05 kcal', () => { expect(perLitre(0.707)).toBeCloseTo(4.686, 6); expect(perLitre(1)).toBeCloseTo(5.047, 6); expect(out('burn', { o2: 0.25, co2: 0.2125 }).kcal).toBeCloseTo(1.216, 2) })
  it('lets marked oxygen leave faster than hydrogen, and the more so the more is burnt', () => {
    const a = labelRates(3, 300), b = labelRates(3, 500)
    expect(a.kh).toBe(b.kh)
    expect(a.ko).toBeGreaterThan(a.kh)
    expect(b.ko).toBeGreaterThan(a.ko)
    expect(out('labelled', { co2: 440 }).kcal).toBeCloseTo(2517, 0)
  })
  it('holds energy use level from 20.5 to 63 and lets it fall by 0.7% a year', () => { for (const a of [21, 40, 63]) expect(lifeAt(a)).toBeCloseTo(100, 6); expect(lifeAt(73)).toBeCloseTo(93, 6); expect(lifeAt(1)).toBe(150) })
  it('keeps the part of exercise that isn’t saved', () => { expect(out('pushback', { ex: 500, back: 28 }).day).toBeCloseTo(2760, 6); expect(out('pushback', { ex: 700, roof: 400 }).saved).toBe(300) })
  it('pulls a weight back in three ways', () => {
    const end = (k: number, stop: number) => -pulled(k, 300, stop, 36).at(-1)![1]
    expect(end(0, 36)).toBeGreaterThan(40)
    expect(end(1, 36)).toBeGreaterThan(10); expect(end(1, 36)).toBeLessThan(12)
    expect(end(2, 36)).toBeCloseTo(2.4, 1)
    expect(end(2, 12)).toBeLessThan(0.1)
  })
  it('hides a slow loss in single days and shows it in averages', () => {
    expect(averaged(weighIns(-0.3), 7)).toHaveLength(50)
    expect(out('weighin', { days: 1 }).wrong).toBeGreaterThan(35)
    expect(out('weighin', { days: 7 }).wrong).toBeLessThan(out('weighin', { days: 1 }).wrong)
    expect(out('weighin', { days: 7 }).week).toBeCloseTo(-0.3, 1)
  })
  it('works out BMI, and fat from water', () => { expect(out('bmi', { kg: 84, cm: 175 }).bmi).toBeCloseTo(27.43, 2); expect(fatFrom(80, 44)).toBeCloseTo(24.86, 2); expect(out('bodywater', { drunk: 1 }).off).toBeLessThan(-0.5) })
})

describe('the puzzles of the unit', () => {
  it('start unsolved and can be solved', () => {
    const all = [...pictures<DaySetup>('day').map(dayGoal), ...pictures<TankSetup>('tank').map(tankGoal), ...pictures<PlanSetup>('plan').map(planGoal)]
    expect(all.length).toBeGreaterThan(6)
    for (const v of all) expect(v).toEqual(dayGoal({ kg: 60, acts: [{ name: 'a', met: 1 }, { name: 'b', met: 2 }], start: Array(24).fill(0), goal: { text: '', pal: [1.5, 2] } }))
  })
})
