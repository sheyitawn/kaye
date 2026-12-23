import { describe, expect, it } from 'vitest'
import { CHANCE_MODELS } from '../src/engine/chancePlots'
import { curve, Phi, phi } from '../src/engine/curves'
import { SAMPLERS } from '../src/engine/numbers'
import { bent, betaAt, betaBelow, calm, carpetGoal, carpetSolved, cloudAt, cloudGoal, columnsGoal, columnsSolved, columnsSound, costOfGuesses, drawPair, farOut, gammaBelow, givenBell, inLand, inRegion, land, LANDS, learnAt, learnGoal, learnPdf, linked, logGamma, margin, marginY, middle, quadsAt, quadsGoal, regionChance, smearAt, smearGoal, split, stretchGoal, type CarpetSetup, type ColumnsSetup, type LandName, type LearnSetup, type SmearSetup, type StretchSetup } from '../src/engine/pairs'

/** The same "random" numbers every time. */
function seeded(seed: number) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0)
const mean = (l: number[]) => sum(l) / l.length
/** Midpoint strips: safe at jumps. */
const area = (f: (x: number) => number, a: number, b: number, n = 20000) => { const h = (b - a) / n; let t = 0; for (let i = 0; i < n; i++) t += f(a + (i + 0.5) * h); return t * h }

describe('A cloud of errors', () => {
  const s = { sx: 3, sy: 2, rho: 0.5, k: 1.5, x: 2 }
  it('has an ellipse whose axes come from the covariance matrix', () => {
    const c = cloudAt({ set: s })
    expect(c.cov).toBeCloseTo(3, 12)
    expect(c.long ** 2 + c.short ** 2).toBeCloseTo(9 + 4, 10)
    expect(c.long ** 2 * c.short ** 2).toBeCloseTo(9 * 4 - 9, 10)
    expect(c.area).toBeCloseTo(Math.PI * 1.5 ** 2 * c.long * c.short, 10)
    // The long axis is an arrow that keeps its line: P v = λ v.
    const v = [Math.cos(c.tilt), Math.sin(c.tilt)]
    expect(9 * v[0] + 3 * v[1]).toBeCloseTo(c.long ** 2 * v[0], 10)
    expect(3 * v[0] + 4 * v[1]).toBeCloseTo(c.long ** 2 * v[1], 10)
    expect(farOut([c.long * v[0], c.long * v[1]], s)).toBeCloseTo(1, 10)
    expect(farOut([-c.short * v[1], c.short * v[0]], s)).toBeCloseTo(1, 10)
  })
  it('knows sums, differences, and what one number says about the other', () => {
    const c = cloudAt({ set: s })
    expect(c.sum ** 2).toBeCloseTo(9 + 4 + 6, 10)
    expect(c.difference ** 2).toBeCloseTo(9 + 4 - 6, 10)
    const r = seeded(8), pts = Array.from({ length: 200000 }, () => drawPair(0.5, r)).map(([u, v]) => [3 * u, 2 * v])
    const near = pts.filter((p) => Math.abs(p[0] - 2) < 0.1).map((p) => p[1])
    expect(mean(near)).toBeCloseTo(c.mean, 1)
    expect(Math.sqrt(mean(near.map((y) => (y - mean(near)) ** 2)))).toBeCloseTo(c.left, 1)
    expect(pts.filter((p) => farOut(p as [number, number], s) < 1.5).length / pts.length).toBeCloseTo(c.inside, 2)
  })
  it('starts from pairs that are calm to the last digit', () => {
    const pts = calm(120)
    expect(mean(pts.map((p) => p[0]))).toBeCloseTo(0, 10)
    expect(mean(pts.map((p) => p[1] ** 2))).toBeCloseTo(1, 10)
    expect(mean(pts.map((p) => p[0] * p[1]))).toBeCloseTo(0, 10)
    const q = quadsAt(linked(pts, s))
    expect(q.cov).toBeCloseTo(3, 10)
    expect(q.rho).toBeCloseTo(0.5, 10)
  })
  it('judges its puzzles', () => {
    const p = { set: { sx: 1, sy: 1, rho: 0, k: 1 }, r: 4, sliders: [{ param: 'k', min: 1, max: 3, step: 0.1, value: 1 }], goal: { text: '', inside: [0.49, 0.52] as [number, number] } }
    expect(cloudGoal(p)).toBe('open')
    expect(cloudGoal({ ...p, goal: { text: '', inside: [0.999, 1] } })).toBe('impossible')
    expect(cloudGoal({ ...p, goal: { text: '', inside: [0.3, 0.5] } })).toBe('solved at the start')
  })
})

