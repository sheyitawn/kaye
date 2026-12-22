/* Solving Ax = b: elimination one tap at a time, the four spaces, and pipes that must balance. */
import { flip, mul, type Matrix } from './matrix'

const EPS = 1e-9
const zero = (x: number) => Math.abs(x) < EPS
const clean = (x: number) => (Math.abs(x - Math.round(x)) < EPS ? Math.round(x) + 0 : x)
/** The column of a row's first number that isn't zero, or -1 for a row of zeros. */
export const lead = (row: number[], width = row.length) => row.slice(0, width).findIndex((x) => !zero(x))

export type Move = { kind: 'subtract'; row: number; from: number; times: number } | { kind: 'swap'; row: number; from: number } | { kind: 'divide'; row: number; by: number }
export const doMove = (m: Matrix, s: Move): Matrix =>
  s.kind === 'subtract'
    ? m.map((r, i) => (i === s.row ? r.map((x, k) => clean(x - s.times * m[s.from][k])) : r))
    : s.kind === 'swap'
      ? m.map((r, i) => (i === s.row ? m[s.from] : i === s.from ? m[s.row] : r))
      : m.map((r, i) => (i === s.row ? r.map((x) => clean(x / s.by)) : r))

export interface EliminateSetup {
  a: Matrix
  /** How many columns belong to the unknowns. The rest stand to the right of the bar. */
  width?: number
  /** Stop at a staircase, or go on until the pivots are 1 with zeros above them too. */
  to?: 'stairs' | 'reduced'
}
const wide = (p: EliminateSetup) => p.width ?? p.a[0].length

/** What a tap on row i, column j does: a move, or a reason why not. */
export function tapped(p: EliminateSetup, m: Matrix, i: number, j: number): Move | string {
  const w = wide(p)
  if (j >= w) return 'That side only follows along. Tap a number left of the bar.'
  if (zero(m[i][j])) return 'That one is zero already.'
  const at = m.map((r) => lead(r, w))
  if (at[i] < j) {
    const over = p.to === 'reduced' ? at.findIndex((l, k) => k !== i && l === j) : -1
    if (over >= 0 && stairs(m, w)) return { kind: 'subtract', row: i, from: over, times: m[i][j] / m[over][j] }
    if (over >= 0) return 'First make the staircase, from the left column to the right. Then clear upwards.'
    const pivot = i === 0 || at.slice(0, i).every((l) => l >= 0 && l < at[i])
    return pivot ? 'This one may stay: no row starts in its column.' : `Column ${at[i] + 1} comes first. Clear it later, and it would fill this one in again.`
  }
  // j is where row i starts.
  const above = at.findIndex((l, k) => k < i && l === j)
  if (above >= 0) return { kind: 'subtract', row: i, from: above, times: m[i][j] / m[above][j] }
  if (p.to === 'reduced' && stairs(m, w) && !zero(m[i][j] - 1)) return { kind: 'divide', row: i, by: m[i][j] }
  return at.some((l, k) => k > i && l === j) ? 'That’s the pivot. Tap a number below it.' : at.some((l, k) => k < i && (l > j || l < 0)) ? 'This row starts further left than one above it. Swap the two first.' : 'That’s a pivot. It stays.'
}
/** Two rows that stand in the wrong order, if any: the upper one starts further right. */
export function swapNeeded(p: EliminateSetup, m: Matrix): Move | null {
  const at = m.map((r) => lead(r, wide(p)))
  for (let i = 0; i < m.length; i++) {
    const start = (k: number) => (at[k] < 0 ? Infinity : at[k])
    let best = i
    for (let k = i + 1; k < m.length; k++) if (start(k) < start(best)) best = k
    if (best !== i) return { kind: 'swap', row: i, from: best }
    if (at.slice(i + 1).some((l) => l === at[i] && l >= 0)) return null
  }
  return null
}
export const stairs = (m: Matrix, w: number) => {
  const at = m.map((r) => lead(r, w))
  return at.every((l, i) => i === 0 || (l < 0 ? true : at[i - 1] >= 0 && l > at[i - 1]))
}
export const finished = (p: EliminateSetup, m: Matrix) => {
  const w = wide(p)
  if (!stairs(m, w)) return false
  return p.to !== 'reduced' || m.every((r, i) => { const l = lead(r, w); return l < 0 || (zero(r[l] - 1) && m.every((o, k) => k === i || zero(o[l]))) })
}
/** Plays an elimination to its end, as a careful person would. Null if it gets stuck. */
export function playOut(p: EliminateSetup): { m: Matrix; moves: Move[] } | null {
  let m = p.a
  const moves: Move[] = []
  for (let n = 0; n < 60; n++) {
    if (finished(p, m)) return { m, moves }
    const w = wide(p)
    let next: Move | null = swapNeeded(p, m)
    for (let j = 0; j < w && !next; j++) for (let i = m.length - 1; i >= 0 && !next; i--) {
      if (zero(m[i][j])) continue
      const t = tapped(p, m, i, j)
      if (typeof t !== 'string') next = t
    }
    if (!next) return null
    moves.push(next)
    m = doMove(m, next)
  }
  return null
}

