import { describe, expect, it } from 'vitest'
import {
  areaGoal, caught, CURVES, downhill, exact, fewestTerms, gradient, growing, hillGoal, hillSolved, LANDS, nearGoal, patchGoal, pieces, REGIONS, ringPiece, ruleGoal, simpson, slicesGoal, slopeAt, slopeGoal, strips, swept, taylor, term, total, vennGoal, vennSolved,
  type CurveName, type LandName, type RegionName,
} from '../src/engine/calc'
import { CALC_MODELS } from '../src/engine/calcPlots'

const names = Object.keys(CURVES) as CurveName[]
/** Places where every curve is defined. */
const places: Record<string, number[]> = { ln: [0.5, 1, 3], recip: [0.5, 2, 4], cost: [0.7, 1.5, 3], ln1: [-0.5, 0.4, 2], root: [-0.4, 0.5, 3], geo: [-2, 0.3, 0.6] }

describe('curves', () => {
  it('have the slopes and areas they claim', () => {
    for (const n of names)
      for (const x of places[n] ?? [-1.3, 0.6, 2.1]) {
        const { f, d, whole } = CURVES[n]
        expect((f(x + 1e-5) - f(x - 1e-5)) / 2e-5, `${n} at ${x}`).toBeCloseTo(d(x), 5)
        expect((whole(x + 1e-4) - whole(x - 1e-4)) / 2e-4, `${n} area at ${x}`).toBeCloseTo(f(x), 4)
      }
  })
  it('knows the slope between two points, and finds what a lesson asks for', () => {
    expect(slopeAt('square', 1, 0.5)).toBeCloseTo(2.5)
    expect(slopeAt('trip', 3)).toBeCloseTo(3)
    expect(CURVES.cost.d(1.5)).toBeCloseTo(0)
    expect(slopeGoal({ f: 'square', x: [-3, 3], y: [0, 9], at: 1, goal: { text: '', slope: -4 } })).toBe('open')
    expect(slopeGoal({ f: 'square', x: [-3, 3], y: [0, 9], at: -2, goal: { text: '', slope: -4 } })).toBe('solved at the start')
    expect(slopeGoal({ f: 'exp', x: [-2, 2], y: [0, 8], at: 1, goal: { text: '', slope: -1 } })).toBe('impossible')
    expect(slopeGoal({ f: 'square', x: [0, 3], y: [0, 9], at: 1, h: 1.5, goal: { text: '', close: 0.05 } })).toBe('open')
  })
  it('cuts areas into strips that close in on the truth', () => {
    expect(total(strips('square', 0, 2, 2))).toBeCloseTo(1)
    expect(total(strips('square', 0, 2, 2, 'right'))).toBeCloseTo(5)
    expect(total(strips('square', 0, 2, 2, 'trapezium'))).toBeCloseTo(3)
    expect(total(strips('square', 0, 2, 400, 'middle'))).toBeCloseTo(8 / 3, 4)
    expect(exact('speed', 0, 6)).toBeCloseTo(12)
    expect(exact('brake', 0, 6)).toBeCloseTo(0)
    expect(exact('bell', -8, 8)).toBeCloseTo(Math.sqrt(2 * Math.PI), 5)
    expect(simpson((x) => x ** 3, 0, 2)).toBeCloseTo(4)
    expect(areaGoal({ f: 'speed', x: [0, 6], y: [0, 4], a: 0, b: 1, move: true, goal: { text: '', value: 6 } })).toBe('open')
    expect(areaGoal({ f: 'speed', x: [0, 6], y: [0, 4], a: 0, b: 1, move: true, goal: { text: '', value: 20 } })).toBe('impossible')
    expect(areaGoal({ f: 'square', x: [0, 2], y: [0, 4], a: 0, b: 2, n: 3, goal: { text: '', off: 0.2 } })).toBe('open')
  })
})

describe('series', () => {
  it('match the curve and its slopes at 0', () => {
    for (const n of ['exp', 'sin', 'cos', 'geo', 'ln1', 'bell', 'root'] as CurveName[]) {
      expect(taylor(n, 12, 0.3), n).toBeCloseTo(CURVES[n].f(0.3), 5)
      expect(term(n, 1), n).toBeCloseTo(CURVES[n].d(0))
    }
    expect(term('root', 2)).toBeCloseTo(-1 / 8)
    expect(() => term('ln', 1)).toThrow()
  })
  it('counts the terms it takes', () => {
    expect(fewestTerms('exp', 1, 0.01)).toBe(4)
    expect(fewestTerms('ln1', 2, 0.01)).toBe(-1)
    const p = { f: 'sin' as const, x: [-4, 4] as [number, number], y: [-2, 2] as [number, number], probe: 2, goal: { text: '', off: 0.05 } }
    expect(nearGoal({ ...p, n: 1 })).toBe('open')
    expect(nearGoal({ ...p, n: fewestTerms('sin', 2, 0.05) })).toBe('solved at the start')
  })
})

