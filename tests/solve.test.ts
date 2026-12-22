import { describe, expect, it } from 'vitest'
import { condition, determinant, doMove, finished, fourSolved, fraction, networkGoal, networkState, pivotColumns, playOut, rank, reduced, solve, specialSolutions, stretches, swapNeeded, systemGoal, systemKind, tapped, verdict, type EliminateSetup } from '../src/engine/solve'
import { mul } from '../src/engine/matrix'

describe('elimination, tap by tap', () => {
  const p: EliminateSetup = { a: [[2, 4, -2, 2], [4, 9, -3, 8], [-2, -3, 7, 10]], width: 3 }
  it('clears below the pivot and keeps the order of the columns', () => {
    expect(tapped(p, p.a, 1, 0)).toEqual({ kind: 'subtract', row: 1, from: 0, times: 2 })
    expect(tapped(p, p.a, 2, 1)).toMatch(/Column 1 comes first/)
    expect(tapped(p, p.a, 0, 0)).toMatch(/pivot/)
    expect(tapped(p, p.a, 1, 3)).toMatch(/bar/)
    const end = playOut(p)!
    expect(end.moves).toHaveLength(3)
    expect(end.m).toEqual([[2, 4, -2, 2], [0, 1, 1, 4], [0, 0, 4, 8]])
    expect(finished(p, p.a)).toBe(false)
    expect(solve(p.a.map((r) => r.slice(0, 3)), [2, 8, 10])).toEqual([-1, 2, 2])
  })
  it('asks for a swap when a zero stands where a pivot should', () => {
    const q: EliminateSetup = { a: [[0, 2, 4], [3, -2, 5]], width: 2 }
    const s = swapNeeded(q, q.a)!
    expect(s).toMatchObject({ kind: 'swap', row: 0, from: 1 })
    expect(finished(q, doMove(q.a, s))).toBe(true)
    // Not needed while the rows above still have to be cleared.
    expect(swapNeeded(p, p.a)).toBeNull()
  })
  it('tells one answer, none and endlessly many', () => {
    const end = (a: number[][]) => verdict(playOut({ a, width: 2 })!.m, 2)
    expect([end([[1, -2, 1], [3, 2, 11]]), end([[1, -2, 1], [3, -6, 11]]), end([[1, -2, 1], [3, -6, 3]])]).toEqual(['one', 'none', 'many'])
  })
  it('goes on to the reduced form, the rank and the special solutions', () => {
    const a = [[1, 1, 2, 3], [2, 2, 8, 10], [3, 3, 10, 13]]
    expect(reduced(a)).toEqual([[1, 1, 0, 1], [0, 0, 1, 1], [0, 0, 0, 0]])
    expect([rank(a), pivotColumns(a)]).toEqual([2, [0, 2]])
    const s = specialSolutions(a)
    expect(s).toEqual([[-1, 1, 0, 0], [-1, 0, -1, 1]])
    for (const v of s) expect(mul(a, v.map((x) => [x])).flat()).toEqual([0, 0, 0])
  })
  it('finds an inverse beside the identity', () => {
    const end = playOut({ a: [[2, 1, 1, 0], [5, 3, 0, 1]], width: 2, to: 'reduced' })!
    expect(end.m.map((r) => r.slice(2))).toEqual([[3, -1], [-5, 2]])
  })
  it('writes simple fractions', () => {
    expect([fraction(1.5), fraction(-1 / 3), fraction(4), fraction(0), fraction(Math.PI)]).toEqual(['3/2', '−1/3', '4', '0', '3.14'])
  })
})

describe('stretching and trust', () => {
  it('knows the determinant and the condition number', () => {
    expect(determinant([[2, 0, 1], [1, 3, 2], [1, 1, 4]])).toBe(18)
    expect(stretches([[6, 0], [0, 2]])).toEqual([6, 2])
    expect(condition([[6, 0], [0, 2]])).toBeCloseTo(3)
    expect(condition([[1, 2], [2, 4]])).toBe(Infinity)
    // Turning changes no lengths.
    expect(condition([[0.6, -0.8], [0.8, 0.6]])).toBeCloseTo(1)
  })
  it('reads two equations', () => {
    expect(systemKind([[1, 2], [2, 4]], [3, 6])).toBe('many')
    expect(systemKind([[1, 2], [2, 4]], [3, 5])).toBe('none')
    expect(systemGoal({ a: [[1, 2], [3, 1]], b: [3, 5], sliders: [{ param: 'a22', min: 0, max: 8, step: 1, value: 1 }], goal: { kind: 'none' } })).toBe('open')
  })
  it('knows what the sizes of the four spaces say', () => {
    expect(fourSolved({ every: true, only: false }, 2, 4, 2)).toBe(true)
    expect(fourSolved({ every: true, only: false }, 3, 3, 3)).toBe(false)
  })
})

describe('pipes that balance', () => {
  const p = {
    mode: 'pressure' as const,
    nodes: [{ name: 'A', x: 10, y: 50, value: 4, fixed: true }, { name: 'B', x: 50, y: 20 }, { name: 'C', x: 90, y: 50, value: 0, fixed: true }],
    edges: [{ from: 0, to: 1 }, { from: 1, to: 2 }],
    sliders: [{ param: 'n1', min: 0, max: 4, step: 0.5, value: 0 }],
  }
  it('balances half-way between equal pipes', () => {
    expect(networkGoal(p)).toBe('open')
    const s = networkState(p, { n1: 2 })
    expect([s.flow, s.left[1], s.solved]).toEqual([[2, 2], 0, true])
    expect(networkState(p, { n1: 1 }).left[1]).toBe(2)
  })
})
