/* Turns in space, and shapes laid on top of each other: the maths behind the pictures of robotics unit 9, last part. */
import { fold, hold, join, RAD, undo, unhold, type Pose } from './bends'
import type { Range } from './chance'
import { seeded } from './filters'
import { anySetting, bell, judge, starts, within } from './longrun'
import { flip, mul, type Matrix } from './matrix'
import type { Verdict } from './nearest'
import type { Pt } from './plotModels'

type Set = Record<string, number>
type Window = [number, number]
export type V3 = [number, number, number]
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0)

/** The rotation that belongs to an arrow: its direction is the axis, its length the angle in radians. */
export function turned([a, b, c]: V3): Matrix {
  const t = Math.hypot(a, b, c), K: Matrix = [[0, -c, b], [c, 0, -a], [-b, a, 0]], K2 = mul(K, K)
  const s = t < 1e-6 ? 1 : Math.sin(t) / t, k = t < 1e-6 ? 0.5 : (1 - Math.cos(t)) / (t * t)
  return K.map((row, i) => row.map((v, j) => (i === j ? 1 : 0) + s * v + k * K2[i][j]))
}
/** The arrow of a rotation: its logarithm. */
export function arrowOf(R: Matrix): V3 {
  const t = Math.acos(Math.max(-1, Math.min(1, (R[0][0] + R[1][1] + R[2][2] - 1) / 2))), k = t < 1e-6 ? 0.5 : t / (2 * Math.sin(t))
  return [k * (R[2][1] - R[1][2]), k * (R[0][2] - R[2][0]), k * (R[1][0] - R[0][1])]
}
export const on = (R: Matrix, v: V3) => R.map((row) => sum(row.map((x, i) => x * v[i]))) as V3
export const angleOf = (R: Matrix) => Math.hypot(...arrowOf(R)) / RAD
/** The rotation in the middle of several: stand on one, average the arrows to the others, step there, and again. */
export function middle(list: Matrix[]): { R: Matrix; steps: number[] } {
  let R = list[0]
  const steps: number[] = []
  for (let i = 0; i < 20; i++) {
    const l = list.map((q) => arrowOf(mul(q, flip(R)))), a = [0, 1, 2].map((k) => sum(l.map((v) => v[k])) / l.length) as V3
    steps.push(Math.hypot(...a) / RAD)
    R = mul(turned(a), R)
    if (Math.hypot(...a) < 1e-12) break
  }
  return { R, steps }
}

/* A ball: what a turn does to an arrow, or to a set of axes. */
export interface SpinSetup {
  /** doubt: a cloud of shaken turns (sx, sy, sz: spreads about east, north and up, in degrees) acts on one arrow (lift, side: its direction). order: turn a about the long axis and b about the vertical one, both ways round. */
  mode: 'doubt' | 'order'
  set: Set
  sliders?: Range[]
  seed: number
  goal?: { text: string; length?: Window; apart?: Window; /** How far one after the other is from both at once. */ late?: Window; cloud?: Window; set?: Record<string, Window> }
}
const CLOUD = 260
export function spinAt(p: SpinSetup, set: Set = {}) {
  const s: Set = { sx: 5, sy: 5, sz: 5, lift: 20, side: 30, a: 30, b: 30, ...p.set, ...set }, dice = seeded(p.seed)
  const v: V3 = [Math.cos(s.lift * RAD) * Math.sin(s.side * RAD), Math.cos(s.lift * RAD) * Math.cos(s.side * RAD), Math.sin(s.lift * RAD)]
  const cloud = p.mode === 'doubt' ? Array.from({ length: CLOUD }, () => on(turned([s.sx * RAD * bell(dice), s.sy * RAD * bell(dice), s.sz * RAD * bell(dice)]), v)) : []
  const [x2, y2, z2] = [s.sx, s.sy, s.sz].map((d) => (d * RAD) ** 2), tr = x2 + y2 + z2
  // To second order: the average is pulled in by half of (trace − own spread) in each direction.
  const short = v.map((c, i) => c * (1 - 0.5 * (tr - [x2, y2, z2][i]))) as V3
  const mean = cloud.length ? (v.map((_, i) => sum(cloud.map((c) => c[i])) / cloud.length) as V3) : v
  const wide = cloud.length ? Math.sqrt(sum(cloud.map((c) => (Math.acos(Math.max(-1, Math.min(1, c[0] * v[0] + c[1] * v[1] + c[2] * v[2]))) / RAD) ** 2)) / cloud.length) : 0
  const A = turned([0, s.a * RAD, 0]), B = turned([0, 0, -s.b * RAD]), one = mul(B, A), other = mul(A, B), both = turned([0, s.a * RAD, -s.b * RAD])
  return { v, cloud, mean, length: Math.hypot(...short), seen: Math.hypot(...mean), wide, one, other, both, apart: angleOf(mul(one, flip(other))), late: angleOf(mul(one, flip(both))) }
}
export function spinSolved(p: SpinSetup, set: Set) {
  const g = p.goal
  if (!g) return false
  const q = spinAt(p, set), all: Set = { ...p.set, ...set }
  return within(q.length, g.length) && within(q.apart, g.apart) && within(q.late, g.late) && within(q.wide, g.cloud) && Object.entries(g.set ?? {}).every(([k, w]) => within(all[k], w))
}
export const spinGoal = (p: SpinSetup): Verdict => judge(spinSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => spinSolved(p, set)))

