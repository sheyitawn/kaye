import { describe, expect, it } from 'vitest'
import { cruise, drag, eigen, FLOWS, follow, kindOf, rests, stepNumbers, swing } from '../src/engine/motion'
import { shaken } from '../src/engine/motionPlots'
import { MODELS } from '../src/engine/plotModels'

const at = (pts: [number, number][], x: number) => pts.reduce((b, p) => (Math.abs(p[0] - x) < Math.abs(b[0] - x) ? p : b))[1]
const last = <T>(a: T[]) => a[a.length - 1]

describe('motions', () => {
  it('a boat pushed off the jetty stops where speed over drag says', () => {
    for (const v of [0.5, 1, 2]) expect(last(follow('coast', [0, v], { c: 0.25 }, 60)).x).toBeCloseTo(v / 0.25, 3)
  })
  it('small rolls keep their period and lose size as the damping says', () => {
    const run = follow('roll', [2, 0], { P: 1.6, z: 0 }, 1.6, 400)
    expect(last(run).x).toBeCloseTo(2, 2)
    const damped = follow('roll', [2, 0], { P: 1.6, z: 0.1 }, 16, 4000)
    const peaks = damped.filter((q, i) => i && i < damped.length - 1 && q.x > damped[i - 1].x && q.x >= damped[i + 1].x).map((q) => q.x)
    expect(peaks[1] / peaks[0]).toBeCloseTo(Math.exp((-2 * Math.PI * 0.1) / Math.sqrt(1 - 0.01)), 2)
  })
  it('without damping the energy of a roll stays, with damping it only falls', () => {
    const E = FLOWS.roll.energy
    const free = follow('roll', [30, 0], { z: 0 }, 12)
    for (const q of free) expect(E(q.x, q.y, { P: 1.6, z: 0 })).toBeCloseTo(E(30, 0, { P: 1.6, z: 0 }), 3)
    const lossy = follow('roll', [30, 0], { z: 0.06 }, 12).map((q) => E(q.x, q.y, { P: 1.6, z: 0.06 }))
    lossy.slice(1).forEach((e, i) => expect(e).toBeLessThanOrEqual(lossy[i] + 1e-9))
  })
  it('finds the resting points of a balanced stick, up and down', () => {
    const r = rests('pendulum', { c: 0.3 })
    expect(r.map((q) => q.at[0] / Math.PI)).toHaveLength(5)
    r.forEach((q) => expect(q.kind).toBe(Math.round(q.at[0] / Math.PI) % 2 ? 'sink' : 'saddle'))
    expect(rests('pendulum', { c: 0 }).filter((q) => q.kind === 'centre')).toHaveLength(2)
  })
  it('a large ship cannot go straight by itself (Åström & Murray ex. 5.8)', () => {
    const r = rests('tanker')
    expect(r.map((q) => q.kind)).toEqual(['sink', 'saddle', 'sink'])
    expect(r[2].at[0]).toBeCloseTo(0.075, 4)
    expect(r[2].at[1]).toBeCloseTo(-0.1875, 4)
    expect(rests('tanker', { rudder: 1 })).toHaveLength(1)
  })
  it('a boat with negative GM rests at the angle of loll', () => {
    const r = rests('loll', { GM: -2 })
    const angle = (Math.atan(Math.sqrt((2 * 2) / 15)) * 180) / Math.PI
    expect(r.map((q) => q.kind)).toEqual(['sink', 'saddle', 'sink'])
    expect(r[2].at[0]).toBeCloseTo(angle, 3)
    expect(MODELS.fold({ kind: 1, at: -2 }).out.lean).toBeCloseTo(angle, 6)
    expect(rests('loll', { GM: 2 }).map((q) => q.kind)).toEqual(['sink'])
  })
  it('hares and lynxes settle or go round, depending on the hunters', () => {
    const pair = (a: number) => rests('lynx', { a }).find((q) => q.at[0] > 1 && q.at[1] > 1)!
    expect(pair(3.2).kind).toBe('source')
    expect(pair(2).kind).toBe('sink')
    expect(pair(3.2).at[0]).toBeCloseTo((50 * 0.56) / (3.2 * 0.6 - 0.56), 4)
    const round = last(follow('cycle', [0.1, 0], {}, 40))
    expect(Math.hypot(round.x, round.y)).toBeCloseTo(1, 4)
  })
})

