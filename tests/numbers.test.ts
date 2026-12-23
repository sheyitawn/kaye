import { describe, expect, it } from 'vitest'
import {
  balanceGoal, balanceSolved, between, carry, carryFits, carryGoal, distGoal, draw, edges, gap, given, jointGoal, jointSound, jointSolved, meanOf, momentsOf, piles, pmf, quantile, SAMPLERS, sampleGoal, spreadOf, squaresGoal, stackGoal, tips, unlinked, varOf, weights,
  type JointSetup, type SamplerName,
} from '../src/engine/numbers'

/** Chance that repeats itself, so a test never fails by bad luck. */
const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 }
const all = (d: { p: number[] }) => d.p.reduce((a, b) => a + b, 0)

describe('the families', () => {
  it('add up to 1, with the averages and variances of the book', () => {
    const n = 12, p = 0.3, q = 0.7
    const cases: [ReturnType<typeof pmf>, number, number][] = [
      [pmf('binomial', { n, p }), n * p, n * p * q],
      [pmf('hyper', { w: 6, b: 9, n: 5 }), 2, 5 * 0.4 * 0.6 * (10 / 14)],
      [pmf('geometric', { p }, 120), q / p, q / p ** 2],
      [pmf('first', { p }, 120), 1 / p, q / p ** 2],
      [pmf('negbin', { p, r: 3 }, 150), (3 * q) / p, (3 * q) / p ** 2],
      [pmf('poisson', { mean: 4 }, 60), 4, 4],
      [pmf('uniform', { a: 1, b: 6 }), 3.5, 35 / 12],
    ]
    for (const [d, m, v] of cases) {
      expect(all(d)).toBeCloseTo(1, 9)
      expect(meanOf(d)).toBeCloseTo(m, 6)
      expect(varOf(d)).toBeCloseTo(v, 5)
    }
  })
  it('knows the same averages by formula', () => {
    const cases = [['binomial', { n: 12, p: 0.3 }], ['binomial', { n: 30, mean: 2 }], ['hyper', { w: 6, b: 9, n: 5 }], ['geometric', { p: 0.2 }], ['first', { p: 0.2 }], ['negbin', { p: 0.4, r: 3 }], ['poisson', { mean: 4 }], ['uniform', { a: 0, b: 10 }]] as const
    for (const [kind, set] of cases) {
      const d = pmf(kind, set, kind === 'poisson' ? 60 : 160)
      expect(momentsOf(kind, set).mean, kind).toBeCloseTo(meanOf(d), 6)
      expect(momentsOf(kind, set).variance, kind).toBeCloseTo(varOf(d), 6)
    }
  })
  it('starts drawing without putting back where it must', () => {
    expect(pmf('hyper', { w: 5, b: 2, n: 4 }).at).toEqual([2, 3, 4])
  })
  it('turns many rare chances into a Poisson, and a big pile into a binomial', () => {
    const far = (n: number) => gap(pmf('binomial', { n, mean: 3 }, 15), pmf('poisson', { mean: 3 }, 15))
    expect(far(10)).toBeGreaterThan(far(100))
    expect(far(100)).toBeLessThan(0.005)
    expect(pmf('hyper', { size: 40, part: 0.3, n: 5 })).toEqual(pmf('hyper', { w: 12, b: 28, n: 5 }))
    expect(gap(pmf('hyper', { w: 300, b: 700, n: 5 }), pmf('binomial', { n: 5, p: 0.3 }))).toBeLessThan(0.002)
  })
  it('finds the average as the area above the stairs', () => {
    const d = pmf('binomial', { n: 6, p: 0.3 })
    expect(d.at.reduce((t, x) => t + 1 - between(d, 0, x), 0)).toBeCloseTo(meanOf(d))
  })
  it('adds up bars, and finds the value that covers a share', () => {
    const d = pmf('binomial', { n: 4, p: 0.5 })
    expect(between(d, 0, 1.5)).toBeCloseTo(5 / 16)
    expect(quantile(d, 0.5)).toBe(2)
    expect(quantile(d, 0.95)).toBe(4)
    expect(quantile(d, 15 / 16)).toBe(3)
  })
  it('knows which puzzles can be done', () => {
    const base = { kind: 'binomial' as const, set: { n: 4, p: 0.5 }, to: 4 }
    expect(distGoal({ ...base, goal: { text: '', event: [3, 4] } })).toBe('open')
    expect(distGoal({ ...base, start: [3, 4], goal: { text: '', event: [3, 4] } })).toBe('solved at the start')
    expect(distGoal({ ...base, goal: { text: '', chance: [0.05, 0.06] } })).toBe('impossible')
    expect(distGoal({ ...base, view: 'stairs', goal: { text: '', quantile: 0.95 } })).toBe('open')
    const wide = { kind: 'binomial' as const, set: { n: 20 }, sliders: [{ param: 'p', min: 0.1, max: 0.9, step: 0.1, value: 0.1 }], to: 20 }
    expect(distGoal({ ...wide, goal: { text: '', spread: 2.2 } })).toBe('open')
    expect(distGoal({ ...wide, goal: { text: '', spread: 3 } })).toBe('impossible')
    expect(distGoal({ kind: 'binomial', set: { mean: 2 }, sliders: [{ param: 'n', min: 5, max: 100, step: 5, value: 5 }], to: 8, against: { kind: 'poisson', name: '' }, goal: { text: '', close: 0.01 } })).toBe('open')
  })
})