export const reduced = (a: Matrix) => playOut({ a, to: 'reduced' })!.m
export const rank = (a: Matrix) => reduced(a).filter((r) => lead(r) >= 0).length
export const pivotColumns = (a: Matrix) => reduced(a).map((r) => lead(r)).filter((l) => l >= 0)
/** One vector per free column: that unknown is 1, the other free ones are 0. */
export function specialSolutions(a: Matrix): number[][] {
  const r = reduced(a), pivots = pivotColumns(a), n = a[0].length
  return Array.from({ length: n }, (_, j) => j).filter((j) => !pivots.includes(j)).map((j) => Array.from({ length: n }, (_, k) => (k === j ? 1 : pivots.includes(k) ? clean(-r[pivots.indexOf(k)][j]) : 0)))
}
/** What a finished staircase says about the solutions. */
export function verdict(m: Matrix, w: number): 'one' | 'none' | 'many' {
  if (m.some((r) => lead(r, w) < 0 && r.slice(w).some((x) => !zero(x)))) return 'none'
  return m.filter((r) => lead(r, w) >= 0).length === w ? 'one' : 'many'
}
/** Solves a square system, or null if there isn't exactly one answer. */
export function solve(a: Matrix, b: number[]): number[] | null {
  const n = a[0].length
  const end = playOut({ a: a.map((r, i) => [...r, b[i]]), width: n, to: 'reduced' })
  return end && verdict(end.m, n) === 'one' ? end.m.slice(0, n).map((r) => r[n]) : null
}
export const determinant = (a: Matrix): number => (a.length === 1 ? a[0][0] : a[0].reduce((s, x, j) => s + (j % 2 ? -1 : 1) * x * determinant(minor(a, 0, j)), 0))
export const minor = (a: Matrix, i: number, j: number) => a.filter((_, r) => r !== i).map((r) => r.filter((_, k) => k !== j))
/** How much a 2 by 2 matrix can stretch the longest and the shortest direction. */
export function stretches(a: Matrix): [number, number] {
  const s = mul(flip(a), a)
  const mid = (s[0][0] + s[1][1]) / 2
  const off = Math.hypot((s[0][0] - s[1][1]) / 2, s[0][1])
  return [Math.sqrt(mid + off), Math.sqrt(Math.max(0, mid - off))]
}
export const condition = (a: Matrix) => { const [most, least] = stretches(a); return least < 1e-9 ? Infinity : most / least }

/** A simple fraction if there is one, otherwise two decimals. */
export function fraction(x: number): string {
  const sign = x < -EPS ? '−' : ''
  const v = Math.abs(x)
  for (let d = 1; d <= 30; d++) if (Math.abs(v * d - Math.round(v * d)) < 1e-7) return `${sign}${Math.round(v * d)}${d > 1 ? `/${d}` : ''}`
  return `${sign}${v.toFixed(2)}`
}

/* The four spaces, by their sizes. */
export interface FourSetup {
  m: number
  n: number
  r: number
  goal?: { text: string; every?: boolean; only?: boolean }
}
/** "every": each b has an answer (r = m). "only": never more than one answer (r = n). */
export const fourSays = (m: number, n: number, r: number) => ({ every: r === m, only: r === n })
export const fourSolved = (goal: { every?: boolean; only?: boolean }, m: number, n: number, r: number) => {
  const s = fourSays(m, n, r)
  return (goal.every === undefined || goal.every === s.every) && (goal.only === undefined || goal.only === s.only)
}

/* A network: pressures at the nodes drive flows along the edges, and at each node the flows must balance. */
export interface NetworkSetup {
  /** x and y in percent of the picture; feed is what is pumped in there (minus: taken out). */
  nodes: { name: string; x: number; y: number; feed?: number; value?: number; fixed?: boolean }[]
  /** c is how easily it flows. */
  edges: { from: number; to: number; c?: number; flow?: number }[]
  /** Set pressures and let them drive the flow, or set the flows themselves. */
  mode: 'pressure' | 'flow'
  /** "n1" is the pressure at node 1, "e2" the flow along edge 2 (counted from 0). */
  sliders: { param: string; min: number; max: number; step: number; value: number }[]
}
export function networkState(p: NetworkSetup, set: Record<string, number>) {
  const height = p.nodes.map((n, i) => set[`n${i}`] ?? n.value ?? 0)
  const flow = p.edges.map((e, i) => (p.mode === 'flow' ? (set[`e${i}`] ?? e.flow ?? 0) : (e.c ?? 1) * (height[e.from] - height[e.to])))
  const left = p.nodes.map((n, i) => clean((n.feed ?? 0) + p.edges.reduce((s, e, k) => s + (e.to === i ? flow[k] : 0) - (e.from === i ? flow[k] : 0), 0)))
  return { height, flow, left, solved: left.every((x, i) => p.nodes[i].fixed || Math.abs(x) < 0.02) }
}
/** Every setting of a list of sliders. */
export const settings = (sl: { param: string; min: number; max: number; step: number }[]) =>
  sl.reduce<Record<string, number>[]>((all, s) => all.flatMap((a) => Array.from({ length: Math.round((s.max - s.min) / s.step) + 1 }, (_, i) => ({ ...a, [s.param]: s.min + i * s.step }))), [{}])
