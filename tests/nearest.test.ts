import { describe, expect, it } from 'vitest'
import { spaceGoal, spaceSolved } from '../src/engine/matrix'
import { allowed, amount, axesGoal, coordinates, corners, cornersGoal, fitAt, fitGoal, fuse, gram, leastSquares, median, shadowAt, shadowGoal, topWorth, turned, type CornersSetup } from '../src/engine/nearest'
import { dot, size, type Vec } from '../src/engine/plane'

const close = (a: number[] | null, b: number[]) => b.forEach((x, i) => expect(a![i]).toBeCloseTo(x, 6))

describe('the nearest answer', () => {
  it('fits Strang’s line through (0, 6), (1, 0), (2, 0)', () => {
    close(leastSquares([[1, 0], [1, 1], [1, 2]], [6, 0, 0]), [5, -3])
    const f = fitAt({ points: [[0, 6], [1, 0], [2, 0]], shapes: ['one', 't'] }, {})
    close(f.errors, [1, -2, 1])
    expect(f.least).toBeCloseTo(6)
    close(f.along, [0, 0])
  })
  it('counts a trusted row more', () => {
    close(leastSquares([[1], [1]], [10, 16], [1, 0.5]), [12])
    const f = fuse([10, 16], [1, Math.SQRT2])
    expect(f.x).toBeCloseTo(12)
    expect(f.share[0]).toBeCloseTo(2 / 3)
    expect(fuse([1, 2, 3, 4], [2, 2, 2, 2]).spread).toBeCloseTo(1)
  })
  it('gives the same answer one measurement at a time as all at once', () => {
    let now = { x: 9, s: 2 }
    for (const [b, s] of [[12, 1], [10, 3], [11, 2]]) {
      const next = fuse([now.x, b], [now.s, s])
      now = { x: next.x, s: next.spread }
    }
    const all = fuse([9, 12, 10, 11], [2, 1, 3, 2])
    expect(now.x).toBeCloseTo(all.x)
    expect(now.s).toBeCloseTo(all.spread)
  })
  it('knows a best line from a poor one, and whether sliders can find it', () => {
    const dial = (param: string, min: number, max: number, step: number, value: number) => ({ param, label: '', min, max, step, value })
    const p = { points: [[0, 6], [1, 0], [2, 0]] as Vec[], shapes: ['one', 't'] as ('one' | 't')[], goal: { text: '' } }
    expect(fitGoal({ ...p, sliders: [dial('c0', 0, 6, 0.5, 2), dial('c1', -4, 1, 0.5, 0)] })).toBe('open')
    expect(fitGoal({ ...p, sliders: [dial('c0', 0, 6, 0.5, 5), dial('c1', -4, 1, 0.5, -3)] })).toBe('solved at the start')
    expect(fitGoal({ ...p, sliders: [dial('c0', 0, 4, 0.5, 2), dial('c1', -4, 1, 0.5, 0)] })).toBe('impossible')
    expect(median([0, 0, 0, 0, 40])).toBe(0)
  })
  it('casts shadows and mirror images', () => {
    const s = shadowAt([2, 1], [1, 3])
    close(s.p, [2, 1])
    expect(dot(s.e, [2, 1])).toBeCloseTo(0)
    close(s.mirror, [3, -1])
    expect(shadowGoal({ a: [2, 1], b: [1, 3], slider: { param: 'x', label: '', min: -1, max: 2, step: 0.1, value: 0 }, goal: { text: '', near: true } })).toBe('open')
    expect(shadowGoal({ a: [2, 1], b: [1, 3], drag: ['b'], goal: { text: '', square: true } })).toBe('open')
  })
  it('makes two arrows square', () => {
    const g = gram([3, 4], [1, 7])
    expect(g.r11).toBe(5)
    expect(g.r12).toBeCloseTo(6.2)
    expect(size(g.q2)).toBeCloseTo(1)
    expect(dot(g.q1, g.q2)).toBeCloseTo(0)
  })
  it('reads a point in other axes', () => {
    close(coordinates([2, 1], [-1, 1], [1, 5]), [2, 3])
    close(turned([1, 0], 90), [0, 1])
    expect(coordinates([1, 2], [2, 4], [1, 1])).toBeNull()
    expect(axesGoal({ b1: [2, 1], b2: [-1, 1], p: [2, 1], goal: { text: '', at: [2, 1] } })).toBe('open')
  })
  it('finds the waves inside a wave', () => {
    const f = [{ k: 1, a: 1 }, { k: 3, a: -0.5 }, { k: 2, a: 0.7, cos: true }]
    expect(amount(f, 1)).toBeCloseTo(1)
    expect(amount(f, 3)).toBeCloseTo(-0.5)
    expect(amount(f, 2)).toBeCloseTo(0)
    expect(amount(f, 2, true)).toBeCloseTo(0.7)
  })
  it('walks round the allowed corners', () => {
    const p: CornersSetup = { limits: [[-1, 0, 0], [0, -1, 0], [1, 0, 4], [0, 1, 3], [1, 1, 5]], worth: [2, 1], start: [0, 0], goal: { text: '' } }
    expect(corners(p)).toHaveLength(5)
    expect(topWorth(p)).toBe(9)
    expect(allowed(p, [4, 2])).toBe(false)
    expect(cornersGoal(p)).toBe('open')
  })
  it('checks right angles and nearest points in space', () => {
    const dial = (param: string, value: number, min = -3, max = 3, step = 1) => ({ param, label: '', min, max, step, value })
    const square = { arrows: [{ to: [1, 0, 1] as [number, number, number] }, { to: [0, 1, 1] as [number, number, number] }, { to: [1, 1, 1] as [number, number, number] }], sliders: [dial('2x', 1), dial('2y', 1), dial('2z', 1)], goal: { square: true } }
    expect(spaceGoal(square)).toBe('open')
    expect(spaceSolved(square, { '2x': 1, '2y': 1, '2z': -1 })).toBe(true)
    expect(spaceSolved(square, { '2x': 0, '2y': 0, '2z': 0 })).toBe(false)
    const mix = { ...square, arrows: [square.arrows[0], square.arrows[1], { to: [0, 0, 3] as [number, number, number] }], sliders: [dial('c', 0), dial('d', 0)], goal: { near: true } }
    expect(spaceGoal(mix)).toBe('open')
    expect(spaceSolved(mix, { c: 1, d: 1 })).toBe(true)
  })
})
