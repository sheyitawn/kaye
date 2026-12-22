/*
 * The nearest answer: shadows, least squares, weighing measurements, right angles. Used by the
 * pictures of maths unit 3 and tested on its own, so the lessons can be checked against it.
 */
import { flip, mul, type Matrix } from './matrix'
import { add, apply, columns, dot, scale, shadow, size, sub, turn, type Vec } from './plane'
import { settings, solve } from './solve'

export interface Dial { param: string; label: string; unit?: string; min: number; max: number; step: number; value: number }
export type Verdict = 'open' | 'solved at the start' | 'impossible'
const near = (a: number, b: number, by = 0.02) => Math.abs(a - b) <= by
const starts = (sl: Dial[]) => Object.fromEntries(sl.map((s) => [s.param, s.value]))
const judge = (sl: Dial[], solved: (set: Record<string, number>) => boolean): Verdict => (solved(starts(sl)) ? 'solved at the start' : settings(sl).some(solved) ? 'open' : 'impossible')
const spots = (r: number, snap: number) => {
  const n = Math.round(r / snap)
  const line = Array.from({ length: 2 * n + 1 }, (_, i) => (i - n) * snap)
  return line.flatMap((x) => line.map((y): Vec => [x, y]))
}

/* Least squares. */
export const SHAPES = { one: () => 1, t: (t: number) => t, t2: (t: number) => t * t }
export type Shape = keyof typeof SHAPES
/** The x that brings Ax nearest to b. With `trust`, some rows count more than others (one over their variance). */
export function leastSquares(a: Matrix, b: number[], trust: number[] = b.map(() => 1)): number[] | null {
  const at = flip(a).map((row) => row.map((x, i) => x * trust[i]))
  return solve(mul(at, a), at.map((row) => row.reduce((s, x, i) => s + x * b[i], 0)))
}
export interface FitSetup {
  points: Vec[]
  /** The columns: a constant, t, t squared. */
  shapes: Shape[]
  /** Named c0, c1, c2. Without them the best curve is drawn. */
  sliders?: Dial[]
  trust?: number[]
  goal?: { text: string; within?: number }
}
export function fitAt(p: FitSetup, set: Record<string, number>, points = p.points) {
  const a = points.map(([t]) => p.shapes.map((s) => SHAPES[s](t)))
  const b = points.map((q) => q[1])
  const w = p.trust ?? b.map(() => 1)
  const best = leastSquares(a, b, w) ?? p.shapes.map(() => 0)
  const now = p.shapes.map((_, j) => set[`c${j}`] ?? best[j])
  const off = (c: number[]) => b.map((y, i) => y - a[i].reduce((s, x, j) => s + x * c[j], 0))
  const cost = (c: number[]) => off(c).reduce((s, e, i) => s + w[i] * e * e, 0)
  const errors = off(now)
  return { now, best, errors, cost: cost(now), least: cost(best), along: p.shapes.map((_, j) => errors.reduce((s, e, i) => s + w[i] * e * a[i][j], 0)) }
}
export const curve = (shapes: Shape[], c: number[], t: number) => shapes.reduce((s, name, j) => s + c[j] * SHAPES[name](t), 0)
export const fitSolved = (p: FitSetup, set: Record<string, number>, points = p.points) => {
  const f = fitAt(p, set, points)
  return !!p.goal && f.cost <= f.least * (p.goal.within ?? 1.02) + 1e-9
}
export const fitGoal = (p: FitSetup) => judge(p.sliders ?? [], (set) => fitSolved(p, set))
export const median = (list: number[]) => {
  const s = [...list].sort((a, b) => a - b)
  return (s[Math.floor((s.length - 1) / 2)] + s[Math.ceil((s.length - 1) / 2)]) / 2
}