describe('trying it out', () => {
  it('settles on what the theory says', () => {
    const sets: [SamplerName, Record<string, number>][] = [['hits', { n: 8, p: 0.4 }], ['drawn', { w: 5, b: 7, n: 4 }], ['wait', { p: 0.25 }], ['collect', { n: 6 }], ['matches', { n: 6 }], ['records', { n: 6 }], ['higher', { n: 4 }], ['empty', { n: 10, k: 15 }], ['search', { w: 2, b: 10 }]]
    for (const [kind, set] of sets) {
      const got = draw(kind, dice(7), 20000, set)
      const s = SAMPLERS[kind] as { exact?: (s: Record<string, number>) => ReturnType<typeof pmf>; mean: (s: Record<string, number>) => number }
      expect(Math.abs(got.reduce((a, b) => a + b, 0) / got.length - s.mean(set)) / s.mean(set), kind).toBeLessThan(0.03)
      const d = s.exact?.(set)
      if (d) {
        expect(all(d)).toBeCloseTo(1, 5)
        expect(meanOf(d)).toBeCloseTo(s.mean(set), 4)
        d.at.forEach((v, i) => expect(Math.abs(got.filter((x) => x === v).length / got.length - d.p[i]), `${kind} ${v}`).toBeLessThan(0.015))
      }
    }
  })
  it('pays powers of two in the doubling game', () => {
    const got = draw('doubling', dice(3), 5000)
    expect(got.every((v) => Number.isInteger(Math.log2(v)))).toBe(true)
    expect(got.filter((v) => v === 2).length / got.length).toBeCloseTo(0.5, 1)
  })
  it('knows which puzzles can be done', () => {
    expect(sampleGoal({ kind: 'wait', set: { p: 0.2 }, to: 20, what: '', goal: { text: '', n: 100 } })).toBe('open')
  })
})

describe('numbers on outcomes', () => {
  it('piles up the outcomes with the same number', () => {
    expect(piles([0, 1, 1, 2], undefined, 2)).toEqual([0.25, 0.5, 0.25])
    expect(piles([0, 1], [0.2, 0.8], 1)).toEqual([0.2, 0.8])
    expect(stackGoal({ names: ['a', 'b'], want: [0, 1], max: 1, what: '', goal: { text: '' } })).toBe('open')
    expect(stackGoal({ names: ['a', 'b'], want: [0, 0], max: 1, what: '', goal: { text: '' } })).toBe('solved at the start')
    expect(stackGoal({ names: ['a', 'b'], want: [0, 3], max: 1, what: '', goal: { text: '' } })).toBe('impossible')
  })
  it('balances at the average', () => {
    const p = { at: [0, 1, 4], mass: [0.5, 0.25, 0.25], from: 0, to: 4, snap: 0.25, start: 2 }
    expect(balanceSolved(p, {}, 1.25)).toBe(true)
    expect(balanceSolved(p, {}, 1.5)).toBe(false)
    expect(tips(weights(p, {}), 2)).toBeLessThan(0)
    expect(balanceGoal({ ...p, goal: { text: '' } })).toBe('open')
    expect(balanceGoal({ ...p, start: 1.25 })).toBe('solved at the start')
  })
  it('carries bars, and adds the ones that land together', () => {
    const x = { at: [-1, 0, 1, 2], p: [0.1, 0.2, 0.3, 0.4] }
    const y = carry(x, 'square')
    expect(y.at).toEqual([0, 1, 4])
    expect(y.p[1]).toBeCloseTo(0.4)
    expect(carry(x, 'double').p).toEqual(x.p)
    expect(carryFits({ x, rules: ['square'], from: -1, to: 4 })).toBe(true)
    expect(carryFits({ x, rules: ['double'], from: -1, to: 4 })).toBe(false)
    expect(carryGoal({ x, rules: ['square'], from: -1, to: 4, goal: { text: '', rule: 'square' } })).toBe('open')
    expect(carryGoal({ x, rules: ['square'], from: -1, to: 4, goal: { text: '', rule: 'abs' } })).toBe('impossible')
  })
  it('measures spread by squares', () => {
    expect(spreadOf([2, 4, 6, 8])).toEqual({ mean: 5, variance: 5 })
    expect(squaresGoal({ dots: [5, 5, 5, 5], min: 0, max: 10, goal: { text: '', mean: 5, variance: 4 } })).toBe('open')
    expect(squaresGoal({ dots: [5, 5], min: 0, max: 10, goal: { text: '', variance: 0 } })).toBe('solved at the start')
    expect(squaresGoal({ dots: [5, 5], min: 4, max: 6, goal: { text: '', variance: 9 } })).toBe('impossible')
  })
  it('tells linked numbers from independent ones', () => {
    const p: JointSetup = { x: { name: 'X', at: [0, 1] }, y: { name: 'Y', at: [0, 1] }, tables: [{ name: 'a', mass: [[0.25, 0.25], [0.25, 0.25]] }, { name: 'b', mass: [[0.5, 0], [0, 0.5]] }], goal: { text: '', table: 1, column: 0 } }
    expect(jointSound(p)).toBe(true)
    expect(p.tables.map((t) => unlinked(t.mass))).toEqual([true, false])
    // The edges are the same, so they alone can't tell.
    expect(edges(p.tables[0].mass)).toEqual(edges(p.tables[1].mass))
    expect(given(p.tables[1].mass, 0)).toEqual([1, 0])
    expect(jointSolved(p, 1, 0)).toBe(true)
    expect(jointGoal(p)).toBe('open')
  })
})
