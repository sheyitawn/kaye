/* Steering by the whole state, and watching it through a sensor: the maths behind the robotics unit on state feedback. */
import { inverse } from './kalman'
import { flip, mul, type Matrix } from './matrix'

export const plus = (a: Matrix, b: Matrix, k = 1): Matrix => a.map((r, i) => r.map((v, j) => v + k * b[i][j]))
export const times = (a: Matrix, k: number): Matrix => a.map((r) => r.map((v) => v * k))
export const eye = (n: number): Matrix => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
export const diag = (d: number[]): Matrix => d.map((v, i) => d.map((_, j) => (i === j ? v : 0)))
const beside = (a: Matrix, b: Matrix): Matrix => a.map((r, i) => [...r, ...b[i]])

/** B, AB, A²B … side by side: the directions a push can move the state in. */
export function reach(A: Matrix, B: Matrix): Matrix {
  let col = B, all = B
  for (let i = 1; i < A.length; i++) { col = mul(A, col); all = beside(all, col) }
  return all
}
/** C, CA, CA² … on top of each other: what a sensor sees now, of the change, of the change of the change. */
export const seen = (A: Matrix, C: Matrix): Matrix => flip(reach(flip(A), flip(C)))

/** How many independent directions there are, after the columns have been brought to the same length. */
export function rank(M: Matrix, tol = 1e-9): number {
  const size = flip(M).map((c) => Math.hypot(...c) || 1)
  const m = M.map((r) => r.map((v, j) => v / size[j]))
  let r = 0
  for (let c = 0; c < m[0].length && r < m.length; c++) {
    let p = r
    for (let i = r; i < m.length; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i
    if (Math.abs(m[p][c]) < tol) continue
    ;[m[r], m[p]] = [m[p], m[r]]
    for (let i = r + 1; i < m.length; i++) { const f = m[i][c] / m[r][c]; for (let j = c; j < m[0].length; j++) m[i][j] -= f * m[r][j] }
    r++
  }
  return r
}

/** det(sI − A) as numbers: 1, a₁, …, aₙ. */
export function bottom(A: Matrix): number[] {
  const n = A.length, c = [1]
  let M = eye(n)
  for (let k = 1; k <= n; k++) {
    const AM = mul(A, M)
    c.push(-AM.reduce((s, r, i) => s + r[i], 0) / k)
    M = plus(AM, eye(n), c[k])
  }
  return c
}
/** A pole, or a pair of them if it has an imaginary part. */
export type Pole = [number, number]
export const product = (a: number[], b: number[]) => { const out = Array<number>(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { out[i + j] += x * y })); return out }
/** The bottom with these poles. A pole with an imaginary part stands for the pair. */
export const fromPoles = (poles: Pole[]) => poles.reduce<number[]>((c, [re, im]) => product(c, im ? [1, -2 * re, re * re + im * im] : [1, -re]), [1])
/** A quick (w0) and calm (z) pair, as two real poles if z ≥ 1. */
export const pair = (w0: number, z: number): Pole[] => (z < 1 ? [[-z * w0, w0 * Math.sqrt(1 - z * z)]] : [[-w0 * (z + Math.sqrt(z * z - 1)), 0], [-w0 * (z - Math.sqrt(z * z - 1)), 0]])

