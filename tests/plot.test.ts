import { describe, expect, it } from 'vitest'
import { attenuation, loop, spread, ticks } from '../src/engine/plotModels'

const out = (p: Record<string, number>) => loop(p).out
const lowest = (p: Record<string, number>, after: number) => Math.min(...loop(p).line.filter(([t]) => t > after).map(([, y]) => y))

/** The lessons quote these numbers, so the drawings have to agree with them. */
describe('plots agree with the lessons', () => {
  it('proportional control stops short by r / (1 + L)', () => {
    expect(out({ kp: 4 }).settled).toBeCloseTo(0.8, 2)
    expect(out({ kp: 9, r: 2 }).error).toBeCloseTo(0.2, 2)
  })
  it('a headwind costs P more error and costs PI nothing', () => {
    const wind = { kp: 4, d: -0.5, td: 8 }
    expect(out(wind).error).toBeCloseTo(0.3, 2)
    expect(Math.abs(out({ ...wind, ki: 3 }).error)).toBeLessThan(0.01)
  })
  it('feedforward ends 20% slow on a boat that is 20% weaker than planned; feedback does not', () => {
    const run = { g: 0.8, d: -0.5, td: 10, T: 25 }
    expect(out({ ...run, kff: 1, seen: 1 }).settled).toBeCloseTo(0.8, 2)
    expect(out({ ...run, kp: 3, ki: 1.5 }).settled).toBeCloseTo(1, 2)
    expect(lowest({ ...run, kff: 1, seen: 1, kp: 3, ki: 1.5 }, 10)).toBeGreaterThan(0.99)
  })
  it('feedback dips before it recovers', () => {
    expect(lowest({ kp: 3, ki: 1.5, d: -0.5, td: 10, T: 25 }, 10)).toBeLessThan(0.92)
  })
  it('with 0.6 s of delay, gain 4 settles and gain 8 keeps swinging', () => {
    const late = { delay: 0.6, umax: 3, T: 15 }
    expect(out({ ...late, kp: 4 }).swing).toBeLessThan(0.02)
    expect(out({ ...late, kp: 8 }).swing).toBeGreaterThan(0.5)
    expect(out({ ...late, delay: 0, kp: 8 }).swing).toBeLessThan(0.01)
  })
  it('a wider on-off band swings further', () => {
    const on = { mode: 1, umax: 2, T: 15 }
    expect(out({ ...on, band: 0.3 }).swing).toBeGreaterThan(2 * out({ ...on, band: 0.1 }).swing)
  })
  it('beta changes the response to the target and not the response to the wind', () => {
    const pi = { kp: 1.8, ki: 2, d: -0.5, td: 12, T: 20 }
    const dip = (beta: number) => lowest({ ...pi, beta }, 12)
    expect(out({ ...pi, beta: 0 }).peak).toBeLessThan(out({ ...pi, beta: 1 }).peak - 0.03)
    expect(dip(0)).toBeCloseTo(dip(1), 2)
  })
  it('what is left of a disturbance and of a gain error', () => {
    expect(attenuation({ L: 19 }).out.left).toBeCloseTo(5)
    expect(spread({ L: 9, off: -50 }).out.change).toBeCloseTo(-9.09, 2)
    expect(spread({ L: 4, off: -10 }).out.change).toBeCloseTo(-2.17, 2)
  })
  it('axis ticks are round numbers inside the range', () => {
    for (const [a, b] of [[0, 1.2], [-50, 50], [0, 25]]) {
      const t = ticks(a, b)
      expect(t.length).toBeGreaterThanOrEqual(3)
      expect(Math.min(...t)).toBeGreaterThanOrEqual(a - 1e-9)
      expect(Math.max(...t)).toBeLessThanOrEqual(b + 1e-9)
    }
    expect(ticks(-0.15, 0.15, 6).map((v) => String(v))).toEqual(['-0.15', '-0.1', '-0.05', '0', '0.05', '0.1', '0.15'])
  })
})
