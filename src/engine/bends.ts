/* Bent rules inside a filter: the maths behind the pictures of robotics unit 9, first part. */
import type { Range } from './chance'
import { axesOf, type Sym } from './evidence'
import { seeded } from './filters'
import { inverse, update, type Gauss } from './kalman'
import { anySetting, bell, judge, starts, within } from './longrun'
import { flip, mul, type Matrix } from './matrix'
import type { Verdict } from './nearest'
import type { Pt } from './plotModels'

type Set = Record<string, number>
type Window = [number, number]
export const RAD = Math.PI / 180
/** Any angle in radians, folded into −π to π: the short way round. */
export const fold = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI))

/* One number through a bent rule. */
export const BENT = {
  square: { f: (x: number, s: Set) => (s.k ?? 1) * x * x, d: (x: number, s: Set) => 2 * (s.k ?? 1) * x },
  /** Passing a mark that stands h to the side: the distance. */
  passing: { f: (x: number, s: Set) => Math.hypot(x, s.h ?? 1), d: (x: number, s: Set) => x / Math.hypot(x, s.h ?? 1) },
  /** Two cameras: a distance becomes a shift between two pictures. */
  inverse: { f: (x: number, s: Set) => (s.c ?? 1) / Math.max(0.05, x), d: (x: number, s: Set) => -(s.c ?? 1) / Math.max(0.05, x) ** 2 },
  /** An angle in degrees becomes the way ahead. */
  ahead: { f: (x: number, s: Set) => (s.far ?? 1) * Math.cos(x * RAD), d: (x: number, s: Set) => -(s.far ?? 1) * Math.sin(x * RAD) * RAD },
  /** ... or the way to the side. */
  aside: { f: (x: number, s: Set) => (s.far ?? 1) * Math.sin(x * RAD), d: (x: number, s: Set) => (s.far ?? 1) * Math.cos(x * RAD) * RAD },
  line: { f: (x: number, s: Set) => (s.k ?? 1) * x + (s.c ?? 0), d: (_: number, s: Set) => s.k ?? 1 },
} satisfies Record<string, { f: (x: number, s: Set) => number; d: (x: number, s: Set) => number }>

export interface BentSetup {
  rule: keyof typeof BENT
  /** m and s: the bell that goes in. kappa: how far out the asked points sit (they lie at ±√(1 + kappa) spreads). The rest belongs to the rule. */
  set: Set
  sliders?: Range[]
  goal?: BentGoal
}
export interface BentGoal {
  text: string
  /** How far the ruler's average is off, in true spreads. */
  gap?: Window
  /** The ruler's spread as a share of the true one. */
  share?: Window
  /** The same two for the asked points. */
  pointgap?: Window
  pointshare?: Window
  /** How much of what really comes out lies within the ruler's two spreads, in percent. */
  inside?: Window
  set?: Record<string, Window>
}
const N = 1200
const GRID = Array.from({ length: N + 1 }, (_, i) => { const z = -6 + (12 * i) / N; return [z, (Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)) * (12 / N)] as Pt })
export function bentAt(p: BentSetup, set: Set = {}) {
  const s: Set = { kappa: 2, ...p.set, ...set }
  const { f, d } = BENT[p.rule] as { f: (x: number, s: Set) => number; d: (x: number, s: Set) => number }
  const out = GRID.map(([z, w]): Pt => [f(s.m + s.s * z, s), w])
  const m = out.reduce((a, [y, w]) => a + w * y, 0)
  const sd = Math.sqrt(out.reduce((a, [y, w]) => a + w * (y - m) ** 2, 0))
  const ruler = { m: f(s.m, s), s: Math.abs(d(s.m, s)) * s.s, slope: d(s.m, s) }
  const step = Math.sqrt(1 + s.kappa) * s.s
  const xs = [s.m, s.m + step, s.m - step], ys = xs.map((x) => f(x, s)), ws = [s.kappa / (1 + s.kappa), 0.5 / (1 + s.kappa), 0.5 / (1 + s.kappa)]
  const pm = ys.reduce((a, y, i) => a + ws[i] * y, 0)
  const points = { m: pm, s: Math.sqrt(Math.max(0, ys.reduce((a, y, i) => a + ws[i] * (y - pm) ** 2, 0))), xs, ys, ws }
  return { out, true: { m, s: sd }, ruler, points, inside: 100 * out.reduce((a, [y, w]) => a + (Math.abs(y - ruler.m) <= 2 * ruler.s ? w : 0), 0) }
}
/** What comes out, gathered in bins: the density along the other axis. */
export function heap(out: Pt[], from: number, to: number, bins = 60): Pt[] {
  const wide = (to - from) / bins, piles = Array<number>(bins).fill(0)
  for (const [y, w] of out) { const k = Math.floor((y - from) / wide); if (k >= 0 && k < bins) piles[k] += w / wide }
  // Two light passes: the grid is fine, but a steep rule leaves gaps between its points.
  for (let r = 0; r < 2; r++) { const old = [...piles]; piles.forEach((_, i) => { piles[i] = 0.25 * (old[i - 1] ?? old[i]) + 0.5 * old[i] + 0.25 * (old[i + 1] ?? old[i]) }) }
  return piles.map((d, i): Pt => [from + (i + 0.5) * wide, d])
}
export function bentSolved(p: BentSetup, set: Set) {
  const g = p.goal
  if (!g) return false
  const b = bentAt(p, set), all: Set = { ...p.set, ...set }
  return within(Math.abs(b.ruler.m - b.true.m) / b.true.s, g.gap) && within(b.ruler.s / b.true.s, g.share) && within(Math.abs(b.points.m - b.true.m) / b.true.s, g.pointgap) && within(b.points.s / b.true.s, g.pointshare) && within(b.inside, g.inside) && Object.entries(g.set ?? {}).every(([k, w]) => within(all[k], w))
}
export const bentGoal = (p: BentSetup): Verdict => judge(bentSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => bentSolved(p, set)))