/* Two sets of points, one to be laid on the other. */
export interface OverlaySetup {
  /** The chart, and what the sensor saw, in its own frame. If `known`, dot i belongs to point i. Else each dot takes the nearest point. */
  model: Pt[]
  scan: Pt[]
  known: boolean
  /** The first guess: shift and turn (degrees). Sliders x, y, turn replace it. */
  set: Set
  sliders?: Range[]
  x: Window
  y: Window
  /** Buttons: move the middles onto each other, find the best turn, or one round of "nearest, then fit". */
  buttons?: ('middle' | 'turn' | 'round')[]
  goal?: { text: string; off?: Window; bill?: Window; presses?: Window }
}
export const laid = (scan: Pt[], [x, y, h]: Pose): Pt[] => scan.map(([a, b]) => [x + a * Math.cos(h) - b * Math.sin(h), y + a * Math.sin(h) + b * Math.cos(h)])
export const partners = (p: OverlaySetup, dots: Pt[]) => dots.map((d, i) => (p.known ? i : p.model.reduce((b, m, k) => (Math.hypot(m[0] - d[0], m[1] - d[1]) < Math.hypot(p.model[b][0] - d[0], p.model[b][1] - d[1]) ? k : b), 0)))
/** The shift and turn that lay the dots q on the points p with the smallest sum of squares, in one go. */
export function bestLay(q: Pt[], p: Pt[]): Pose {
  const mid = (l: Pt[]): Pt => [sum(l.map((v) => v[0])) / l.length, sum(l.map((v) => v[1])) / l.length]
  const a = mid(q), b = mid(p)
  let [dot, cross] = [0, 0]
  q.forEach((v, i) => { const [x, y] = [v[0] - a[0], v[1] - a[1]], [u, w] = [p[i][0] - b[0], p[i][1] - b[1]]; dot += x * u + y * w; cross += x * w - y * u })
  const h = Math.atan2(cross, dot), c = Math.cos(h), s = Math.sin(h)
  return [b[0] - c * a[0] + s * a[1], b[1] - s * a[0] - c * a[1], h]
}
export function overlayAt(p: OverlaySetup, at: Pose) {
  const dots = laid(p.scan, at), to = partners(p, dots), gaps = dots.map((d, i) => Math.hypot(p.model[to[i]][0] - d[0], p.model[to[i]][1] - d[1]))
  return { dots, to, bill: sum(gaps.map((g) => g * g)), off: Math.sqrt(sum(gaps.map((g) => g * g)) / gaps.length) }
}
export function overlayPress(p: OverlaySetup, at: Pose, kind: 'middle' | 'turn' | 'round'): Pose {
  const { dots, to } = overlayAt(p, at), goal = to.map((k) => p.model[k])
  if (kind === 'round') return bestLay(p.scan, goal)
  const mid = (l: Pt[], k: 0 | 1) => sum(l.map((v) => v[k])) / l.length
  if (kind === 'middle') return [at[0] + mid(goal, 0) - mid(dots, 0), at[1] + mid(goal, 1) - mid(dots, 1), at[2]]
  // Turn about the dots' own middle, and leave that where it is.
  const [, , h] = bestLay(dots, goal), c: Pt = [mid(dots, 0), mid(dots, 1)], [dx, dy] = [at[0] - c[0], at[1] - c[1]]
  return [c[0] + dx * Math.cos(h) - dy * Math.sin(h), c[1] + dx * Math.sin(h) + dy * Math.cos(h), fold(at[2] + h)]
}
export const overlayPose = (s: Set): Pose => [s.x ?? 0, s.y ?? 0, (s.turn ?? 0) * RAD]
export function overlaySolved(p: OverlaySetup, at: Pose, presses: number) {
  const g = p.goal
  return !!g && within(overlayAt(p, at).off, g.off) && within(overlayAt(p, at).bill, g.bill) && within(presses, g.presses)
}
export const overlayGoal = (p: OverlaySetup): Verdict => judge(overlaySolved(p, overlayPose({ ...p.set, ...starts(p.sliders) }), 0), () => {
  if (anySetting(p.sliders, (set) => overlaySolved(p, overlayPose({ ...p.set, ...set }), 0))) return true
  let near: [Pose, number][] = [[overlayPose({ ...p.set, ...starts(p.sliders) }), 0]]
  for (let i = 0; i < 12; i++) {
    near = near.flatMap(([at, n]) => (p.buttons ?? []).slice(0, i < 4 ? 3 : 1).map((b): [Pose, number] => [overlayPress(p, at, b), n + 1])).slice(0, 81)
    if (near.some(([at, n]) => overlaySolved(p, at, n))) return true
  }
  return false
})

