import { describe, expect, it } from 'vitest'
import { addUp, addupGoal, arrivalsGoal, arrive, averageOf, bestOf, boxes, centresGoal, centresSolved, costOf, curve, CURVES, densityGoal, densitySolved, densitySound, drawFrom, estimateGoal, gamma, gapsAfter, histogramGoal, likelyGoal, logLikelihood, Phi, phi, sampleRound, throughGoal, turnUp, under, type CurveName, type DensitySetup } from '../src/engine/curves'
import { draw, meanOf, momentsOf, pmf, SAMPLERS, varOf } from '../src/engine/numbers'
import { CHANCE_MODELS } from '../src/engine/chancePlots'

/** The same "random" numbers every time. */
function seeded(seed: number) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const SETS: [CurveName, Record<string, number>, number, number][] = [
  ['uniform', { a: -2, b: 3 }, -2, 3], ['normal', { mu: 1, sd: 2 }, -17, 19], ['expo', { rate: 0.5 }, 0, 90], ['nth', { rate: 2, n: 4 }, 0, 40], ['last', { rate: 1, n: 3 }, 0, 50], ['logistic', { mu: 1, s: 0.5 }, -24, 26],
  ['rayleigh', { s: 2 }, 0, 26], ['triangle', { a: 0, b: 5, c: 1 }, 0, 5], ['lognormal', { mu: 0, sd: 0.4 }, 0, 40], ['weibull', { k: 2.5, scale: 3 }, 0, 20], ['weibull', { k: 1, scale: 3 }, 0, 130], ['humps', { mu: 0, sd: 1, gap: 3 }, -14, 14], ['place', { j: 2, n: 5 }, 0, 1], ['place', { j: 9, n: 9 }, 0, 1],
]
/** Simpson with many strips. */
const area = (f: (x: number) => number, a: number, b: number, n = 40000) => { const h = (b - a) / n; let t = f(a) + f(b); for (let i = 1; i < n; i++) t += f(a + i * h) * (i % 2 ? 4 : 2); return (t * h) / 3 }

