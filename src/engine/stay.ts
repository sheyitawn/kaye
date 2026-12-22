/*
 * Directions that stay: eigenvalues, orbits, complex numbers, crowds that move, energy bowls and
 * singular values. Used by the pictures of maths unit 4 and tested on its own.
 */
import { flip, mul, type Matrix } from './matrix'
import type { Dial, Verdict } from './nearest'
import { apply, build, dot, scale, size, times, turn, type Mat, type Vec } from './plane'
import { settings } from './solve'

const near = (a: number, b: number, by = 0.02) => Math.abs(a - b) <= by
const starts = (sl: Dial[]) => Object.fromEntries(sl.map((s) => [s.param, s.value]))
const judge = (sl: Dial[], solved: (set: Record<string, number>) => boolean): Verdict => (solved(starts(sl)) ? 'solved at the start' : settings(sl).some(solved) ? 'open' : 'impossible')
const RAD = Math.PI / 180
export const ray = (degrees: number): Vec => [Math.cos(degrees * RAD), Math.sin(degrees * RAD)]

/* Lines that stay. */
export interface Value { re: number; im: number }
/** The two eigenvalues, the larger real one first; a complex pair has the positive one first. */
export function values(m: Mat): [Value, Value] {
  const half = (m[0][0] + m[1][1]) / 2
  const d = half * half - (m[0][0] * m[1][1] - m[0][1] * m[1][0])
  if (d < -1e-12) return [{ re: half, im: Math.sqrt(-d) }, { re: half, im: -Math.sqrt(-d) }]
  const w = Math.sqrt(Math.max(0, d))
  return [{ re: half + w, im: 0 }, { re: half - w, im: 0 }]
}
export const growth = (v: Value) => Math.hypot(v.re, v.im)
/** Lines that stay: the angle from 0 to 180 degrees and the stretch along them. "all" when every line stays. */
export function lines(m: Mat): { angle: number; value: number; dir: Vec }[] | 'all' {
  const [p, q] = values(m)
  if (p.im) return []
  if (near(m[0][1], 0, 1e-9) && near(m[1][0], 0, 1e-9) && near(m[0][0], m[1][1], 1e-9)) return 'all'
  const list = near(p.re, q.re, 1e-6) ? [p.re] : [p.re, q.re]
  return list.map((value) => {
    // A row of A − λI is square to the line; take the longer one.
    const rows: Vec[] = [[m[0][0] - value, m[0][1]], [m[1][0], m[1][1] - value]]
    const row = size(rows[0]) > size(rows[1]) ? rows[0] : rows[1]
    const dir = scale(1 / size(row), [-row[1], row[0]])
    const angle = ((Math.atan2(dir[1], dir[0]) / RAD) % 180 + 180) % 180
    return { angle, value, dir: ray(angle) }
  })
}
export interface EigenSetup {
  m: Mat
  /** Where the arrow points at the start, in degrees. */
  start?: number
  /** Draw the whole path of Ax. */
  path?: boolean
  r?: number
  /** Find this many lines. */
  goal?: { text: string; find: number }
}
const apart = (a: number, b: number) => {
  const d = Math.abs(((a - b) % 180 + 180) % 180)
  return Math.min(d, 180 - d)
}
/** The arrow at a whole number of degrees; close to a line that stays, it clicks onto it. */
export function eigenAt(m: Mat, degrees: number) {
  const all = lines(m)
  const hit = all === 'all' ? -1 : all.findIndex((l) => apart(l.angle, degrees) <= 1.01)
  const on = all === 'all' ? { angle: degrees, value: values(m)[0].re } : all[hit]
  const at = !on ? degrees : apart(on.angle, degrees) < 1.02 ? degrees + ((((on.angle - degrees) % 180) + 270) % 180) - 90 : degrees
  const x = ray(at)
  return { x, ax: apply(m, x), hit, value: on?.value }
}
export function eigenGoal(p: EigenSetup): Verdict {
  const all = lines(p.m)
  if (all === 'all') return 'impossible'
  if (eigenAt(p.m, p.start ?? 0).hit >= 0) return 'solved at the start'
  return all.length === p.goal?.find ? 'open' : 'impossible'
}

