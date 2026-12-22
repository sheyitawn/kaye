import { describe, expect, it } from 'vitest'
import { flip, mul } from '../src/engine/matrix'
import { apply, dot, size, type Mat, type Vec } from '../src/engine/plane'
import {
  angleOf, best, chainGoal, chainMat, chainStart, cloudAt, complexGoal, crowd, eigenAt, eigenGoal, energyAt, energyGoal, fewest, flowMat, growth, height, held, landscape, lines, onTheWay, orbit, orbitGoal,
  pairAt, pixelsGoal, powers, product, rebuild, rest, spokes, svd, svdGoal, symmetricEigen, values,
} from '../src/engine/stay'
import { STAY_MODELS } from '../src/engine/stayPlots'
import { rings } from '../src/widgets/Portrait'

const dial = (param: string, min: number, max: number, step: number, value: number) => ({ param, label: '', min, max, step, value })
const close = (a: number[], b: number[], digits = 6) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i], digits))

describe('lines that stay', () => {
  it('finds eigenvalues and their lines', () => {
    expect(values([[3, 1], [2, 2]]).map((v) => v.re)).toEqual([4, 1])
    const l = lines([[3, 1], [2, 2]]) as { angle: number; value: number }[]
    expect(l[0].angle).toBeCloseTo(45)
    expect(Math.tan((l[1].angle * Math.PI) / 180)).toBeCloseTo(-2)
    expect(lines([[0, -1], [1, 0]])).toEqual([])
    expect(lines([[1, 1], [0, 1]])).toHaveLength(1)
    expect(lines([[2, 0], [0, 2]])).toBe('all')
    expect(values([[1, -2], [2, 1]])[0]).toEqual({ re: 1, im: 2 })
    expect(growth({ re: 3, im: 4 })).toBe(5)
  })
  it('clicks onto a line when it is within a degree', () => {
    const m: Mat = [[3, 1], [2, 2]]
    const on = eigenAt(m, 116)
    expect(on.hit).toBe(1)
    close(on.ax, on.x)
    expect(eigenAt(m, 224).hit).toBe(0)
    close(eigenAt(m, 224).ax, eigenAt(m, 224).x.map((x) => 4 * x))
    expect(eigenAt(m, 100).hit).toBe(-1)
    close(eigenAt(m, 100).x, [Math.cos((100 * Math.PI) / 180), Math.sin((100 * Math.PI) / 180)])
    expect(eigenGoal({ m, start: 10, goal: { text: '', find: 2 } })).toBe('open')
    expect(eigenGoal({ m, start: 45, goal: { text: '', find: 2 } })).toBe('solved at the start')
    expect(eigenGoal({ m: [[0, -1], [1, 0]], goal: { text: '', find: 2 } })).toBe('impossible')
  })
})

describe('orbits', () => {
  it('repeats a move, and flows', () => {
    close(orbit([[1, 1], [1, 0]], [1, 0], 9).at(-1)!, [55, 34])
    close(flowMat([[0, -1], [1, 0]], Math.PI / 2).flat(), [0, -1, 1, 0])
    close(flowMat([[-1, 0], [0, 2]], 1).flat(), [Math.exp(-1), 0, 0, Math.exp(2)])
    close(flowMat([[1, 1], [0, 1]], 2).flat(), [Math.exp(2), 2 * Math.exp(2), 0, Math.exp(2)])
    close(orbit([[-0.5, 0], [0, -0.5]], [2, 0], 4, true).at(-1)!, [2 * Math.exp(-2), 0])
  })
  it('knows which starts die out and which turns come home', () => {
    const m: Mat = [[1, 0.5], [0.5, 1]]
    expect(orbitGoal({ m, start: [2, 1], n: 8, drag: true, goal: { text: '', dies: true } })).toBe('open')
    expect(orbitGoal({ m, start: [2, -2], n: 8, drag: true, goal: { text: '', dies: true } })).toBe('solved at the start')
    expect(orbitGoal({ m, start: [2, 1], n: 8, drag: true, goal: { text: '', line: 1.5 } })).toBe('open')
    expect(orbitGoal({ m, start: [3, 0], n: 6, sliders: [dial('angle', 0, 180, 5, 20)], goal: { text: '', home: true } })).toBe('open')
    expect(orbitGoal({ m, start: [3, 0], n: 7, sliders: [dial('angle', 0, 180, 5, 20)], goal: { text: '', home: true } })).toBe('impossible')
  })
})