/* A place in two numbers (east, north), a bent reading, and three ways to work it in. */
export interface FixSetup {
  /** Where the filter believes the boat is, and how unsure it is: long and short spread, and the turn of the long one in degrees. */
  prior: { at: Pt; long: number; short: number; turn: number }
  /** Landmarks. Each gives a distance, a bearing (clockwise from north) or both. */
  marks: { at: Pt; kind: 'range' | 'bearing' | 'both' }[]
  /** Where the boat really is: the readings are what it sees from there. */
  truth: Pt
  /** sr: spread of a distance in metres. sb: of a bearing in degrees. n: how often the ruler is laid. way: 0 ruler, 1 ruler laid again, 2 asked points. wide: the prior's spreads times this. told: the filter is told the noise times this. mark: use only that many marks. */
  set: Set
  sliders?: Range[]
  goal?: FixGoal
}
export interface FixGoal {
  text: string
  /** How much of what the readings really allow lies in the two-spread ellipse, in percent (honest: 86). */
  inside?: Window
  /** How far the filter's place is from the average of what is really possible, in metres. */
  off?: Window
  /** The filter's long spread, in metres. */
  long?: Window
  set?: Record<string, Window>
}
export function symOf({ long, short, turn }: { long: number; short: number; turn: number }, k = 1): Sym {
  const c = Math.cos(turn * RAD), s = Math.sin(turn * RAD), a = (k * long) ** 2, b = (k * short) ** 2
  return [a * c * c + b * s * s, (a - b) * c * s, a * s * s + b * c * c]
}
const full = ([a, b, d]: Sym): Matrix => [[a, b], [b, d]]
/** What a landmark shows from a place, and the slopes of that. Bearings in radians, clockwise from north. */
export function sight(kind: 'range' | 'bearing' | 'both', mark: Pt, [e, n]: Pt): { z: number[]; H: Matrix; turn: boolean[] } {
  const [de, dn] = [mark[0] - e, mark[1] - n], r = Math.max(1e-6, Math.hypot(de, dn))
  const range = { z: r, h: [-de / r, -dn / r], turn: false }, bearing = { z: Math.atan2(de, dn), h: [-dn / r ** 2, de / r ** 2], turn: true }
  const l = kind === 'range' ? [range] : kind === 'bearing' ? [bearing] : [range, bearing]
  return { z: l.map((x) => x.z), H: l.map((x) => x.h), turn: l.map((x) => x.turn) }
}
const N2 = 70
export function fixAt(p: FixSetup, set: Set = {}, r = 10) {
  const s: Set = { sr: 1, sb: 5, n: 1, way: 0, wide: 1, told: 1, ...p.set, ...set }
  const marks = p.marks.slice(0, s.mark ?? p.marks.length)
  const P = full(symOf(p.prior, s.wide)), at = p.prior.at
  const seen = (x: Pt) => { const l = marks.map((m) => sight(m.kind, m.at, x)); return { z: l.flatMap((q) => q.z), H: l.flatMap((q) => q.H), turn: l.flatMap((q) => q.turn) } }
  const real = seen(p.truth), k = real.z.length
  const spread = real.turn.map((t) => (t ? s.sb * RAD : s.sr))
  const R: Matrix = spread.map((v, i) => spread.map((_, j) => (i === j ? (s.told * v) ** 2 : 0)))
  const off = (z: number[]) => real.z.map((v, i) => (real.turn[i] ? fold(v - z[i]) : v - z[i]))
  const start: Gauss = { x: [[at[0]], [at[1]]], P }
  let est: Gauss = start
  const steps: Pt[] = [at]
  if (!k) est = start
  else if (s.way === 2) {
    // Points at √3 spreads along the axes of the prior, and one in the middle (kappa = 1).
    const e = axesOf([P[0][0], P[0][1], P[1][1]]), c = Math.cos(e.turn * RAD), q = Math.sin(e.turn * RAD), w = Math.sqrt(3)
    const pts: Pt[] = [at, [at[0] + w * e.long * c, at[1] + w * e.long * q], [at[0] - w * e.long * c, at[1] - w * e.long * q], [at[0] - w * e.short * q, at[1] + w * e.short * c], [at[0] + w * e.short * q, at[1] - w * e.short * c]]
    const ws = [1 / 3, 1 / 6, 1 / 6, 1 / 6, 1 / 6], first = seen(at).z
    const zs = pts.map((x) => seen(x).z.map((v, i) => (real.turn[i] ? first[i] + fold(v - first[i]) : v)))
    const zm = first.map((_, i) => zs.reduce((a, z, j) => a + ws[j] * z[i], 0))
    const Pz = zm.map((_, i) => zm.map((_, j) => zs.reduce((a, z, m) => a + ws[m] * (z[i] - zm[i]) * (z[j] - zm[j]), 0) + R[i][j]))
    const Pxz = [0, 1].map((i) => zm.map((_, j) => zs.reduce((a, z, m) => a + ws[m] * (pts[m][i] - at[i]) * (z[j] - zm[j]), 0)))
    const K = mul(Pxz, inverse(Pz)), y = off(zm).map((v) => [v]), dx = mul(K, y), dP = mul(mul(K, Pz), flip(K))
    est = { x: start.x.map((v, i) => [v[0] + dx[i][0]]), P: P.map((row, i) => row.map((v, j) => v - dP[i][j])) }
    steps.push([est.x[0][0], est.x[1][0]])
  } else {
    let here = at
    for (let i = 0; i < Math.max(1, s.way === 1 ? s.n : 1); i++) {
      const { z, H } = seen(here)
      // Read against the straight line through the present spot, but still from the prior.
      const back = mul(H, [[at[0] - here[0]], [at[1] - here[1]]]), pre = mul(H, start.x)
      const y = off(z).map((v, j) => [pre[j][0] + v - back[j][0]])
      est = update(start, H, R, y)
      here = [est.x[0][0], est.x[1][0]]
      steps.push(here)
    }
  }
  // What the readings really allow, on a grid.
  const W = inverse(P), cell = (2 * r) / N2
  const log: number[] = [], spots: Pt[] = []
  for (let i = 0; i < N2; i++) for (let j = 0; j < N2; j++) {
    const x: Pt = [-r + (i + 0.5) * cell, -r + (j + 0.5) * cell], d = [x[0] - at[0], x[1] - at[1]]
    const o = off(seen(x).z)
    spots.push(x); log.push(-0.5 * (W[0][0] * d[0] ** 2 + 2 * W[0][1] * d[0] * d[1] + W[1][1] * d[1] ** 2) - 0.5 * o.reduce((a, v, m) => a + (v / spread[m]) ** 2, 0))
  }
  const top = Math.max(...log), w = log.map((v) => Math.exp(v - top)), sum = w.reduce((a, b) => a + b, 0)
  const m: Pt = [0, 1].map((c) => w.reduce((a, v, i) => a + v * spots[i][c], 0) / sum) as Pt
  const cov: Sym = [0, 0, 0]
  const E = inverse(est.P), x: Pt = [est.x[0][0], est.x[1][0]]
  let inside = 0
  w.forEach((v, i) => {
    const [a, b] = [spots[i][0] - m[0], spots[i][1] - m[1]], [c, d] = [spots[i][0] - x[0], spots[i][1] - x[1]]
    cov[0] += (v * a * a) / sum; cov[1] += (v * a * b) / sum; cov[2] += (v * b * b) / sum
    if (E[0][0] * c * c + 2 * E[0][1] * c * d + E[1][1] * d * d <= 4) inside += v / sum
  })
  const P2: Sym = [est.P[0][0], est.P[0][1], est.P[1][1]]
  return { x, P: P2, axes: axesOf(P2), steps, real: { m, cov, axes: axesOf(cov) }, w, spots, cell, inside: 100 * inside, off: Math.hypot(x[0] - m[0], x[1] - m[1]) }
}
export function fixSolved(p: FixSetup, set: Set, r: number) {
  const g = p.goal
  if (!g) return false
  const f = fixAt(p, set, r), all: Set = { ...p.set, ...set }
  return within(f.inside, g.inside) && within(f.off, g.off) && within(f.axes.long, g.long) && Object.entries(g.set ?? {}).every(([k, w]) => within(all[k], w))
}
export const fixGoal = (p: FixSetup & { r: number }): Verdict => judge(fixSolved(p, starts(p.sliders), p.r), () => anySetting(p.sliders, (set) => fixSolved(p, set, p.r)))