/* The same move again and again, or all the time. */
export interface OrbitSetup {
  m: Mat
  start: Vec
  drag?: boolean
  /** How many steps, or how much time. */
  n: number
  /** Move all the time instead of in steps: u' = Au. */
  flow?: boolean
  /** Draw the lines that stay. */
  lines?: boolean
  /** Named m11, m12, m21, m22 for the numbers of the matrix, or angle and grow for a turn that stretches. */
  sliders?: Dial[]
  r?: number
  snap?: number
  /** dies: it ends close to 0. line: it stays on the line with this stretch. home: it comes back to the start after n steps. */
  goal?: { text: string; dies?: boolean; line?: number; home?: boolean }
}
export const orbitMat = (p: OrbitSetup, set: Record<string, number>): Mat =>
  'angle' in set || 'grow' in set
    ? build({ angle: set.angle ?? 0, sx: set.grow ?? 1, sy: set.grow ?? 1 })
    : [[set.m11 ?? p.m[0][0], set.m12 ?? p.m[0][1]], [set.m21 ?? p.m[1][0], set.m22 ?? p.m[1][1]]]
/** e^(At), by halving the time until a short series is exact enough, then squaring back. */
export function flowMat(m: Mat, t: number): Mat {
  const halvings = Math.max(0, Math.ceil(Math.log2(Math.max(1e-9, Math.abs(t) * (size(m[0]) + size(m[1])))) + 4))
  const h = t / 2 ** halvings
  let term: Mat = [[1, 0], [0, 1]]
  let sum: Mat = [[1, 0], [0, 1]]
  for (let k = 1; k <= 10; k++) {
    const next = times(term, m)
    term = next.map((row) => row.map((x) => (x * h) / k)) as Mat
    sum = sum.map((row, i) => row.map((x, j) => x + term[i][j])) as Mat
  }
  for (let k = 0; k < halvings; k++) sum = times(sum, sum)
  return sum
}
/** The points of an orbit; a flow gets twenty points for each unit of time. */
export function orbit(m: Mat, start: Vec, n: number, flow = false): Vec[] {
  const step = flow ? flowMat(m, 0.05) : m
  const out = [start]
  for (let k = 0; k < (flow ? n * 20 : n); k++) out.push(apply(step, out[k]))
  return out
}
export function orbitSolved(p: OrbitSetup, m: Mat, start: Vec) {
  const g = p.goal
  if (!g || size(start) < 0.9) return false
  const end = orbit(m, start, p.n, p.flow).at(-1)!
  if (g.dies && size(end) > 0.12 * size(start)) return false
  if (g.home) {
    const all = orbit(m, start, p.n)
    if (!near(size([end[0] - start[0], end[1] - start[1]]), 0, 0.05) || all.slice(1, -1).some((q) => size([q[0] - start[0], q[1] - start[1]]) < 0.1)) return false
  }
  if (g.line !== undefined) {
    const v = apply(m, start)
    if (size([v[0] - g.line * start[0], v[1] - g.line * start[1]]) > 0.02 * size(start)) return false
  }
  return true
}
export function orbitGoal(p: OrbitSetup): Verdict {
  if (p.sliders?.length) return judge(p.sliders, (set) => orbitSolved(p, orbitMat(p, set), p.start))
  if (orbitSolved(p, p.m, p.start)) return 'solved at the start'
  const [r, snap] = [p.r ?? 5, p.snap ?? 0.5]
  const n = Math.round(r / snap)
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (orbitSolved(p, p.m, [i * snap, j * snap])) return 'open'
  return 'impossible'
}