export function networkGoal(p: NetworkSetup): 'open' | 'solved at the start' | 'impossible' {
  if (networkState(p, Object.fromEntries(p.sliders.map((s) => [s.param, s.value]))).solved) return 'solved at the start'
  return settings(p.sliders).some((a) => networkState(p, a).solved) ? 'open' : 'impossible'
}

/* Two equations with two unknowns. */
export interface SystemSetup {
  a: Matrix
  b: number[]
  sliders?: { param: string; min: number; max: number; step: number; value: number }[]
  goal?: { text?: string; at?: number[]; kind?: 'none' | 'many' | 'one' }
}
/** Sliders are named a11, a12, a21, a22, b1 and b2. */
export const systemAt = (p: SystemSetup, set: Record<string, number>) => ({ a: p.a.map((r, i) => r.map((x, j) => set[`a${i + 1}${j + 1}`] ?? x)), b: p.b.map((x, i) => set[`b${i + 1}`] ?? x) })
export function systemKind(a: Matrix, b: number[]): 'one' | 'none' | 'many' {
  if (Math.abs(determinant(a)) > 1e-6) return 'one'
  return verdict(playOut({ a: a.map((r, i) => [...r, b[i]]), width: 2 })!.m, 2)
}
export function systemSolved(p: SystemSetup, set: Record<string, number>) {
  const { a, b } = systemAt(p, set), g = p.goal
  if (!g) return false
  const x = solve(a, b)
  return (!g.kind || systemKind(a, b) === g.kind) && (!g.at || (!!x && g.at.every((v, i) => Math.abs(v - x[i]) < 0.02)))
}
export function systemGoal(p: SystemSetup): 'open' | 'solved at the start' | 'impossible' {
  const sl = p.sliders ?? []
  if (systemSolved(p, Object.fromEntries(sl.map((s) => [s.param, s.value])))) return 'solved at the start'
  return settings(sl).some((a) => systemSolved(p, a)) ? 'open' : 'impossible'
}

/* A 2 by 2 matrix as a machine: what goes in, what comes out. */
type Pair = [number, number]
export interface InOutSetup {
  m: [Pair, Pair]
  x?: Pair
  r?: number
  rOut?: number
  snap?: number
  /** Reach b, with this many different inputs. */
  goal?: { text: string; b: Pair; count?: number; done?: string }
}
const unit = (v: number[]): Pair | null => { const l = Math.hypot(v[0], v[1]); return l < EPS ? null : [v[0] / l, v[1] / l] }
/** The lines of a matrix of rank one: thrown away, along the rows, and reached. Null where there is no such line. */
export function inOutLines(m: Matrix): { nullDir: Pair | null; rowDir: Pair | null; colDir: Pair | null } {
  if (rank(m) !== 1) return { nullDir: null, rowDir: null, colDir: null }
  const row = unit(m[0]) ?? unit(m[1])!
  return { nullDir: [-row[1], row[0]], rowDir: row, colDir: unit([m[0][0], m[1][0]]) ?? unit([m[0][1], m[1][1]]) }
}
export const inOutSolved = (goal: { b: Pair }, m: Matrix, x: Pair) => mul(m, [[x[0]], [x[1]]]).every(([v], i) => Math.abs(v - goal.b[i]) < 0.02)
export function inOutGoal(p: InOutSetup): 'open' | 'solved at the start' | 'impossible' {
  const goal = p.goal!, r = p.r ?? 5, snap = p.snap ?? 1, n = Math.floor(r / snap + 1e-9)
  if (inOutSolved(goal, p.m, p.x ?? [2, 1])) return 'solved at the start'
  const spots = Array.from({ length: 2 * n + 1 }, (_, i) => (i - n) * snap)
  return spots.flatMap((x) => spots.filter((y) => inOutSolved(goal, p.m, [x, y]))).length >= (goal.count ?? 1) ? 'open' : 'impossible'
}
export function fourGoal(p: FourSetup): 'open' | 'solved at the start' | 'impossible' {
  if (fourSolved(p.goal!, p.m, p.n, p.r)) return 'solved at the start'
  const sizes = [1, 2, 3, 4, 5, 6]
  return sizes.some((m) => sizes.some((n) => Array.from({ length: Math.min(m, n) + 1 }, (_, r) => r).some((r) => fourSolved(p.goal!, m, n, r)))) ? 'open' : 'impossible'
}
