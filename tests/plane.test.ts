import { describe, expect, it } from 'vitest'
import { angleBetween, apply, area, arrowGoal, blend, build, columns, det, dot, gridGoal, I2, keeps, shadow, size, times, turn, type Mat } from '../src/engine/plane'

const round = (m: Mat) => m.map((r) => r.map((x) => Math.round(x * 1000) / 1000 + 0))

describe('arrows', () => {
  it('measures lengths, angles and shadows', () => {
    expect(size([3, 4])).toBe(5)
    expect(angleBetween([1, 0], [0, 2])).toBeCloseTo(90)
    expect(angleBetween([3, 4], [4, 3])).toBeCloseTo(16.26, 2)
    expect(angleBetween([0, 0], [1, 1])).toBeNaN()
    expect(shadow([2, 3], [4, 0])).toEqual([2, 0])
    // What is left after taking the shadow away stands at a right angle.
    const s = shadow([2, 3], [4, 1])
    expect(dot([2 - s[0], 3 - s[1]], [4, 1])).toBeCloseTo(0)
  })
  it('gives area a sign that says which way round', () => {
    expect(area([3, 1], [1, 2])).toBe(5)
    expect(area([1, 2], [3, 1])).toBe(-5)
  })
})

describe('matrices', () => {
  it('puts the unit arrows on its columns', () => {
    const m = columns([1, -2], [3, 0])
    expect(apply(m, [1, 0])).toEqual([1, -2])
    expect(apply(m, [-1, 2])).toEqual([5, 2])
  })
  it('multiplies in the right order: the second machine stands on the left', () => {
    const shear: Mat = [[1, 1], [0, 1]]
    expect(round(times(shear, turn(90)))).toEqual([[1, -1], [1, 0]])
    expect(round(times(turn(90), shear))).toEqual([[0, -1], [1, 1]])
    expect(det(times(shear, build({ angle: 20, sx: 2, sy: 3 })))).toBeCloseTo(6)
  })
  it('blends from rest to the full move', () => {
    const m: Mat = [[3, 1], [0, 2]]
    expect(blend(I2, m, 0)).toEqual(I2)
    expect(blend(I2, m, 1)).toEqual(m)
  })
  it('finds the lines a matrix keeps', () => {
    const k = keeps([[3, 1], [0, 2]])
    expect(k.map((x) => x.value)).toEqual([3, 2])
    for (const { value, dir } of k) {
      const out = apply([[3, 1], [0, 2]], dir)
      expect(out[0]).toBeCloseTo(value * dir[0])
      expect(out[1]).toBeCloseTo(value * dir[1])
    }
    expect(keeps(turn(90))).toEqual([])
    expect(keeps([[1, 1], [0, 1]])).toHaveLength(1)
    expect(keeps([[2, 0], [0, 2]])).toHaveLength(2)
  })
})

describe('puzzles', () => {
  it('knows an open puzzle from a solved or an impossible one', () => {
    expect(arrowGoal({ mode: 'combine', v: [2, 1], w: [-1, 1], goal: { text: '', at: [4, 5] } })).toBe('open')
    expect(arrowGoal({ mode: 'combine', v: [2, 1], w: [-1, 1], goal: { text: '', at: [2, 1] } })).toBe('solved at the start')
    expect(arrowGoal({ mode: 'combine', v: [2, 1], w: [4, 2], goal: { text: '', at: [1, 1] } })).toBe('impossible')
    expect(gridGoal({ drag: true, goal: { m: [[0, -1], [1, 0]] } })).toBe('open')
    expect(gridGoal({ drag: true, goal: { m: [[0.3, -1], [1, 0]] } })).toBe('impossible')
    expect(gridGoal({ m: [[3, 1], [0, 2]], follow: true, v: [1, 1], goal: { keep: true } })).toBe('open')
  })
})