/* A trip that comes back to where it began. The steps don't quite close; one more spring pulls them shut. */
export interface RelaxSetup {
  /** What was driven: steps of [metres, degrees turned]. */
  steps: [number, number][]
  /** What the wheels say instead: scale (percent too long), drift (degrees too much in every step), noise (degrees). sd and sh: how far a step is trusted, in metres and degrees. loop: how far "I am back where I started" is trusted, in metres (0: no such spring). rounds: how often the chain is straightened. bad: the loop is a mistake, by so many metres. */
  set: Set
  sliders?: Range[]
  seed: number
  goal?: { text: string; gap?: Window; worst?: Window; bill?: Window; set?: Record<string, Window> }
}
function solve(A: Matrix, b: number[]): number[] {
  const n = b.length, m = A.map((row, i) => [...row, b[i]])
  for (let c = 0; c < n; c++) {
    let best = c
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[best][c])) best = r
    ;[m[c], m[best]] = [m[best], m[c]]
    for (let r = c + 1; r < n; r++) { const k = m[r][c] / m[c][c]; if (k) for (let j = c; j <= n; j++) m[r][j] -= k * m[c][j] }
  }
  const x = Array<number>(n).fill(0)
  for (let i = n - 1; i >= 0; i--) x[i] = (m[i][n] - sum(x.slice(i + 1).map((v, j) => v * m[i][i + 1 + j]))) / m[i][i]
  return x
}
export function relaxAt(p: RelaxSetup, set: Set = {}) {
  const s: Set = { scale: 0, drift: 0, noise: 0, sd: 0.2, sh: 3, loop: 0.1, rounds: 0, bad: 0, ...p.set, ...set }, dice = seeded(p.seed)
  const real = p.steps.map(([d, t]) => hold([d, 0, t * RAD]))
  const told = p.steps.map(([d, t]) => hold([d * (1 + s.scale / 100), 0, (t + s.drift + s.noise * bell(dice)) * RAD]))
  const walk = (l: Pose[]) => l.reduce<Pose[]>((a, q) => [...a, join(a.at(-1)!, q)], [[0, 0, 0]])
  const truth = walk(real), raw = walk(told), n = told.length
  // The loop says: the last pose is this small motion away from the first one.
  const back = join(undo(truth[0]), truth[n]), closing: Pose = [back[0] + s.bad, back[1], back[2]]
  const w = [1 / s.sd, 1 / s.sd, 1 / (s.sh * RAD)], wl = s.loop ? [1 / s.loop, 1 / s.loop, 1 / (s.sh * RAD)] : [0, 0, 0]
  const miss = (x: Pose[], k: number) => { const [a, b, z] = k < n ? [x[k], x[k + 1], told[k]] : [x[0], x[n], closing]; return unhold(join(undo(z), join(undo(a), b))).map((v, i) => v * (k < n ? w : wl)[i]) }
  const bill = (x: Pose[]) => sum(Array.from({ length: n + 1 }, (_, k) => sum(miss(x, k).map((v) => v * v))))
  let x = raw
  const bills = [bill(x)]
  for (let r = 0; r < s.rounds; r++) {
    const A: Matrix = Array.from({ length: 3 * n }, () => Array<number>(3 * n).fill(0)), b = Array<number>(3 * n).fill(0), d = 1e-5
    for (let k = 0; k <= n; k++) {
      const e = miss(x, k), ends = k < n ? [k, k + 1] : [0, n]
      const J = ends.map((i) => (i === 0 ? null : [0, 1, 2].map((c) => { const y = [...x], q: Pose = [0, 0, 0]; q[c] = d; y[i] = join(x[i], q); return miss(y, k).map((v, m) => (v - e[m]) / d) })))
      ends.forEach((i, u) => { if (!J[u]) return; for (let c = 0; c < 3; c++) { b[3 * (i - 1) + c] -= sum(J[u]![c].map((v, m) => v * e[m])); ends.forEach((j, v) => { if (J[v]) for (let f = 0; f < 3; f++) A[3 * (i - 1) + c][3 * (j - 1) + f] += sum(J[u]![c].map((g, m) => g * J[v]![f][m])) }) } })
    }
    const dx = solve(A, b)
    x = x.map((q, i) => (i ? join(q, [dx[3 * i - 3], dx[3 * i - 2], dx[3 * i - 1]]) : q))
    bills.push(bill(x))
  }
  const off = x.map((q, i) => Math.hypot(q[0] - truth[i][0], q[1] - truth[i][1]))
  return { truth, raw, x, bills, bill: bills.at(-1)!, gap: Math.hypot(x[n][0] - truth[n][0], x[n][1] - truth[n][1]), worst: Math.max(...off), rawgap: Math.hypot(raw[n][0] - truth[n][0], raw[n][1] - truth[n][1]) }
}
export function relaxSolved(p: RelaxSetup, set: Set) {
  const g = p.goal
  if (!g) return false
  const q = relaxAt(p, set), all: Set = { ...p.set, ...set }
  return within(q.gap, g.gap) && within(q.worst, g.worst) && within(q.bill, g.bill) && Object.entries(g.set ?? {}).every(([k, w]) => within(all[k], w))
}
export const relaxGoal = (p: RelaxSetup): Verdict => judge(relaxSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => relaxSolved(p, set)))

