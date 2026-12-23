import { describe, expect, it } from 'vitest'
import { answer, at, build, bumpFacts, closing, inLoop, margins, numbers, polesAt, response, roots, series, shape, size, unstable, type C } from '../src/engine/loops'

const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b), `${a} against ${b}`).toBeLessThanOrEqual(tol)
const three = build({ k: 3, lags: [1, 1, 1] })

describe('transfer functions', () => {
  it('builds polynomials from parts', () => {
    expect(build({ k: 2, lags: [3], leads: [0.5] })).toEqual({ num: [1, 2], den: [3, 1], delay: 0 })
    expect(build({ k: 'K', int: 1, lags: ['T'] }, { K: 4, T: 2 })).toEqual({ num: [4], den: [2, 1, 0], delay: 0 })
    expect(build({ pid: [2, 3, 0] })).toEqual({ num: [2, 3], den: [1, 0], delay: 0 })
    expect(build({ pid: [2, 0, 4, 0.1] }).den).toEqual([0.1, 1])
    near(size(at(build({ pid: [2, 3, 4, 0.1] }), [0, 1e6])), 2 + 4 / 0.1, 1e-3)
    expect(build({ swings: [[2, 0.1]] }).den).toEqual([0.25, 0.1, 1])
  })
  it('answers e^(st) with its value there', () => {
    expect(at(build({ k: 6, lags: [1] }), [1, 0])).toEqual([3, 0])
    near(size(at(build({ lags: [1], delay: 2 }), [0, 1])), Math.SQRT1_2, 1e-12)
    near(size(at(build({ dips: [[2, 0]] }), [0, 2])), 0, 1e-12)
  })
  it('finds roots', () => {
    const r = roots([1, 6, 11, 6])
    ;[-1, -2, -3].forEach((v, i) => near(r[i][0], v, 1e-9))
    const p = roots([1, 2, 5])
    near(p[0][0], -1, 1e-9)
    near(p[0][1], 2, 1e-9)
  })
  it('follows the phase without jumps', () => {
    const r = response(three, 0.01, 1000, 200)
    near(r[0].p, -3 * Math.atan(0.01) * (180 / Math.PI), 0.01)
    near(r[200].p, -270, 0.4)
    near(response(build({ int: 2 }), 0.1, 10, 50)[25].p, -180, 1e-6)
    near(response(build({ falls: [1] }), 0.01, 100, 100)[100].p, -90, 0.7)
  })
})

describe('stability', () => {
  it('gives the margins of a known loop', () => {
    const m = margins(three)
    near(m.gm, 8 / 3, 1e-3)
    near(m.wp, Math.sqrt(3), 1e-3)
    near(m.pm, 41.7, 0.05)
    near(m.wc, Math.sqrt(3 ** (2 / 3) - 1), 1e-3)
    // By hand at ω = 1.3: L = −0.627 − 0.262j, so the distance to −1 is 0.456. The shortest is a hair below.
    near(m.sm, 0.4545, 5e-4)
  })
  it('sees that good margins can hide a bad loop', () => {
    const m = margins(build({ k: (0.38 * 0.55) / 0.5, int: 1, lags: [1], dips: [[Math.sqrt(0.55), 0.05 / Math.sqrt(0.55)]], swings: [[Math.sqrt(0.5), 0.03 / Math.sqrt(0.5)]] }))
    near(m.pm, 70, 1)
    near(m.sm, 0.27, 0.005)
  })
  it('counts the poles on the right, with and without delay', () => {
    const l = (k: number) => build({ k, int: 1, lags: [1, 1] })
    expect(unstable(l(1.9))).toBe(0)
    expect(unstable(l(2.1))).toBe(2)
    const pendulum = (k: number) => series(build({ k: 2 * k, leads: [0.5] }), build({ lags: [1], falls: [1] }))
    expect(unstable(pendulum(0.4))).toBe(1)
    expect(unstable(pendulum(0.6))).toBe(0)
    const sleepy = (k: number) => build({ k, int: 1, delay: 1 })
    expect(unstable(sleepy(1.5))).toBe(0)
    expect(unstable(sleepy(1.6))).toBe(2)
    expect(unstable(sleepy(8))).toBe(4)
    // Stable only below 1/12 and above 2/9: more gain can also save a loop.
    const odd = (k: number) => build({ k: 108 * k, int: 1, lags: [1, 1], leads: [1 / 6, 1 / 6] })
    expect([0.05, 0.15, 0.3].map((k) => unstable(odd(k)))).toEqual([0, 2, 0])
  })
  it('agrees with the roots wherever there is no delay', () => {
    for (let i = 0; i < 40; i++) {
      const r = (n: number) => { const s = Math.sin((i + 1) * 12.9898 * n) * 43758.5453; return s - Math.floor(s) }
      const l = build({ k: 0.2 + 12 * r(1), int: i % 3, lags: [0.1 + r(2), 0.1 + 2 * r(3)], leads: [r(4)], swings: [[0.5 + 3 * r(5), 0.05 + r(6)]] })
      expect(unstable(l), `loop ${i}`).toBe(roots(closing(l)).filter((z) => z[0] > 0).length)
    }
  })
})