/* Complex numbers, as arrows. */
export const product = (z: Vec, w: Vec): Vec => [z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]]
/** The angle from 0 to 360 degrees. */
export const angleOf = (z: Vec) => ((Math.atan2(z[1], z[0]) / RAD) % 360 + 360) % 360
export function powers(z: Vec, n: number): Vec[] {
  const out: Vec[] = [z]
  for (let k = 1; k < n; k++) out.push(product(out[k - 1], z))
  return out
}
export interface ComplexSetup {
  /** times: drag z, see zw. power: length and angle by slider, see the powers. roots: n equal steps round the circle, taken k at a time. */
  mode: 'times' | 'power' | 'roots'
  z?: Vec
  w?: Vec
  n?: number
  /** Named len and angle (power) or k (roots). */
  sliders?: Dial[]
  r?: number
  snap?: number
  goal?: { text: string; at?: Vec; cancel?: boolean }
}
export const zAt = (p: ComplexSetup, set: Record<string, number>): Vec => (p.mode === 'power' ? scale(set.len ?? 1, ray(set.angle ?? 0)) : (p.z ?? [1, 0]))
/** n arrows of length 1, each turned on by k steps of a full round; and what they add up to. */
export function spokes(n: number, k: number) {
  const list = Array.from({ length: n }, (_, j) => ray((360 * j * k) / n))
  return { list, sum: list.reduce((s, v): Vec => [s[0] + v[0], s[1] + v[1]], [0, 0] as Vec) }
}
export function complexSolved(p: ComplexSetup, z: Vec, set: Record<string, number>) {
  const g = p.goal
  if (!g) return false
  if (g.cancel) return size(spokes(p.n ?? 8, set.k ?? 0).sum) < 0.01
  const got = p.mode === 'power' ? powers(zAt(p, set), p.n ?? 8).at(-1)! : product(z, p.w ?? [1, 0])
  return !!g.at && near(got[0], g.at[0], 0.03) && near(got[1], g.at[1], 0.03)
}
export function complexGoal(p: ComplexSetup): Verdict {
  if (p.sliders?.length) return judge(p.sliders, (set) => complexSolved(p, zAt(p, set), set))
  if (complexSolved(p, p.z ?? [1, 0], {})) return 'solved at the start'
  const [r, snap] = [p.r ?? 5, p.snap ?? 0.5]
  const n = Math.round(r / snap)
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (complexSolved(p, [i * snap, j * snap], {})) return 'open'
  return 'impossible'
}

/* A crowd that moves between places. Column j says where those at place j go. */
export interface ChainSetup {
  p: Matrix
  start: number[]
  /** Two places only: leave0 and leave1, in percent, and first: how many start at the first place. */
  sliders?: Dial[]
  goal?: { text: string; ends: number[]; by?: number }
}
export const chainMat = (c: ChainSetup, set: Record<string, number>): Matrix => {
  const [a, b] = [(set.leave0 ?? 100 * (c.p[1]?.[0] ?? 0)) / 100, (set.leave1 ?? 100 * (c.p[0]?.[1] ?? 0)) / 100]
  return c.sliders?.length ? [[1 - a, b], [a, 1 - b]] : c.p
}
export const chainStart = (c: ChainSetup, set: Record<string, number>) => ('first' in set ? [set.first, c.start[0] + c.start[1] - set.first] : c.start)
export const crowd = (p: Matrix, start: number[], n: number) => {
  let u = start
  for (let k = 0; k < n; k++) u = p.map((row) => row.reduce((s, x, j) => s + x * u[j], 0))
  return u
}
/** Where it ends, or null if it never comes to rest. */
export function rest(p: Matrix, start: number[]): number[] | null {
  const [a, b] = [crowd(p, start, 4000), crowd(p, start, 4001)]
  return a.every((x, i) => near(x, b[i], 1e-6 * start.reduce((s, y) => s + y, 0))) ? a : null
}
export const chainSolved = (c: ChainSetup, set: Record<string, number>) => {
  const end = rest(chainMat(c, set), chainStart(c, set))
  return !!c.goal && !!end && end.every((x, i) => near(x, c.goal!.ends[i], c.goal!.by ?? 0.5))
}
export const chainGoal = (c: ChainSetup) => judge(c.sliders ?? [], (set) => chainSolved(c, set))