describe('landscapes', () => {
  it('have the slopes they claim', () => {
    for (const n of Object.keys(LANDS) as LandName[]) {
      const { f } = LANDS[n]
      const [gx, gy] = gradient(n, [0.7, -1.2])
      expect((f(0.7001, -1.2) - f(0.6999, -1.2)) / 2e-4, n).toBeCloseTo(gx, 4)
      expect((f(0.7, -1.1999) - f(0.7, -1.2001)) / 2e-4, n).toBeCloseTo(gy, 4)
    }
  })
  it('rolls down in steps, unless the steps are too long', () => {
    const walk = { rate: 0.05, min: 0.02, max: 0.3, step: 0.01, n: 20 }
    const p = { f: 'trough' as const, start: [3, 2] as [number, number], walk, goal: { text: '', reach: true } }
    expect(hillGoal(p)).toBe('open')
    expect(hillSolved(p, p.start, 0.2)).toBe(true)
    expect(hillSolved(p, p.start, 0.26)).toBe(false)
    expect(Math.abs(downhill('trough', [3, 2], 0.26, 20).at(-1)![1])).toBeGreaterThan(2)
    expect(hillGoal({ f: 'mound', start: [-2, -1], goal: { text: '', flat: true } })).toBe('open')
    expect(hillGoal({ f: 'slant', start: [-2, -1], goal: { text: '', flat: true } })).toBe('impossible')
    expect(hillGoal({ f: 'mound', start: [-1, 1], goal: { text: '', level: true } })).toBe('open')
  })
})

describe('regions and patches', () => {
  it('cover the same area upright and across', () => {
    for (const n of Object.keys(REGIONS) as RegionName[]) expect(swept(n, 'upright', 2), n).toBeCloseTo(swept(n, 'across', 2), 2)
    expect(swept('quarter', 'upright', 2)).toBeCloseTo(Math.PI, 2)
    expect(swept('triangle', 'upright', 1)).toBeCloseTo(0.5)
    expect(slicesGoal({ shape: 'triangle', goal: { text: '', share: 0.5 } })).toBe('open')
    expect(slicesGoal({ shape: 'triangle', goal: { text: '', share: 1.5 } })).toBe('impossible')
  })
  it('knows how a patch grows', () => {
    expect(growing(3, 2, 0.1)).toEqual({ right: expect.closeTo(0.6), top: expect.closeTo(0.6), corner: expect.closeTo(0.06) })
    expect(ringPiece(0, 2, 360)).toBeCloseTo(4 * Math.PI)
    expect(ringPiece(3, 0.01, 90) / 0.01).toBeCloseTo(3 * (Math.PI / 2), 1)
    expect(patchGoal({ kind: 'product', u: 3, v: 2, grow: 40, goal: { text: '', corner: 0.02 } })).toBe('open')
    expect(patchGoal({ kind: 'polar', r: 1, dr: 0.5, angle: 24, goal: { text: '', area: 2 * ringPiece(1, 0.5, 24) } })).toBe('open')
  })
})

describe('sets and the slide rule', () => {
  it('names every piece once', () => {
    expect(pieces(['A', 'B']).sort()).toEqual(['A', 'AB', 'B', 'out'])
    expect(pieces(['A', 'B', 'C'])).toHaveLength(8)
    const p = { names: ['A', 'B'], goal: { text: '', shade: ['A', 'AB'] } }
    expect(vennGoal(p)).toBe('open')
    expect(vennSolved(p, ['AB', 'A'])).toBe(true)
    expect(vennSolved(p, ['AB', 'A', 'B'])).toBe(false)
    expect(vennGoal({ names: ['A', 'B'], goal: { text: '', shade: ['C'] } })).toBe('impossible')
  })
  it('multiplies by adding lengths', () => {
    expect(10 ** caught(0.475)).toBeCloseTo(3)
    expect(caught(0.45)).toBe(0.45)
    expect(slopeAt('corner', 0)).toBeNaN()
    expect(ruleGoal({ look: 4, goal: { text: '', times: 2.5 } })).toBe('open')
    expect(ruleGoal({ look: 4, goal: { text: '', times: 1 } })).toBe('solved at the start')
    expect(ruleGoal({ look: 4, goal: { text: '', times: 20 } })).toBe('impossible')
  })
})

describe('plots', () => {
  const out = (m: keyof typeof CALC_MODELS, p: Record<string, number>) => CALC_MODELS[m](p).out
  it('agree with what the formulas say', () => {
    expect(out('compound', { n: 1 }).end).toBe(2)
    expect(out('compound', { n: 12 }).end).toBeCloseTo(2.613, 3)
    expect(out('geometric', { r: 0.5, n: 3 })).toMatchObject({ sum: 1.875, limit: 2, last: 0.125 })
    expect(out('geometric', { r: 1.1, n: 3 }).limit).toBeNaN()
    expect(out('harmonic', { c: 1, n: 1000 }).sum).toBeCloseTo(7.485, 3)
    expect(out('mirror', { kind: 1, x: 0 }).y).toBe(1)
    expect(out('strides', { rate: -1, h: 0.5, to: 1 }).end).toBeCloseTo(0.25)
    expect(out('strides', { rate: -1, h: 2.5, to: 5 }).end).toBeCloseTo(2.25)
    expect(out('logistic', { r: 0.5, top: 100, start: 5 }).half).toBeCloseTo(5.889, 3)
  })
  it('walks: the chance solves its own equation', () => {
    for (const p of [0.3, 0.5, 0.6]) {
      const at = CALC_MODELS.walk({ p, n: 8 }).line.map((q) => q[1])
      expect(at[0]).toBeCloseTo(0)
      expect(at[8]).toBeCloseTo(1)
      for (let i = 1; i < 8; i++) expect(at[i]).toBeCloseTo(p * at[i + 1] + (1 - p) * at[i - 1])
    }
  })
})