/* A robot rolls along with a doubt in its heading. After n steps its possible places lie along an arc. */
export interface FanSetup {
  /** n: steps. go: length of a step. turn: degrees it turns in each step. sh: spread of the turn in each step, in degrees. sg: spread of a step's length, and of its slip to the side. s0: spread of the heading at the start, in degrees. */
  set: Set
  sliders?: Range[]
  seed: number
  goal?: { text: string; ruler?: Window; bent?: Window; across?: Window; set?: Record<string, Window> }
}
export type Pose = [number, number, number]
/** Pose after pose: a small step (forward, sideways, turn) written in the frame of the first one. x points ahead, y to the left, angles run anticlockwise. */
export const join = ([x, y, h]: Pose, [f, l, t]: Pose): Pose => [x + f * Math.cos(h) - l * Math.sin(h), y + f * Math.sin(h) + l * Math.cos(h), h + t]
export const undo = ([x, y, h]: Pose): Pose => [-x * Math.cos(h) - y * Math.sin(h), x * Math.sin(h) - y * Math.cos(h), -h]
const arc = (t: number): Pt => (Math.abs(t) < 1e-6 ? [1, t / 2] : [Math.sin(t) / t, (1 - Math.cos(t)) / t])
/** Hold a speed (ahead, to the left, turning) for one unit of time: the exponential of a planar motion. And back: its logarithm. */
export function hold([a, b, t]: Pose): Pose { const [s, c] = arc(t); return [s * a - c * b, c * a + s * b, t] }
export function unhold([x, y, h]: Pose): Pose { const t = fold(h), [s, c] = arc(t), q = s * s + c * c; return [(s * x + c * y) / q, (-c * x + s * y) / q, t] }
/** How a small push made in the frame of this pose looks from the start: the adjoint, for (ahead, left, turn). */
export const adjoint = ([x, y, h]: Pose): Matrix => [[Math.cos(h), -Math.sin(h), y], [Math.sin(h), Math.cos(h), -x], [0, 0, 1]]
const M = 320
const plus = (a: Matrix, b: Matrix): Matrix => a.map((row, i) => row.map((v, j) => v + b[i][j]))
const through = (A: Matrix, W: Matrix) => mul(mul(A, W), flip(A))
const long2 = (v: number[], W: Matrix) => mul(mul([v], W), v.map((x) => [x]))[0][0]
export function fanAt(p: FanSetup, set: Set = {}) {
  const s: Set = { n: 10, go: 1, turn: 0, sh: 3, sg: 0.02, s0: 0, ...p.set, ...set }
  const t = s.turn * RAD, step = hold([s.go, 0, t]), dice = seeded(p.seed)
  const W: Matrix = [[s.sg ** 2, 0, 0], [0, s.sg ** 2, 0], [0, 0, (s.sh * RAD) ** 2]]
  const pts = Array.from({ length: M }, () => {
    let q: Pose = [0, 0, s.s0 * RAD * bell(dice)]
    for (let i = 0; i < s.n; i++) q = join(q, hold([s.go + s.sg * bell(dice), s.sg * bell(dice), t + s.sh * RAD * bell(dice)]))
    return q
  })
  // What a small change of the speeds does to one step, at the end of that step.
  const d = 1e-5, G = flip([hold([s.go + d, 0, t]), hold([s.go, d, t]), hold([s.go, 0, t + d])].map((q) => q.map((v, k) => (v - step[k]) / d)))
  // The ruler keeps the doubt of (x, y, heading). The other way keeps the doubt of ONE small motion, made before the whole trip, that explains the miss.
  let mid: Pose = [0, 0, 0], P: Matrix = [[0, 0, 0], [0, 0, 0], [0, 0, (s.s0 * RAD) ** 2]], X: Matrix = P
  const path: Pt[] = [[0, 0]]
  const first = mul(adjoint([step[0], step[1], 0]), G)
  for (let i = 0; i < s.n; i++) {
    const h = mid[2], c = Math.cos(h), q = Math.sin(h)
    P = plus(through([[1, 0, -step[0] * q - step[1] * c], [0, 1, step[0] * c - step[1] * q], [0, 0, 1]], P), through(mul([[c, -q, 0], [q, c, 0], [0, 0, 1]], G), W))
    X = plus(X, through(mul(adjoint(mid), first), W))
    mid = join(mid, step)
    path.push([mid[0], mid[1]])
  }
  const flat: Sym = [P[0][0], P[0][1], P[1][1]], E = inverse(full(flat)), V = inverse(X)
  // Which single small motion, made first of all, turns the meant trip into this one?
  const gaps = pts.map((q) => unhold(join(q, undo(mid))))
  // The bent region: one direction that goes with the heading, and the longest one of what is left.
  const v1 = X.map((row) => row[2] / Math.sqrt(X[2][2]))
  const rest = axesOf([X[0][0] - v1[0] ** 2, X[0][1] - v1[0] * v1[1], X[1][1] - v1[1] ** 2])
  const v2 = [rest.long * Math.cos(rest.turn * RAD), rest.long * Math.sin(rest.turn * RAD), 0]
  const edge = Array.from({ length: 73 }, (_, i): Pt => { const a = 2.15 * Math.cos(5 * i * RAD), b = 2.15 * Math.sin(5 * i * RAD), q = join(hold([0, 1, 2].map((k) => a * v1[k] + b * v2[k]) as Pose), mid); return [q[0], q[1]] })
  const axes = axesOf(flat)
  return {
    pts, path, mid, P, X, gaps, axes, edge,
    /** How many of the trips end inside, in percent. Both should hold 90. */
    ruler: (100 * pts.filter(([x, y]) => long2([x - mid[0], y - mid[1]], E) <= 4.605).length) / M,
    bent: (100 * gaps.filter((g) => long2(g, V) <= 6.251).length) / M,
    across: axes.long,
    mean: [pts.reduce((a, q) => a + q[0], 0) / M, pts.reduce((a, q) => a + q[1], 0) / M] as Pt,
  }
}
export function fanSolved(p: FanSetup, set: Set) {
  const g = p.goal
  if (!g) return false
  const f = fanAt(p, set), all: Set = { ...p.set, ...set }
  return within(f.ruler, g.ruler) && within(f.bent, g.bent) && within(f.across, g.across) && Object.entries(g.set ?? {}).every(([k, w]) => within(all[k], w))
}
export const fanGoal = (p: FanSetup): Verdict => judge(fanSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => fanSolved(p, set)))