describe('answers in time', () => {
  it('climbs like e says', () => {
    const line = answer(build({ k: 2, lags: [3] }), () => 1, 12)
    for (const [t, y] of line.filter((_, i) => i % 100 === 0)) near(y, 2 * (1 - Math.exp(-t / 3)), 1e-6)
  })
  it('waits for its delay', () => {
    const line = answer(build({ lags: [1], delay: 2 }), () => 1, 10, 1000)
    near(line.find((p) => p[0] >= 1.99)![1], 0, 1e-9)
    near(line[500][1], 1 - Math.exp(-3), 0.005)
  })
  it('overshoots as the damping ratio says', () => {
    // 1/(s(s+1)) in a loop: natural frequency 1, damping ratio 0.5.
    const s = shape(inLoop(build({ int: 1, lags: [1] }), build({ k: 1 }), 20))
    near(s.over, 100 * Math.exp((-Math.PI * 0.5) / Math.sqrt(0.75)), 0.3)
  })
  it('grows exactly when a pole lies on the right', () => {
    const P = build({ int: 1, lags: [1, 0.5] })
    const swing = (k: number) => { const l = inLoop(P, build({ k }), 80); const late = l.slice(-300).map((p) => Math.abs(p[1] - 1)); return Math.max(...late) }
    expect(swing(2.8)).toBeLessThan(0.7)
    expect(swing(3.2)).toBeGreaterThan(3)
    near(margins(series(P, build({ k: 1 }))).gm, 3, 1e-3)
  })
  it('pushes the error of a P controller where 1/(1+L) says', () => {
    const l = inLoop(build({ lags: [2] }), build({ k: 4 }), 20, -0.5)
    near(l[1150][1], 0.8, 1e-3)
    near(l[2400][1], 0.7, 1e-3)
  })
  it('reads the same numbers from curves and from time', () => {
    const read = numbers(build({ int: 1, lags: [1] }), build({ k: 1 }))
    near(read('pm'), 51.83, 0.02)
    near(read('Mt'), 1.1547, 1e-3)
    near(read('Ms') * read('sm'), 1, 1e-3)
    expect(read('right')).toBe(0)
  })
  it('moves the poles as the gain grows', () => {
    const p = (k: number) => polesAt({ plant: { int: 1, lags: [1] }, ctrl: { k: 'K' }, gain: { param: 'K', min: 0, max: 5, step: 0.1, value: 0 } }, k)
    near(p(0.25)[0][0], -0.5, 1e-5)
    near((p(1.25)[0] as C)[1], 1, 1e-9)
  })
  it('finds the steepest place of a push test', () => {
    const f = bumpFacts({ plant: { lags: [1, 1] }, push: 1, T: 12, line: [0, 1] })
    // 1 − (1+t)e^(−t) is steepest at t = 1, with slope 1/e.
    near(f.steep, Math.exp(-1), 1e-4)
    near(f.wait, 1 - (1 - 2 * Math.exp(-1)) * Math.E, 2e-3)
  })
})