/* The shadow of b on the line through a. */
export interface ShadowSetup {
  a: Vec
  b: Vec
  /** Walk along the line by hand: "x" times a. */
  slider?: Dial
  drag?: ('a' | 'b')[]
  /** Draw the mirror image of b as well. */
  mirror?: boolean
  r?: number
  snap?: number
  goal?: { text: string; near?: boolean; p?: Vec; square?: boolean; mirror?: Vec }
}
export function shadowAt(a: Vec, b: Vec, x?: number) {
  const p = x === undefined ? shadow(b, a) : scale(x, a)
  return { p, e: sub(b, p), mirror: sub(scale(2, p), b) }
}
export function shadowSolved(p: ShadowSetup, a: Vec, b: Vec, x?: number) {
  const s = shadowAt(a, b, x)
  const g = p.goal
  const at = (v: Vec, w: Vec) => near(v[0], w[0]) && near(v[1], w[1])
  return !!g && size(a) > 0 && size(b) > 0 && (!g.near || near(dot(s.e, a), 0)) && (!g.p || at(s.p, g.p)) && (!g.square || near(dot(a, b), 0)) && (!g.mirror || at(s.mirror, g.mirror))
}
export function shadowGoal(p: ShadowSetup): Verdict {
  if (p.slider) return judge([p.slider], (set) => shadowSolved(p, p.a, p.b, set.x))
  if (shadowSolved(p, p.a, p.b)) return 'solved at the start'
  const all = spots(p.r ?? 5, p.snap ?? 0.5)
  const can = p.drag ?? ['b']
  return all.some((q) => (can.includes('b') && shadowSolved(p, p.a, q)) || (can.includes('a') && shadowSolved(p, q, p.b))) ? 'open' : 'impossible'
}

/* Several measurements of one thing, some better than others. s is the typical error of each. */
export interface FuseSetup {
  b: number[]
  s: number[]
  /** Named b0, s0, b1, s1… */
  sliders?: Dial[]
  /** Take the measurements one at a time. */
  stream?: boolean
  goal?: { text: string; at?: number; spread?: number }
}
export function fuse(b: number[], s: number[]) {
  const w = s.map((x) => 1 / (x * x))
  const all = w.reduce((x, y) => x + y, 0)
  return { x: b.reduce((sum, v, i) => sum + v * w[i], 0) / all, spread: 1 / Math.sqrt(all), share: w.map((v) => v / all) }
}
export const fuseAt = (p: FuseSetup, set: Record<string, number>, count = p.b.length) => fuse(p.b.slice(0, count).map((x, i) => set[`b${i}`] ?? x), p.s.slice(0, count).map((x, i) => set[`s${i}`] ?? x))
export const fuseSolved = (p: FuseSetup, set: Record<string, number>) => {
  const f = fuseAt(p, set)
  return !!p.goal && (p.goal.at === undefined || near(f.x, p.goal.at, 0.03)) && (p.goal.spread === undefined || f.spread <= p.goal.spread + 1e-9)
}
export const fuseGoal = (p: FuseSetup) => judge(p.sliders ?? [], (set) => fuseSolved(p, set))

/** Two arrows made square and one long: a = r11 q1, b = r12 q1 + r22 q2. */
export function gram(a: Vec, b: Vec) {
  const r11 = size(a)
  const q1 = scale(1 / r11, a)
  const r12 = dot(q1, b)
  const rest = sub(b, scale(r12, q1))
  const r22 = size(rest)
  return { q1, r11, r12, rest, r22, q2: r22 > 1e-9 ? scale(1 / r22, rest) : ([0, 0] as Vec) }
}