describe('complex numbers', () => {
  it('multiplies lengths and adds angles', () => {
    const [z, w]: Vec[] = [[1, 2], [3, -1]]
    close(product(z, w), [5, 5])
    expect(size(product(z, w))).toBeCloseTo(size(z) * size(w))
    expect(angleOf(product(z, w))).toBeCloseTo((angleOf(z) + angleOf(w)) % 360)
    close(powers([1, 1], 8).at(-1)!, [16, 0])
    expect(size(spokes(8, 0).sum)).toBe(8)
    for (const k of [1, 2, 3, 4, 7]) expect(size(spokes(8, k).sum)).toBeLessThan(1e-9)
    expect(complexGoal({ mode: 'times', z: [2, 0], w: [1, 1], goal: { text: '', at: [0, 4] } })).toBe('open')
    expect(complexGoal({ mode: 'power', n: 6, sliders: [dial('len', 0.5, 1.5, 0.1, 1.2), dial('angle', 0, 180, 5, 20)], goal: { text: '', at: [1, 0] } })).toBe('open')
  })
})

describe('crowds', () => {
  it('ends where the first eigenvector says', () => {
    const p = [[0.8, 0.3], [0.2, 0.7]]
    close(crowd(p, [100, 0], 1), [80, 20])
    close(rest(p, [100, 0])!, [60, 40], 3)
    expect(rest([[0, 1], [1, 0]], [70, 30])).toBeNull()
    const c = { p, start: [100, 0], sliders: [dial('leave0', 0, 50, 5, 20), dial('leave1', 0, 50, 5, 30)], goal: { text: '', ends: [25, 75] } }
    expect(chainGoal(c)).toBe('open')
    close(chainMat(c, { leave0: 30, leave1: 10 }).flat(), [0.7, 0.1, 0.3, 0.9])
  })
})

describe('energy', () => {
  it('tells bowls from saddles', () => {
    expect(landscape({ a: 2, b: 1, c: 2 })).toBe('bowl')
    expect(landscape({ a: 1, b: 2, c: 1 })).toBe('saddle')
    expect(landscape({ a: 1, b: 2, c: 4 })).toBe('valley')
    expect(landscape({ a: -2, b: 0, c: -1 })).toBe('dome')
    const q = energyAt({ a: 0, b: 0, c: 0 }, { l1: 9, l2: 1, angle: 45 })
    close([q.a, q.b, q.c], [5, 4, 5])
    expect(energyGoal({ a: 1, b: 2, c: 1, sliders: [dial('c', 0, 6, 0.5, 1)], goal: { text: '', kind: 'bowl' } })).toBe('open')
    expect(energyGoal({ a: 1, b: 0, c: 1, sliders: [dial('l1', 1, 9, 1, 2), dial('l2', 1, 9, 1, 2), dial('angle', 0, 90, 15, 0)], goal: { text: '', ring: { a: 5, b: 4, c: 5 } } })).toBe('open')
  })
})