describe('Chance as an area', () => {
  it('knows the bell', () => {
    expect(Phi(0)).toBe(0.5)
    expect(Phi(1.96)).toBeCloseTo(0.9750021, 7)
    expect(Phi(-3)).toBeCloseTo(0.0013498980316, 12)
    expect(Phi(6)).toBeCloseTo(1 - 9.8659e-10, 12)
    expect(area(phi, -9, 9)).toBeCloseTo(1, 10)
    expect(gamma(5)).toBeCloseTo(24, 9)
    expect(gamma(0.5)).toBeCloseTo(Math.sqrt(Math.PI), 10)
  })
  it.each(SETS)('%s %o: area 1, S-curve, average, spread, lean and tails fit together', (kind, s, from, to) => {
    const f = curve(kind), m = f.about(s), pdf = (x: number) => f.pdf(x, s)
    expect(area(pdf, from, to)).toBeCloseTo(1, 3)
    for (const q of [0.1, 0.35, 0.6, 0.9]) { const x = under(kind, s, q); expect(f.cdf(x, s)).toBeCloseTo(q, 6); expect(area(pdf, from, x)).toBeCloseTo(q, 3) }
    expect(area((x) => x * pdf(x), from, to)).toBeCloseTo(m.mean, 2)
    const c = (k: number) => area((x) => ((x - m.mean) / m.sd) ** k * pdf(x), from, to)
    expect(c(2)).toBeCloseTo(1, 2)
    expect(c(3)).toBeCloseTo(m.skew, 1)
    expect(Math.abs(c(4) - 3 - m.kurt)).toBeLessThan(0.06)
    const best = pdf(f.mode(s) || 1e-9)
    for (let i = 0; i <= 200; i++) expect(pdf(from + ((to - from) * i) / 200)).toBeLessThanOrEqual(best + 1e-9)
  })
  it('has a heavy curve that looks like a bell, with the same spread', () => {
    const s = { mu: 0, sd: 1 }
    expect(area((x) => x * x * CURVES.heavy.pdf(x, s), -4000, 4000, 800000)).toBeCloseTo(1, 2)
    expect(1 - CURVES.heavy.cdf(4, s)).toBeGreaterThan(50 * (1 - Phi(4)))
    expect(CURVES.squared.cdf(0.25)).toBe(0.5)
  })
  it('draws from every curve', () => {
    const r = seeded(4)
    for (const [kind, s] of SETS) { const x = Array.from({ length: 6000 }, () => drawFrom(kind, s, r)); const m = curve(kind).about(s); expect(Math.abs(averageOf(x) - m.mean)).toBeLessThan(0.06 * m.sd); for (const q of [0.1, 0.5, 0.9]) { const at = under(kind, s, q); expect(Math.abs(x.filter((v) => v <= at).length / x.length - q)).toBeLessThan(0.02) } }
  })
  it('judges areas', () => {
    const p: DensitySetup = { kind: 'normal', set: { mu: 0, sd: 1 }, from: -4, to: 4, snap: 0.1, start: [-4, 4], goal: { text: '', ends: [-1, 1] } }
    expect(densityGoal(p)).toBe('open')
    expect(densitySolved(p, {}, [-1, 1])).toBe(true)
    expect(densityGoal({ ...p, start: [-1, 1] })).toBe('solved at the start')
    expect(densityGoal({ ...p, goal: { text: '', area: [1.1, 1.2] } })).toBe('impossible')
    expect(densityGoal({ ...p, one: true, goal: { text: '', quantile: 0.9 } })).toBe('open')
    expect(densitySolved({ ...p, one: true, goal: { text: '', quantile: 0.9 } }, {}, [-4, 1.3])).toBe(true)
    expect(densityGoal({ ...p, sliders: [{ param: 'sd', min: 0.5, max: 3, step: 0.5, value: 1 }], goal: { text: '', set: { sd: [2, 2] } } })).toBe('open')
    expect(densitySound(p)).toBe(true)
    expect(densitySound({ ...p, to: 0, start: [-4, 0] })).toBe(false)
  })
  it('puts draws into boxes', () => {
    const b = boxes([0, 0.1, 0.9, 1, 5], 0, 2, 0.5)
    expect(b.map((x) => x.share)).toEqual([0.4, 0.2, 0.2, 0])
    expect(histogramGoal({ kind: 'expo', set: { rate: 1 }, from: 0, to: 5, widths: [1, 0.5], width: 1, goal: { text: '', n: 100, width: 0.5 } })).toBe('open')
    expect(histogramGoal({ kind: 'expo', from: 0, to: 5, widths: [1, 0.5], width: 1, goal: { text: '', n: 100, width: 0.1 } })).toBe('impossible')
    expect(throughGoal({ kind: 'expo', set: { rate: 1 }, from: 0, to: 5, start: 0.5, goal: { text: '', n: 500 } })).toBe('open')
  })
})

describe('Arrivals', () => {
  const r = seeded(9)
  it('arrive at the right rate, and clump', () => {
    const counts = Array.from({ length: 4000 }, () => arrive(3, 1, r).length)
    expect(averageOf(counts)).toBeCloseTo(3, 0)
    expect(averageOf(counts.map((c) => (c - 3) ** 2))).toBeGreaterThan(2.7)
  })
  it('make you wait longer than half a gap', () => {
    const many = (table: boolean) => { const t = Array.from({ length: 20000 }, () => turnUp(0.1, table, r)); return [averageOf(t.map((x) => x.gap)), averageOf(t.map((x) => x.wait))] }
    const [g1, w1] = many(true), [g2, w2] = many(false)
    expect(g1).toBeCloseTo(10, 6); expect(Math.abs(w1 - 5)).toBeLessThan(0.1)
    expect(Math.abs(g2 - 20)).toBeLessThan(0.4); expect(Math.abs(w2 - 10)).toBeLessThan(0.3)
    // The same, found by throwing darts at one long line.
    const line = arrive(0.1, 400000, r), gaps: number[] = []
    for (let i = 0; i < 20000; i++) { const x = r() * line.at(-1)!; let [lo, hi] = [-1, line.length - 1]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (line[m] < x) lo = m; else hi = m } gaps.push(line[hi] - (lo < 0 ? 0 : line[lo])) }
    expect(Math.abs(averageOf(gaps) - 20)).toBeLessThan(0.5)
    // Watching 100 minutes at a time must not favour the short gaps.
    const seen = Array.from({ length: 4000 }, () => gapsAfter(arrive(0.1, 100, r), 0.1, 100, r)).flat()
    expect(Math.abs(averageOf(seen) - 10)).toBeLessThan(0.25)
    expect(arrivalsGoal({ rate: 0.1, show: 'wait', timetable: true, goal: { text: '', n: 100, random: true } })).toBe('open')
  })
  it('come first in proportion to their rates, and every place is equally likely', () => {
    const s = { a: 1, b: 2, c: 3 }, x = draw('race', r, 20000, s)
    SAMPLERS.race.exact(s).p.forEach((p, i) => expect(Math.abs(x.filter((v) => v === i + 1).length / 20000 - p)).toBeLessThan(0.012))
    const y = draw('rank', r, 20000, { n: 5 })
    for (let k = 1; k <= 5; k++) expect(Math.abs(y.filter((v) => v === k).length / 20000 - 0.2)).toBeLessThan(0.012)
    const bell = pmf('bell', { mean: 20 }, 80)
    expect(meanOf(bell)).toBeCloseTo(20, 1); expect(varOf(bell)).toBeCloseTo(20, 1); expect(momentsOf('bell', { mean: 20 }).variance).toBe(20)
  })
})