describe('Points and their rectangles', () => {
  it('averages signed areas', () => {
    const q = quadsAt([[0, 0], [2, 1], [4, 5]])
    expect([q.mx, q.my]).toEqual([2, 2])
    expect(q.cov).toBeCloseTo((4 + 0 + 6) / 3, 12)
    expect(quadsAt([[-1, 1], [0, 0], [1, 1]]).cov).toBe(0)
    expect(quadsAt([[0, 1], [0, 2]]).rho).toBeNaN()
  })
  it('judges its puzzles', () => {
    const p = { dots: [[-2, -1], [0, 0], [2, 1]] as [number, number][], r: 4, snap: 1, goal: { text: '', cov: [0, 0] as [number, number] } }
    expect(quadsGoal(p)).toBe('open')
    expect(quadsGoal({ ...p, goal: { text: '', cov: [500, 600] } })).toBe('impossible')
    expect(quadsGoal({ ...p, goal: { text: '', cov: [1, 2] } })).toBe('solved at the start')
  })
})

describe('Chance over a piece of the plane', () => {
  const sets: Partial<Record<LandName, Record<string, number>>> = { bell: { rho: 0.6 }, race: { a: 0.5, b: 1, to: 6 } }
  const names = Object.keys(LANDS) as LandName[]
  it.each(names)('%s holds a chance of 1, and both margins do too', (k) => {
    const s = sets[k] ?? {}
    const wide = k === 'bell' ? [-7, 7] : k === 'race' ? [0, 60] : land(k).x(s)
    expect(area((x) => margin(k, x, s), wide[0], wide[1], 3000)).toBeCloseTo(1, 2)
    const tall = k === 'bell' ? [-7, 7] : k === 'race' ? [0, 40] : land(k).y(s)
    expect(area((y) => marginY(k, y, s), tall[0], tall[1], 600)).toBeCloseTo(1, 1)
    const [x0, x1] = land(k).x(s), [y0, y1] = land(k).y(s)
    if (k !== 'stick') for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) expect(inLand(k, x0 + ((x1 - x0) * i) / 20, y0 + ((y1 - y0) * j) / 20, s)).toBeLessThanOrEqual(land(k).top(s) + 1e-9)
  })
  it('agrees with what is known by heart', () => {
    expect(margin('disc', 0.6, {})).toBeCloseTo((2 / Math.PI) * 0.8, 6)
    expect(marginY('stick', 0.25, {})).toBeCloseTo(Math.log(4), 2)
    expect(margin('corner', 0.3, {})).toBeCloseTo(1.4, 8)
    expect(margin('ramp', 0.3, {})).toBeCloseTo(0.8, 8)
    expect(margin('bell', 1, { rho: 0.6 })).toBeCloseTo(phi(1), 6)
    expect(inLand('bell', 1, 0.2, { rho: 0.6 }) / phi(1)).toBeCloseTo(givenBell(0.2, 1, 0.6), 8)
  })
  it('measures marked parts', () => {
    const at = (kind: LandName, region: CarpetSetup['region'], set: Record<string, number>) => regionChance({ kind, region, set })
    expect(at('square', 'apart', { t: 0.25 })).toBeCloseTo(1 - 0.75 ** 2, 3)
    expect(at('square', 'sum', { t: 0.5 })).toBeCloseTo(0.125, 3)
    expect(at('square', 'max', { t: 0.7 })).toBeCloseTo(0.49, 3)
    expect(at('square', 'above', {})).toBeCloseTo(0.5, 3)
    expect(at('race', 'above', { a: 0.5, b: 1, to: 6 })).toBeCloseTo(1 / 3, 2)
    expect(at('bell', 'sum', { rho: 0.6, t: 1 })).toBeCloseTo(Phi(1 / Math.sqrt(3.2)), 2)
    const r = seeded(3), n = 60000
    let hits = 0
    for (let i = 0; i < n; i++) { const x = r(), y = r() * x; if (inRegion('sum', x, y, 0.8)) hits++ }
    expect(at('stick', 'sum', { t: 0.8 })).toBeCloseTo(hits / n, 1)
  })
  it('judges its puzzles', () => {
    const p: CarpetSetup = { kind: 'disc', slice: { value: 0, step: 0.1 }, goal: { text: '', x: [0.75, 0.85], stretched: true } }
    expect(carpetGoal(p)).toBe('open')
    expect(carpetSolved(p, {}, 0.8, false)).toBe(false)
    expect(carpetGoal({ ...p, goal: { text: '', x: [2, 3] } })).toBe('impossible')
    expect(carpetGoal({ kind: 'square', region: 'apart', sliders: [{ param: 't', min: 0, max: 1, step: 0.05, value: 0.1 }], goal: { text: '', chance: [0.48, 0.52] } })).toBe('open')
  })
})