/* The same point, seen in other axes. */
export interface AxesSetup {
  b1: Vec
  b2: Vec
  p: Vec
  /** Turns both axes: "angle" in degrees. */
  slider?: Dial
  drag?: ('b1' | 'b2' | 'p')[]
  r?: number
  snap?: number
  goal?: { text: string; at?: Vec; p?: Vec; by?: number }
}
export const turned = (v: Vec, degrees = 0) => apply(turn(degrees), v)
export function coordinates(b1: Vec, b2: Vec, p: Vec): Vec | null {
  const m = columns(b1, b2)
  return solve(m, p) as Vec | null
}
export function axesSolved(p: AxesSetup, b1: Vec, b2: Vec, at: Vec) {
  const c = coordinates(b1, b2, at)
  const by = p.goal?.by ?? 0.02
  const same = (v: Vec, w: Vec) => near(v[0], w[0], by) && near(v[1], w[1], by)
  return !!p.goal && !!c && (!p.goal.at || same(c, p.goal.at)) && (!p.goal.p || same(at, p.goal.p))
}
export function axesGoal(p: AxesSetup): Verdict {
  if (p.slider) return judge([p.slider], (set) => axesSolved(p, turned(p.b1, set.angle), turned(p.b2, set.angle), p.p))
  if (axesSolved(p, p.b1, p.b2, p.p)) return 'solved at the start'
  const all = spots(p.r ?? 5, p.snap ?? 1)
  const can = p.drag ?? ['p']
  return all.some((q) => (can.includes('p') && axesSolved(p, p.b1, p.b2, q)) || (can.includes('b1') && axesSolved(p, q, p.b2, p.p)) || (can.includes('b2') && axesSolved(p, p.b1, q, p.p))) ? 'open' : 'impossible'
}

/* Waves as arrows: how much of one wave is in another. */
export interface Part { k: number; a: number; cos?: boolean }
export interface OverlapSetup {
  parts: Part[]
  /** The fastest probe. */
  most: number
  /** Offer cosines as well as sines. */
  both?: boolean
  goal: { text: string }
}
export const wave = (parts: Part[], x: number) => parts.reduce((s, p) => s + p.a * (p.cos ? Math.cos : Math.sin)(p.k * x), 0)
/** Twice the average of the product over one round: the amount of that wave. */
export function amount(parts: Part[], k: number, cos = false) {
  const n = 240
  let sum = 0
  for (let i = 0; i < n; i++) {
    const x = (2 * Math.PI * i) / n
    sum += wave(parts, x) * (cos ? Math.cos : Math.sin)(k * x)
  }
  return (2 * sum) / n
}

/* The best point under limits a·x + b·y ≤ c. */
export interface CornersSetup {
  limits: [number, number, number][]
  worth: Vec
  start: Vec
  r?: number
  snap?: number
  goal: { text: string }
}
export const allowed = (p: CornersSetup, q: Vec) => p.limits.every(([a, b, c]) => a * q[0] + b * q[1] <= c + 1e-9)
/** The corners of the allowed piece, in order round it. */
export function corners(p: CornersSetup): Vec[] {
  const out: Vec[] = []
  p.limits.forEach(([a, b, c], i) =>
    p.limits.slice(i + 1).forEach(([d, e, f]) => {
      const q = solve([[a, b], [d, e]], [c, f]) as Vec | null
      if (q && allowed(p, q) && !out.some((o) => near(o[0], q[0], 1e-6) && near(o[1], q[1], 1e-6))) out.push(q)
    }),
  )
  const mid = scale(1 / Math.max(1, out.length), out.reduce(add, [0, 0]))
  return out.sort((u, v) => Math.atan2(u[1] - mid[1], u[0] - mid[0]) - Math.atan2(v[1] - mid[1], v[0] - mid[0]))
}
export const topWorth = (p: CornersSetup) => Math.max(...corners(p).map((q) => dot(q, p.worth)))
export const cornersSolved = (p: CornersSetup, q: Vec) => allowed(p, q) && dot(q, p.worth) >= topWorth(p) - 0.02
export const cornersGoal = (p: CornersSetup): Verdict => (cornersSolved(p, p.start) ? 'solved at the start' : spots(p.r ?? 6, p.snap ?? 0.5).some((q) => cornersSolved(p, q)) ? 'open' : 'impossible')