/** All roots of 1·sⁿ + c₁sⁿ⁻¹ + …, found together (Durand and Kerner's way). */
export function roots(c: number[]): Pole[] {
  const n = c.length - 1, far = 1 + Math.max(...c.slice(1).map(Math.abs))
  let z = Array.from({ length: n }, (_, k): Pole => { const a = (2 * Math.PI * k) / n + 0.4, r = Math.min(far, 1 + far / 3); return [r * Math.cos(a), r * Math.sin(a)] })
  const times2 = (a: Pole, b: Pole): Pole => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
  for (let it = 0; it < 500; it++) {
    let moved = 0
    z = z.map((x, i) => {
      const top = c.slice(1).reduce<Pole>((v, q) => { const w = times2(v, x); return [w[0] + q, w[1]] }, [1, 0])
      const low = z.reduce<Pole>((v, y, j) => (j === i ? v : times2(v, [x[0] - y[0], x[1] - y[1]])), [1, 0])
      const d = low[0] ** 2 + low[1] ** 2 || 1e-300
      const step: Pole = [(top[0] * low[0] + top[1] * low[1]) / d, (top[1] * low[0] - top[0] * low[1]) / d]
      moved = Math.max(moved, Math.hypot(...step))
      return [x[0] - step[0], x[1] - step[1]]
    })
    if (moved < 1e-13 * far) break
  }
  return z.map(([re, im]): Pole => [re, Math.abs(im) < 1e-6 * (1 + Math.abs(re)) ? 0 : im]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
}
export const poles = (A: Matrix) => roots(bottom(A))

/** The gains that give A − BK the wished bottom, for one input (Ackermann's formula). */
export function place(A: Matrix, B: Matrix, wish: number[]): number[] {
  const n = A.length
  let P = eye(n)
  for (let k = 1; k <= n; k++) P = plus(mul(P, A), eye(n), wish[k])
  return mul([inverse(reach(A, B))[n - 1]], P)[0]
}
/** The gains that give A − LC the wished bottom, for one sensor: the same problem in the mirror. */
export const watch = (A: Matrix, C: Matrix, wish: number[]): number[] => place(flip(A), flip(C), wish)

/** The cheapest gain for the cost ∫ xᵀQx + uᵀRu, and the matrix S of the cost that is left (through the sign of the Hamiltonian matrix). */
export function lqr(A: Matrix, B: Matrix, Q: Matrix, R: Matrix): { K: Matrix; S: Matrix } {
  const n = A.length, RB = mul(inverse(R), flip(B))
  let Z = [...beside(A, times(mul(B, RB), -1)), ...beside(times(Q, -1), times(flip(A), -1))]
  for (let i = 0; i < 80; i++) {
    const next = times(plus(Z, inverse(Z)), 0.5)
    const moved = Math.max(...next.map((r, a) => Math.max(...r.map((v, b) => Math.abs(v - Z[a][b])))))
    Z = next
    if (moved < 1e-12) break
  }
  const part = (r: number, c: number) => Z.slice(r, r + n).map((row) => row.slice(c, c + n))
  const M = [...part(0, n), ...plus(part(n, n), eye(n))], N = [...plus(part(0, 0), eye(n)), ...part(n, 0)]
  const S0 = times(mul(inverse(mul(flip(M), M)), mul(flip(M), N)), -1), S = times(plus(S0, flip(S0)), 0.5)
  return { K: mul(RB, S), S }
}
/** The observer gain that fits the noise, and the doubt that stays: lqr in the mirror. */
export function calmest(A: Matrix, C: Matrix, Rv: Matrix, Rw: Matrix): { L: Matrix; P: Matrix } {
  const { K, S } = lqr(flip(A), flip(C), Rv, Rw)
  return { L: flip(K), P: S }
}

/** From tick to tick, h seconds apart, if the order is held in between. */
export function ticked(A: Matrix, B: Matrix, h: number): { F: Matrix; G: Matrix } {
  const n = A.length, m = B[0].length
  let Z = [...beside(times(A, h), times(B, h)), ...Array.from({ length: m }, () => Array<number>(n + m).fill(0))]
  const most = Math.max(...Z.map((r) => r.reduce((s, v) => s + Math.abs(v), 0)))
  const halves = Math.max(0, Math.ceil(Math.log2(most || 1)) + 4)
  Z = times(Z, 1 / 2 ** halves)
  let E = eye(n + m), term = eye(n + m)
  for (let k = 1; k < 10; k++) { term = times(mul(term, Z), 1 / k); E = plus(E, term) }
  for (let k = 0; k < halves; k++) E = mul(E, E)
  return { F: E.slice(0, n).map((r) => r.slice(0, n)), G: E.slice(0, n).map((r) => r.slice(n)) }
}
/** The best gains tick by tick, worked out from the end: gains[0] is the one for the first tick. */
export function backwards(F: Matrix, G: Matrix, Q: Matrix, R: Matrix, n: number, last = Q): { gains: Matrix[]; costs: Matrix[] } {
  let S = last
  const gains: Matrix[] = [], costs = [S]
  for (let k = 0; k < n; k++) {
    const GS = mul(flip(G), S), K = mul(inverse(plus(R, mul(GS, G))), mul(GS, F))
    S = plus(Q, mul(mul(flip(F), S), plus(F, mul(G, K), -1)))
    S = times(plus(S, flip(S)), 0.5)
    gains.unshift(K); costs.unshift(S)
  }
  return { gains, costs }
}

/** The gain for the wish: 1 over the gain at rest of the closed loop. */
export const wishGain = (A: Matrix, B: Matrix, C: Matrix, K: Matrix) => -1 / mul(mul(C, inverse(plus(A, mul(B, K), -1))), B)[0][0]

/** The boats of this unit, in metres, seconds, newtons and radians. */
export const MACHINES = {
  /** Place and speed. 50 kg, 25 N of drag for each m/s, thrust in newtons. */
  boat: { A: [[0, 1], [0, -0.5]], B: [[0], [0.02]], C: [[1, 0]] },
  /** Place and speed with no drag at all: the push is the acceleration. */
  glider: { A: [[0, 1], [0, 0]], B: [[0], [1]], C: [[1, 0]] },
  /** Heading and turn rate. */
  heading: { A: [[0, 1], [0, -1]], B: [[0], [0.2]], C: [[1, 0]] },
  /** Two water tanks on a roof: the pump fills the first, a pipe joins them, a tap drains the second. Levels in cm, minutes. */
  tanks: { A: [[-0.2, 0.2], [0.2, -0.3]], B: [[1], [0]], C: [[0, 1]] },
  /** A robot on two wheels with a parcel on a pole: place, lean forwards, and their rates. 10 kg below, 5 kg above, 1 m, g = 10. */
  robot: { A: [[0, 0, 1, 0], [0, 0, 0, 1], [0, -5, 0, 0], [0, 15, 0, 0]], B: [[0], [0], [0.1], [-0.1]], C: [[1, 0, 0, 0]] },
} satisfies Record<string, { A: Matrix; B: Matrix; C: Matrix }>
export type MachineName = keyof typeof MACHINES