/* The big table of a mapping problem: which unknowns are tied to which. */
export interface PatternSetup {
  /** poses and marks (drawn up to 60 together), sight: each mark is seen from so many poses in a row. size: numbers per pose, and per mark. */
  set: Set
  sliders?: Range[]
  goal?: { text: string; times?: Window; full?: Window; set?: Record<string, Window> }
}
export function patternAt(p: PatternSetup, set: Set = {}) {
  const s: Set = { poses: 6, marks: 12, sight: 3, a: 6, b: 3, steps: 1, ...p.set, ...set }
  const sees = (k: number, m: number) => { const first = s.marks > 1 ? Math.round((m * Math.max(0, s.poses - s.sight)) / (s.marks - 1)) : 0; return k >= first && k < first + s.sight }
  const n = s.a * s.poses + s.b * s.marks
  // Only a small table can be drawn; the counting below is for the whole one.
  const drawn = s.poses + s.marks <= 60
  const cells = !drawn ? [] : Array.from({ length: s.poses + s.marks }, (_, i) => Array.from({ length: s.poses + s.marks }, (__, j) => {
    const [k, m] = [Math.min(i, j), Math.max(i, j)]
    return k === m ? 1 : m < s.poses ? (s.steps && m - k === 1 ? 1 : 0) : k >= s.poses ? 0 : sees(k, m - s.poses) ? 1 : 0
  }))
  const filled = s.a ** 2 * (s.poses + (s.steps ? 2 * (s.poses - 1) : 0)) + s.b ** 2 * s.marks + 2 * s.a * s.b * Math.min(s.sight, s.poses) * s.marks
  // Elimination costs about a third of the cube. Marks first: each is a small block of its own.
  const whole = n ** 3 / 3, clever = (s.marks * (s.b ** 3 / 3 + s.b * (s.a * s.sight) ** 2 / 2 + s.b ** 2 * s.a * s.sight)) + (s.a * s.poses) ** 3 / 3
  return { cells, poses: s.poses, marks: s.marks, each: [s.a, s.b], n, full: (100 * filled) / n ** 2, whole, clever, times: whole / clever }
}
export function patternSolved(p: PatternSetup, set: Set) {
  const g = p.goal
  if (!g) return false
  const q = patternAt(p, set), all: Set = { ...p.set, ...set }
  return within(q.times, g.times) && within(q.full, g.full) && Object.entries(g.set ?? {}).every(([k, w]) => within(all[k], w))
}
export const patternGoal = (p: PatternSetup): Verdict => judge(patternSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => patternSolved(p, set)))