describe('Centres, likelihood and samples', () => {
  it('the average has the smallest squared miss, the median the smallest distance', () => {
    const d = [1, 2, 3, 4, 15]
    for (let c = 0; c <= 15; c += 0.25) { expect(costOf(d, c, 'squares')).toBeGreaterThanOrEqual(costOf(d, 5, 'squares') - 1e-9); expect(costOf(d, c, 'distance')).toBeGreaterThanOrEqual(costOf(d, 3, 'distance') - 1e-9) }
    const p = { dots: d, min: 0, max: 15, snap: 0.5, guess: 10, cost: 'distance' as const, goal: { text: '', best: true } }
    expect(centresGoal(p)).toBe('open'); expect(centresSolved(p, d, 3)).toBe(true); expect(centresSolved(p, d, 5)).toBe(false)
    expect(centresGoal({ dots: [4, 5, 6], min: 0, max: 12, goal: { text: '', apart: 2 } })).toBe('open')
    expect(centresGoal({ dots: [4, 5, 6], min: 0, max: 12, goal: { text: '', apart: 9 } })).toBe('impossible')
  })
  it('the most likely bell sits on the average', () => {
    const data = [4.1, 4.4, 5, 5.3, 5.7]
    const p = { data, from: 2, to: 8, mu: { value: 3, step: 0.1 }, sd: { value: 1, step: 0.1, min: 0.3, max: 2 }, free: 'both' as const, what: '', goal: { text: '' } }
    expect(likelyGoal(p)).toBe('open')
    const m = averageOf(data), sd = Math.sqrt(averageOf(data.map((x) => (x - m) ** 2)))
    expect(bestOf(p)).toBeLessThanOrEqual(logLikelihood(data, m, sd) + 1e-12)
    expect(bestOf(p)).toBeCloseTo(logLikelihood(data, 4.9, 0.6), 1)
  })
  it('dividing by n is too small on average, by n − 1 is right', () => {
    const r = seeded(2), q = averageOf(Array.from({ length: 40000 }, () => sampleRound(3, 2, r).squares))
    expect(Math.abs(q / 2 - 4)).toBeLessThan(0.1); expect(Math.abs(q / 3 - 8 / 3)).toBeLessThan(0.08)
    expect(estimateGoal({ sd: 2, n: { param: 'n', min: 2, max: 9, step: 1, value: 3 }, what: '', goal: { text: '', rounds: 1000 } })).toBe('open')
  })
  it('adds two dice along the diagonals', () => {
    const die = { at: [1, 2, 3, 4, 5, 6], p: Array(6).fill(1 / 6) }, two = addUp(die, die)
    expect(two.at).toHaveLength(11); expect(two.p[5]).toBeCloseTo(1 / 6, 12); expect(varOf(two)).toBeCloseTo(35 / 6, 10)
    expect(addupGoal({ x: { ...die, name: '' }, y: { ...die, name: '' }, start: 2, goal: { text: '', sum: 7 } })).toBe('open')
  })
  it('draws moments and wear', () => {
    const end = (which: number, terms: number, t: number) => CHANCE_MODELS.fingerprint({ which, terms, t }).out!
    for (const which of [0, 1, 2]) expect(end(which, 12, 0.3).part).toBeCloseTo(end(which, 12, 0.3).whole, 5)
    expect(CHANCE_MODELS.hazard({ k: 1, scale: 50, at: 10 }).out!.rate).toBeCloseTo(2, 9)
    expect(CHANCE_MODELS.hazard({ k: 3, scale: 50, at: 10 }).out!.rate).toBeLessThan(CHANCE_MODELS.hazard({ k: 3, scale: 50, at: 80 }).out!.rate)
  })
})