describe('singular values', () => {
  it('takes a symmetric matrix apart', () => {
    const s = [[4, 1, 0], [1, 3, 1], [0, 1, 2]]
    const { values: l, vectors: q } = symmetricEigen(s)
    close(mul(flip(q), q).flat(), [1, 0, 0, 0, 1, 0, 0, 0, 1])
    close(mul(mul(q, [[l[0], 0, 0], [0, l[1], 0], [0, 0, l[2]]]), flip(q)).flat(), s.flat())
    expect(l[0]).toBeGreaterThan(l[1])
  })
  it('builds a matrix again from its pieces', () => {
    const a = [[3, 0, 1, 2], [1, 2, 0, 5], [4, 1, 1, 0]]
    const d = svd(a)
    expect(d.s).toHaveLength(3)
    close(rebuild(d, 3).flat(), a.flat())
    expect(held(d.s, 3)).toBeCloseTo(1)
    // What is left out has exactly the size of the pieces that were dropped.
    const left = rebuild(d, 1).flat().reduce((t, x, i) => t + (x - a.flat()[i]) ** 2, 0)
    expect(left).toBeCloseTo(d.s[1] ** 2 + d.s[2] ** 2)
    expect(fewest([3, 2, 1], 0.9)).toBe(2)
    expect(svd([[1, 1], [2, 2]]).s).toHaveLength(1)
  })
  it('finds the pair that stays square, and gets there by turn, stretch, turn', () => {
    for (const m of [[[3, 0], [4, 5]], [[1, 2], [3, -1]], [[2, 1], [1, 2]]] as Mat[]) {
      const b = best(m)
      expect(b.s[0]).toBeGreaterThanOrEqual(b.s[1])
      close([...b.s], svd(m).s)
      const p = pairAt(m, Math.round(b.angle))
      expect(p.square).toBe(true)
      expect(dot(p.ax, p.ay)).toBeCloseTo(0)
      expect(pairAt(m, Math.round(b.angle) + 20).square).toBe(false)
      close(onTheWay(m, 3).flat(), m.flat())
      close(onTheWay(m, 0).flat(), [1, 0, 0, 1])
      expect(size(apply(onTheWay(m, 1), [3, 4]))).toBeCloseTo(5)
    }
    expect(svdGoal({ m: [[3, 0], [4, 5]], mode: 'pair', start: 0 })).toBe('open')
    expect(pixelsGoal({ picture: ['0990', '0990', '9009', '9009'], goal: { text: '', hold: 0.95 } })).toBe('open')
    expect(pixelsGoal({ picture: ['0990', '099'], goal: { text: '', hold: 0.95 } })).toBe('impossible')
  })
})

describe('the smaller parts', () => {
  it('finds the main axis of a cloud', () => {
    const cloud: Vec[] = [[2, 2], [-2, -2], [0.5, -0.5], [-0.5, 0.5]]
    expect(cloudAt(cloud, 45)).toMatchObject({ hit: true })
    expect(cloudAt(cloud, 45).angle).toBeCloseTo(45)
    expect(cloudAt(cloud, 45).along).toBeCloseTo(16)
    expect(cloudAt(cloud, 45).across).toBeCloseTo(1)
    expect(cloudAt(cloud, 225).hit).toBe(true)
    expect(cloudAt(cloud, 50).hit).toBe(false)
    expect(svdGoal({ m: [[1, 0], [0, 1]], mode: 'cloud', points: cloud, start: 45 })).toBe('solved at the start')
  })
  it('knows where the energy is below zero', () => {
    expect(height({ a: 1, b: 2, c: 1 }, [1, -1])).toBe(-2)
    expect(energyGoal({ a: 1, b: 2, c: 1, p: [1, 1], goal: { text: '', below: true } })).toBe('open')
    expect(energyGoal({ a: 1, b: 2, c: 1, p: [1, -1], goal: { text: '', below: true } })).toBe('solved at the start')
    expect(energyGoal({ a: 2, b: 1, c: 2, p: [1, 1], goal: { text: '', below: true } })).toBe('impossible')
  })
  it('keeps the total when the first place gets another start', () => {
    const c = { p: [[0.9, 0.2], [0.1, 0.8]], start: [30, 70], names: ['a', 'b'], what: '', step: '' }
    expect(chainStart(c, { first: 55 })).toEqual([55, 45])
    expect(chainStart(c, {})).toEqual([30, 70])
  })
  it('draws det(A - x I) with its crossings', () => {
    const at = (lam: number) => STAY_MODELS.charpoly({ a: 4, b: 1, c: 2, d: 3, from: -1, to: 8, lam }).out as Record<string, number>
    expect(at(5).det).toBeCloseTo(0)
    expect(at(0)).toMatchObject({ det: 10, trace: 7, whole: 10, one: 5, two: 2, im: 0 })
  })
})

describe('rings of equal height', () => {
  it('close without a gap, even through the corners of the grid', () => {
    // x² + 1.6xy + y² = 1 passes exactly through (1, 0) and (0, 1), which are corners of this grid.
    const at = (i: number) => -3 + (6 * i) / 60
    const d = rings((x, y) => x * x + 1.6 * x * y + y * y, [1], at, at, 60, 60, (v) => 100 * v, (v) => 100 * v)
    const ends = new Map<string, number>()
    for (const [p] of d.matchAll(/-?[\d.]+,-?[\d.]+/g)) ends.set(p, (ends.get(p) ?? 0) + 1)
    expect(ends.size).toBeGreaterThan(40)
    expect([...ends.values()].filter((k) => k % 2)).toEqual([])
  })
})