/* Two uncertain numbers through a bent rule, asked at five chosen points. */
export interface AskSetup {
  /** polar: a distance and an angle (degrees) to a place. sight: a place to a distance and an angle (degrees) from the origin. */
  rule: 'polar' | 'sight'
  at: Pt
  /** Spreads of the two, and their correlation. */
  long: [number, number]
  link?: number
  /** alpha, beta, kappa as in the unscented filter; root 0: columns of the triangular root, 1: along the axes of the ellipse; wide: all spreads times this. */
  set?: Set
  seed: number
  sliders?: Range[]
  goal?: { text: string; ruler?: Window; points?: Window; inside?: Window; honest?: Window; set?: Record<string, Window> }
}
export function askAt(p: AskSetup, set: Set = {}) {
  const s: Set = { alpha: 1, beta: 0, kappa: 1, root: 0, wide: 1, ...p.set, ...set }
  const [a, d] = p.long.map((v) => v * s.wide), r = p.link ?? 0, P: Sym = [a * a, r * a * d, d * d]
  const f = ([x, y]: Pt): Pt => p.rule === 'polar' ? [x * Math.cos(y * RAD), x * Math.sin(y * RAD)] : [Math.hypot(x, y), Math.atan2(y, x) / RAD]
  const low: [Pt, Pt] = [[a, r * d], [0, d * Math.sqrt(1 - r * r)]], e = axesOf(P), c = Math.cos(e.turn * RAD), q = Math.sin(e.turn * RAD)
  const cols: [Pt, Pt] = s.root ? [[e.long * c, e.long * q], [-e.short * q, e.short * c]] : low
  const far = s.alpha ** 2 * (2 + s.kappa), k = Math.sqrt(far), lam = far - 2
  const xs: Pt[] = [p.at, ...[1, -1].flatMap((u) => cols.map((v): Pt => [p.at[0] + u * k * v[0], p.at[1] + u * k * v[1]]))]
  const wm = [lam / far, ...Array<number>(4).fill(1 / (2 * far))], wc = [lam / far + 1 - s.alpha ** 2 + s.beta, ...wm.slice(1)]
  const sum = (ys: Pt[], w: number[], v: number[]) => {
    const m: Pt = [0, 1].map((i) => ys.reduce((t, y, j) => t + w[j] * y[i], 0)) as Pt
    return { m, P: [[0, 0], [0, 1], [1, 1]].map(([i, j]) => ys.reduce((t, y, l) => t + v[l] * (y[i] - m[i]) * (y[j] - m[j]), 0)) as Sym }
  }
  const ys = xs.map(f), points = sum(ys, wm, wc)
  // The truth: a fine net over five spreads in both directions.
  const net: Pt[] = [], w: number[] = []
  for (let i = -30; i <= 30; i++) for (let j = -30; j <= 30; j++) { const [u, v] = [i / 6, j / 6]; net.push(f([p.at[0] + u * low[0][0] + v * low[1][0], p.at[1] + u * low[0][1] + v * low[1][1]])); w.push(Math.exp(-(u * u + v * v) / 2)) }
  const all = w.reduce((t, v) => t + v, 0), ws = w.map((v) => v / all), real = sum(net, ws, ws)
  const at = f(p.at), h = 1e-5, J = [0, 1].map((i) => { const o: Pt = [...p.at]; o[i] += h; const y = f(o); return [(y[0] - at[0]) / h, (y[1] - at[1]) / h] }), G = flip(J)
  const R = mul(mul(G, full(P)), flip(G)), ruler = { m: at, P: [R[0][0], R[0][1], R[1][1]] as Sym }
  const share = (g: { m: Pt; P: Sym }) => { const V = inverse(full(g.P)); return 100 * net.reduce((t, y, l) => { const [u, v] = [y[0] - g.m[0], y[1] - g.m[1]]; return V[0][0] * u * u + 2 * V[0][1] * u * v + V[1][1] * v * v <= 4 ? t + ws[l] : t }, 0) }
  const dice = seeded(p.seed), cloud = Array.from({ length: 220 }, (): Pt => { const [u, v] = [bell(dice), bell(dice)]; return [p.at[0] + u * low[0][0] + v * low[1][0], p.at[1] + u * low[0][1] + v * low[1][1]] })
  const miss = (g: { m: Pt }) => Math.hypot(g.m[0] - real.m[0], g.m[1] - real.m[1])
  return { P, xs, ys, wm, wc, points, real, ruler, cloud, out: cloud.map(f), missRuler: miss(ruler), missPoints: miss(points), inRuler: share(ruler), inPoints: share(points), reach: k }
}
export function askSolved(p: AskSetup, set: Set) {
  const g = p.goal
  if (!g) return false
  const a = askAt(p, set), all: Set = { ...p.set, ...set }
  return within(a.missRuler, g.ruler) && within(a.missPoints, g.points) && within(a.inRuler, g.inside) && within(a.inPoints, g.honest) && Object.entries(g.set ?? {}).every(([k, w]) => within(all[k], w))
}
export const askGoal = (p: AskSetup): Verdict => judge(askSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => askSolved(p, set)))