/* Energy: ax² + 2bxy + cy². */
export interface EnergySetup {
  a: number
  b: number
  c: number
  /** Named a, b, c, or l1, l2 and angle for the two stretches and the tilt. */
  sliders?: Dial[]
  /** A point to drag; its height is shown. */
  p?: Vec
  r?: number
  goal?: { text: string; kind?: Landscape; ring?: { a: number; b: number; c: number }; below?: boolean }
}
export type Landscape = 'bowl' | 'dome' | 'saddle' | 'valley'
export function energyAt(p: EnergySetup, set: Record<string, number>): { a: number; b: number; c: number } {
  if (!('l1' in set)) return { a: set.a ?? p.a, b: set.b ?? p.b, c: set.c ?? p.c }
  const [x, y] = ray(set.angle ?? 0)
  const l2 = set.l2 ?? 1
  return { a: set.l1 * x * x + l2 * y * y, b: (set.l1 - l2) * x * y, c: set.l1 * y * y + l2 * x * x }
}
export const symmetric = ({ a, b, c }: { a: number; b: number; c: number }): Mat => [[a, b], [b, c]]
export function landscape(q: { a: number; b: number; c: number }): Landscape {
  const [p, s] = values(symmetric(q)).map((v) => (near(v.re, 0, 1e-6) ? 0 : v.re))
  if (p === 0 || s === 0) return 'valley'
  return p > 0 && s > 0 ? 'bowl' : p < 0 && s < 0 ? 'dome' : 'saddle'
}
export const height = (q: { a: number; b: number; c: number }, [x, y]: Vec) => q.a * x * x + 2 * q.b * x * y + q.c * y * y
export const energySolved = (p: EnergySetup, set: Record<string, number>, at = p.p) => {
  const q = energyAt(p, set)
  const { kind, ring, below } = p.goal ?? {}
  return !!p.goal && (!below || (!!at && height(q, at) < -1e-9)) && (!kind || landscape(q) === kind) && (!ring || (['a', 'b', 'c'] as const).every((k) => near(q[k], ring[k], 0.03 * Math.max(1, Math.abs(ring.a), Math.abs(ring.c)))))
}
export const energyGoal = (p: EnergySetup): Verdict => {
  if (!p.goal?.below) return judge(p.sliders ?? [], (set) => energySolved(p, set))
  if (energySolved(p, {})) return 'solved at the start'
  return ['saddle', 'dome'].includes(landscape(p)) ? 'open' : 'impossible'
}

/* Singular values. */
/** Eigenvalues (largest first) and eigenvectors (as columns) of a symmetric matrix, by Jacobi’s turns. */
export function symmetricEigen(s: Matrix): { values: number[]; vectors: Matrix } {
  const n = s.length
  const a = s.map((row) => [...row])
  const v: Matrix = a.map((_, i) => a.map((_, j) => +(i === j)))
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        off += a[p][q] ** 2
        if (Math.abs(a[p][q]) < 1e-14) continue
        const t = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p])
        const [c, d] = [Math.cos(t), Math.sin(t)]
        for (let k = 0; k < n; k++) [a[k][p], a[k][q]] = [c * a[k][p] - d * a[k][q], d * a[k][p] + c * a[k][q]]
        for (let k = 0; k < n; k++) [a[p][k], a[q][k]] = [c * a[p][k] - d * a[q][k], d * a[p][k] + c * a[q][k]]
        for (let k = 0; k < n; k++) [v[k][p], v[k][q]] = [c * v[k][p] - d * v[k][q], d * v[k][p] + c * v[k][q]]
      }
    if (off < 1e-22) break
  }
  const order = a.map((_, i) => i).sort((i, j) => a[j][j] - a[i][i])
  return { values: order.map((i) => a[i][i]), vectors: v.map((row) => order.map((i) => row[i])) }
}
/** A = Σ s_k u_k v_kᵀ, largest first. u and v are lists of arrows. */
export function svd(a: Matrix): { u: number[][]; s: number[]; v: number[][] } {
  const e = symmetricEigen(mul(flip(a), a))
  const v = flip(e.vectors)
  const s = e.values.map((x) => Math.sqrt(Math.max(0, x)))
  const keep = s.map((_, i) => i).filter((i) => s[i] > 1e-6 * (s[0] || 1))
  return { s: keep.map((i) => s[i]), v: keep.map((i) => v[i]), u: keep.map((i) => a.map((row) => row.reduce((t, x, j) => t + x * v[i][j], 0) / s[i])) }
}
export const rebuild = (d: ReturnType<typeof svd>, k: number): Matrix => d.u[0].map((_, i) => d.v[0].map((_, j) => d.s.slice(0, k).reduce((t, s, n) => t + s * d.u[n][i] * d.v[n][j], 0)))
/** How much of the sum of all squares the first k pieces hold. */
export const held = (s: number[], k: number) => s.slice(0, k).reduce((t, x) => t + x * x, 0) / s.reduce((t, x) => t + x * x, 0)

