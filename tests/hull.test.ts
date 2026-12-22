import { BARGE, load, solutions } from '../src/engine/stow'
import { describe, expect, it } from 'vitest'
import { BOAT, float, gust, gz, rollStep, settle, upright } from '../src/engine/hull'
import { boxKm, gustPlot, rolling } from '../src/engine/plotModels'

const DEG = Math.PI / 180

describe('a floating boat', () => {
  it('floats as deep as Archimedes says', () => {
    expect(upright(BOAT).draught).toBeCloseTo(60 / (1000 * 1.5 * 0.4), 6)
    expect(upright({ ...BOAT, rho: 1025 }).draught).toBeCloseTo(0.1 / 1.025, 6)
    expect(float({ ...BOAT, mass: 400 }, 0).sinks).toBe(true)
  })

  it('has KB = T/2 and BM = B²/12T for a box', () => {
    const u = upright(BOAT)
    expect(u.kb).toBeCloseTo(0.05, 6)
    expect(u.bm).toBeCloseTo(0.4 ** 2 / (12 * 0.1), 4)
    expect(u.gm).toBeCloseTo(0.05 + 0.13333 - 0.145, 4)
  })

  it('follows the wall-sided formula until an edge crosses the water', () => {
    const { gm, bm } = upright(BOAT)
    for (const a of [5, 15, 25]) expect(gz(BOAT, a)).toBeCloseTo(Math.sin(a * DEG) * (gm + 0.5 * bm * Math.tan(a * DEG) ** 2), 5)
    // Past 26.6° the bottom edge comes out of the water and the formula is too hopeful.
    expect(gz(BOAT, 45)).toBeLessThan(Math.sin(45 * DEG) * (gm + 0.5 * bm))
  })

  it('has two hulls with BM from the parallel-axis theorem', () => {
    const cat = { ...BOAT, hulls: 2, beam: 0.2 }
    const second = 2 * ((1.5 * 0.2 ** 3) / 12 + 1.5 * 0.2 * 0.4 ** 2)
    expect(upright(cat).bm).toBeCloseTo(second / 0.06, 2)
  })

  it('loses stability to loose water, less so behind bulkheads', () => {
    const lost = (cells: number) => upright({ ...BOAT, water: 3 }).gm - upright({ ...BOAT, water: 3, cells }).gm
    const still = { ...BOAT, mass: 63, kg: (60 * 0.145 + 3 * 0.0025) / 63 }
    // rho·l·b³/12 over the mass
    expect(upright(still).gm - upright({ ...BOAT, water: 3 }).gm).toBeCloseTo((1000 * 1.5 * 0.4 ** 3) / 12 / 63, 2)
    expect(lost(2)).toBeLessThan(0)
    expect(lost(3)).toBeLessThan(lost(2))
  })

  it('treats a hanging load as if it sat at its hook', () => {
    expect(upright({ ...BOAT, hang: 2, rope: 0.5 }).gm).toBeCloseTo(upright(BOAT).gm - (2 * 0.5) / 60, 5)
  })

  it('comes back, rests at the angle of loll, or rolls over', () => {
    expect(settle(BOAT, 12)).toBeCloseTo(0, 0)
    const high = { ...BOAT, kg: 0.195 }
    const { gm, bm } = upright(high)
    expect(gm).toBeLessThan(0)
    expect(settle(high, 3)).toBeCloseTo(Math.atan(Math.sqrt((2 * -gm) / bm)) / DEG, 0)
    expect(Math.abs(settle({ ...BOAT, kg: 0.26 }, 10))).toBeGreaterThan(70)
  })

  it('swings about twice as far in a sudden gust as in a slow one', () => {
    const g = gust(BOAT, 0.004)
    expect(g.swing! / g.steady!).toBeGreaterThan(1.8)
    expect(g.swing! / g.steady!).toBeLessThan(2.1)
    expect(gust(BOAT, 0.2)).toEqual({ steady: null, swing: null })
    expect(gustPlot({ lever: 0.4 }).out.steady).toBeCloseTo(g.steady!)
  })

  it('rolls at about the period of the stopwatch formula', () => {
    const stiff = { ...BOAT, kg: 0.08 }
    let s = { heel: 4, rate: 0 }
    let [t, before, crossings] = [0, 4, [] as number[]]
    while (crossings.length < 3) {
      s = rollStep(stiff, s, 0.002)
      t += 0.002
      if (before > 0 !== s.heel > 0) crossings.push(t)
      before = s.heel
    }
    // 2·c·B/√GM has 2 where the exact number is 2π/√g = 2.006.
    expect(crossings[2] - crossings[0]).toBeCloseTo(rolling({ gm: upright(stiff).gm }).out.period, 1)
  })

  it('has its lowest metacentre where beam is 2.45 times the draught', () => {
    const best = boxKm({}).line.reduce((a, b) => (b[1] < a[1] ? b : a))
    expect(40 / best[0]).toBeCloseTo(Math.sqrt(6), 0)
    expect(boxKm({ draught: 0.1 }).out.km).toBeCloseTo(18.33, 1)
  })
})

describe('the loading puzzle', () => {
  it('can be solved, but not by accident', () => {
    const { good, tried } = solutions(BARGE)
    expect(good.length).toBeGreaterThan(0)
    expect(good.length / tried).toBeLessThan(0.05)
    // Both rules matter: some level loadings are too tippy.
    expect(solutions({ ...BARGE, goal: { ...BARGE.goal, gm: -99 } }).good.length).toBeGreaterThan(good.length)
  })

  it('sinks evenly for weight in the middle and dips the end that is loaded', () => {
    const empty = load(BARGE, [])
    const middle = load(BARGE, [{ place: 2, deck: false }])
    expect(middle.trim).toBeCloseTo(empty.trim, 6)
    expect(middle.draught - empty.draught).toBeCloseTo((16 / (1000 * 1.5 * 0.4)) * 100, 6)
    expect(load(BARGE, [{ place: 4, deck: false }]).trim).toBeGreaterThan(empty.trim)
  })
})