describe('A belief about a chance or a rate', () => {
  it('has the right area, middle and spread', () => {
    for (const [a, b] of [[1, 1], [3, 9], [40, 12], [260, 180]]) {
      expect(area((x) => betaAt(x, a, b), 0, 1)).toBeCloseTo(1, 5)
      expect(betaBelow(0.4, a, b)).toBeCloseTo(area((x) => betaAt(x, a, b), 0, 0.4), 5)
      const { mean: m, sd } = learnAt('beta', a, b)
      expect(area((x) => x * betaAt(x, a, b), 0, 1)).toBeCloseTo(m, 5)
      expect(Math.sqrt(area((x) => (x - m) ** 2 * betaAt(x, a, b), 0, 1))).toBeCloseTo(sd, 5)
    }
    expect(logGamma(150)).toBeCloseTo(sum(Array.from({ length: 149 }, (_, i) => Math.log(i + 1))), 8)
    expect(gammaBelow(2, 4, 2)).toBeCloseTo(curve('nth').cdf(2, { rate: 2, n: 4 }), 6)
    const g = learnAt('gamma', 6, 2)
    expect(area((x) => x * learnPdf('gamma', x, 6, 2), 0, 30)).toBeCloseTo(g.mean, 5)
    const [lo, hi] = middle('beta', 8, 4)
    expect(betaBelow(hi, 8, 4) - betaBelow(lo, 8, 4)).toBeCloseTo(0.95, 6)
    const w = middle('gamma', 6, 2)
    expect(gammaBelow(w[1], 6, 2) - gammaBelow(w[0], 6, 2)).toBeCloseTo(0.95, 4)
  })
  it('judges its puzzles', () => {
    const p: LearnSetup = { kind: 'beta', a: 1, b: 1, goal: { text: '', mean: [0.7, 0.8], n: 8 } }
    expect(learnGoal(p)).toBe('open')
    expect(learnGoal({ ...p, goal: { text: '', sd: [0, 0.001] } })).toBe('impossible')
    expect(learnGoal({ ...p, goal: { text: '', mean: [0.4, 0.6] } })).toBe('solved at the start')
    expect(learnGoal({ ...p, truth: 0.3, goal: { text: '', n: 50 } })).toBe('open')
    expect(learnGoal({ kind: 'gamma', a: 4, b: 2, time: 1, goal: { text: '', sd: [0, 0.5] } })).toBe('open')
  })
})

describe('Adding is smearing', () => {
  it('finds the curve of a sum', () => {
    const flat = { kind: 'uniform' as const, set: { a: 0, b: 1 } }
    for (const t of [0.3, 1, 1.6]) expect(smearAt({ f: flat, g: flat, from: 0, to: 2 }, t)).toBeCloseTo(t < 1 ? t : 2 - t, 2)
    const wait = { kind: 'expo' as const, set: { rate: 0.5 } }
    for (const t of [1, 4, 9]) expect(smearAt({ f: wait, g: wait, from: 0, to: 20 }, t)).toBeCloseTo(curve('nth').pdf(t, { rate: 0.5, n: 2 }), 3)
    const [p, q] = [{ kind: 'normal' as const, set: { mu: 1, sd: 3 } }, { kind: 'normal' as const, set: { mu: 2, sd: 4 } }]
    expect(smearAt({ f: p, g: q, from: -30, to: 30 }, 5)).toBeCloseTo(curve('normal').pdf(5, { mu: 3, sd: 5 }), 6)
    const s: SmearSetup = { f: flat, g: flat, from: 0, to: 2, t: { min: 0, max: 2, step: 0.1, value: 0.2 }, goal: { text: '', t: [0.95, 1.05] } }
    expect(smearGoal(s)).toBe('open')
    expect(smearGoal({ ...s, goal: { text: '', t: [3, 4] } })).toBe('impossible')
  })
})