export interface SvdSetup {
  m: Mat
  /** pair: turn a square pair until its images are square too. steps: turn, stretch, turn. cloud: turn a line until the points lie closest to it. */
  mode: 'pair' | 'steps' | 'cloud'
  points?: Vec[]
  start?: number
  r?: number
  goal?: { text: string }
}
/** The direction in the circle that A stretches most, from 0 to 180 degrees; the other one is square to it. */
export function best(m: Mat): { angle: number; s: [number, number]; to: number } {
  const [[a, b], [c, d]] = m
  const angle = (((0.5 * Math.atan2(2 * (a * b + c * d), a * a + c * c - b * b - d * d)) / RAD) % 180 + 180) % 180
  const [p, q] = [apply(m, ray(angle)), apply(m, ray(angle + 90))]
  return { angle, s: [size(p), size(q)], to: Math.atan2(p[1], p[0]) / RAD }
}
export function pairAt(m: Mat, degrees: number) {
  const b = best(m).angle
  const d = (((degrees - b) % 90) + 135) % 90 - 45
  const at = Math.abs(d) <= 1.01 ? degrees - d : degrees
  const [x, y] = [ray(at), ray(at + 90)]
  const [ax, ay] = [apply(m, x), apply(m, y)]
  return { x, y, ax, ay, square: near(dot(ax, ay), 0, 1e-6 * (1 + size(ax) * size(ay))) }
}
/** The squares of the points’ distances, split along and across a line through 0; and the best line. */
export function cloudAt(points: Vec[], degrees: number) {
  const u = ray(degrees)
  const all = points.reduce((t, p) => t + dot(p, p), 0)
  const along = points.reduce((t, p) => t + dot(p, u) ** 2, 0)
  const sum = (f: (p: Vec) => number) => points.reduce((t, p) => t + f(p), 0)
  const angle = (((0.5 * Math.atan2(2 * sum((p) => p[0] * p[1]), sum((p) => p[0] ** 2 - p[1] ** 2))) / RAD) % 180 + 180) % 180
  return { along, across: all - along, angle, hit: apart(angle, degrees) <= 1.01 }
}
export const svdSolved = (p: SvdSetup, degrees: number) => (p.mode === 'cloud' ? cloudAt(p.points ?? [], degrees).hit : p.mode === 'pair' && pairAt(p.m, degrees).square)
export const svdGoal = (p: SvdSetup): Verdict => (svdSolved(p, p.start ?? 0) ? 'solved at the start' : 'open')
/** Where the matrix is on its way: 0 at rest, 1 turned, 2 stretched, 3 turned again. */
export function onTheWay(m: Mat, t: number): Mat {
  const b = best(m)
  const flips = m[0][0] * m[1][1] - m[0][1] * m[1][0] < 0
  const first = turn(-b.angle * Math.min(1, t))
  const k = Math.max(0, Math.min(1, t - 1))
  const stretch: Mat = [[1 + (b.s[0] - 1) * k, 0], [0, 1 + ((flips ? -1 : 1) * b.s[1] - 1) * k]]
  return times(turn(b.to * Math.max(0, Math.min(1, t - 2))), times(stretch, first))
}

export interface PixelsSetup {
  /** Rows of digits: 0 is black, 9 is white. */
  picture: string[]
  /** Solved with the fewest pieces that hold this share. */
  goal?: { text: string; hold: number }
}
export const pixels = (p: PixelsSetup): Matrix => p.picture.map((row) => [...row].map(Number))
export const fewest = (s: number[], hold: number) => s.findIndex((_, i) => held(s, i + 1) >= hold - 1e-9) + 1
export const pixelsGoal = (p: PixelsSetup): Verdict => {
  if (new Set(p.picture.map((r) => r.length)).size !== 1 || p.picture.some((r) => /\D/.test(r))) return 'impossible'
  const k = fewest(svd(pixels(p)).s, p.goal?.hold ?? 1)
  return k <= 1 ? 'solved at the start' : 'open'
}