describe('eigenvalues', () => {
  it('match hand-worked pairs and their names', () => {
    expect(eigen(2, -1, -1, 2).map((l) => l.re)).toEqual([3, 1])
    expect(eigen(0, 1, -4, 0)).toEqual([
      { re: 0, im: 2 },
      { re: 0, im: -2 },
    ])
    expect(kindOf(eigen(0, 1, -4, 0))).toBe('centre')
    expect(kindOf(eigen(0, 1, -4, -1))).toBe('sink')
    expect(kindOf(eigen(0, 1, 1, 0))).toBe('saddle')
    expect(kindOf(eigen(0, 1, 0, 0))).toBe('undecided')
  })
  it('a pole pair gives its half-life and its swing', () => {
    expect(swing(-0.5, 0, Math.LN2 / 0.5)).toBeCloseTo(0.5, 9)
    expect(swing(0, 2, Math.PI)).toBeCloseTo(1, 9)
  })
})

describe('plots', () => {
  it('drag eats the thrust at cruising speed', () => {
    for (const F of [5, 20, 40]) expect(drag(cruise(F))).toBeCloseTo(F, 9)
    expect(cruise(20)).toBeCloseTo(1, 9)
    expect(last(MODELS.surge({ F: 20, T: 40 }).line)[1]).toBeCloseTo(1, 3)
  })
  it('the straight-line model is right near its speed and wrong far from it', () => {
    const near = [0, 1].map((kind) => MODELS.surge({ kind, F0: 20, F: 22 }).out.top)
    expect(Math.abs(near[0] - near[1])).toBeLessThan(0.003)
    const far = [0, 1].map((kind) => MODELS.surge({ kind, F0: 20, F: 0 }).out.top)
    expect(far[0]).toBeCloseTo(0, 9)
    expect(far[1]).toBeCloseTo(1 - 20 / 36, 9)
  })
  it('steps that are too long blow up, short ones follow the truth', () => {
    expect(Math.abs(last(MODELS.euler({ kind: 1, tau: 2, h: 4.5, T: 45 }).line)[1])).toBeGreaterThan(5)
    expect(MODELS.euler({ kind: 1, tau: 2, h: 0.05 }).out.off).toBeLessThan(0.006)
  })
  it('overshoot and swing of a second-order step fit the formulas', () => {
    for (const z of [0.2, 0.5, 0.7]) {
      const o = MODELS.second({ P: 4, z }).out
      expect(o.over).toBeCloseTo(100 * Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)), 0)
    }
    expect(MODELS.second({ P: 4, z: 1 }).out.over).toBe(0)
    expect(stepNumbers([[0, 0], [1, 0.5], [2, 1], [3, 1]]).rise).toBeCloseTo(1.6, 9)
  })
  it('a shaken boat reaches the gain and lag that the formula gives', () => {
    const { gain, lag } = shaken(0.5, 1.6, 0.2)
    const tail = MODELS.shake({ P: 1.6, z: 0.2, f: 0.5, T: 40 }).line.filter((p) => p[0] > 30)
    expect(Math.max(...tail.map((p) => p[1]))).toBeCloseTo(gain, 2)
    expect(shaken(1 / 1.6, 1.6, 0.1).gain).toBeCloseTo(5, 9)
    expect(shaken(1 / 1.6, 1.6, 0.1).lag).toBeCloseTo(90, 9)
    expect(lag).toBeGreaterThan(0)
  })
  it('fish: a quarter of r·k is the most that can be caught for ever', () => {
    expect(MODELS.fish({ h: 19 }).out.end).toBeGreaterThan(50)
    expect(MODELS.fish({ h: 21, T: 60 }).out.end).toBe(0)
    expect(MODELS.fish({ h: 15, x0: 24 }).out.end).toBe(0)
    expect(MODELS.fish({ h: 15, x0: 26, T: 60 }).out.end).toBeCloseTo(75, 1)
  })
  it('tablets, ladders and fast helpers', () => {
    const d = MODELS.doses({ every: 6, half: 6 }).out
    expect([d.keep, d.top, d.low]).toEqual([0.5, 2, 1])
    expect(MODELS.ladder({ a: 0.5, b: 1, x0: 0, n: 40 }).out.end).toBeCloseTo(2, 9)
    expect(MODELS['two-lags']({ fast: 0.1, slow: 3 }).out.off).toBeLessThan(3)
    expect(at(MODELS.modes({ slow: 6, fast: 0.8 }).line, 0)).toBe(2)
  })
})