describe('A random number sent through a function', () => {
  it('finds the new curve', () => {
    const z = { kind: 'normal' as const, set: { mu: 0, sd: 1 } }
    for (const y of [0.3, 1, 2.5]) {
      expect(bent({ ...z, bend: 'square' }, y)).toBeCloseTo(phi(Math.sqrt(y)) / Math.sqrt(y), 10)
      expect(bent({ ...z, bend: 'exp' }, y)).toBeCloseTo(curve('lognormal').pdf(y, z.set), 10)
      expect(bent({ kind: 'uniform', set: { a: -Math.PI / 2, b: Math.PI / 2 }, bend: 'tan' }, y)).toBeCloseTo(1 / (Math.PI * (1 + y * y)), 10)
      expect(bent({ ...z, bend: 'double' }, y)).toBeCloseTo(phi(y / 2) / 2, 10)
    }
    expect(area((y) => bent({ kind: 'uniform', set: { a: 0, b: 2 }, bend: 'square' }, y), 0, 4, 200000)).toBeCloseTo(1, 2)
    expect(area((y) => bent({ kind: 'uniform', set: { a: 1, b: 4 }, bend: 'root' }, y), 1, 2)).toBeCloseTo(1, 6)
    expect(area((y) => bent({ kind: 'uniform', set: { a: 1, b: 4 }, bend: 'turn' }, y), 0.25, 1)).toBeCloseTo(1, 6)
    const s: StretchSetup = { kind: 'uniform', set: { a: 0, b: 2 }, bend: 'square', x: { min: 0, max: 2, step: 0.1, value: 1 }, y: [0, 4], goal: { text: '', slope: [2.95, 3.05] } }
    expect(stretchGoal(s)).toBe('open')
    expect(stretchGoal({ ...s, goal: { text: '', slope: [9, 10] } })).toBe('impossible')
  })
})

describe('Two live plots', () => {
  it('finds the best mix, and what a long life says', () => {
    const b = CHANCE_MODELS.linkmix({ w: 0.8, s1: 3, s2: 6, rho: 0.4 }).out!
    // Two equations: the derivative of the variance is zero, and no other share does better.
    for (let w = -0.5; w <= 1.5; w += 0.01) expect(CHANCE_MODELS.linkmix({ w, s1: 3, s2: 6, rho: 0.4 }).out!.off).toBeGreaterThanOrEqual(b.least - 1e-12)
    expect(CHANCE_MODELS.linkmix({ w: 0.5, s1: 1, s2: 1, rho: 1 }).out!.off).toBeCloseTo(1, 10)
    expect(CHANCE_MODELS.older({ good: 1000, bad: 500, p: 0.5, t: 0 }).out!.belief).toBeCloseTo(50, 10)
    expect(CHANCE_MODELS.older({ good: 1000, bad: 500, p: 0.5, t: 1000 }).out!.belief).toBeCloseTo(100 / (1 + Math.exp(-1)), 10)
  })
  it('waits longer for the same twice', () => {
    for (const same of [0, 1]) { const p = SAMPLERS.pattern.exact({ same }); expect(sum(p.p)).toBeCloseTo(1, 4); expect(sum(p.p.map((v, i) => v * p.at[i]))).toBeCloseTo(SAMPLERS.pattern.mean({ same }), 2) }
  })
})

describe('Groups', () => {
  const p: ColumnsSetup = { groups: [{ name: 'a', dots: [1, 3] }, { name: 'b', dots: [4, 5, 9] }], range: [0, 12], snap: 0.5, mode: 'guess', start: [6, 6], goal: { text: '', best: true } }
  it('splits the variance into inside and between', () => {
    const s = split([[1, 3], [4, 5, 9]])
    expect(s.inside + s.between).toBeCloseTo(s.total, 12)
    expect(s.inside).toBeCloseTo((2 + 14) / 5, 12)
    expect(costOfGuesses([[1, 3], [4, 5, 9]], [2, 6])).toBeCloseTo(s.inside, 12)
  })
  it('judges its puzzles', () => {
    expect(columnsGoal(p)).toBe('open')
    expect(columnsSolved(p, [2, 6])).toBe(true)
    expect(columnsSolved(p, [2, 5])).toBe(false)
    expect(columnsGoal({ ...p, start: [2, 6] })).toBe('solved at the start')
    expect(columnsGoal({ ...p, mode: 'split', goal: { text: '', share: [0, 0.01] } })).toBe('open')
    expect(columnsGoal({ ...p, mode: 'split', goal: { text: '', between: [900, 1000] } })).toBe('impossible')
    expect(columnsSound(p)).toBe(true)
    expect(columnsSound({ ...p, range: [0, 8] })).toBe(false)
  })
})
