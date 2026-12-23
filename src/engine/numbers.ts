/* Numbers from chance: the maths behind the pictures of maths unit 7. */
import { choose, fact, type Range } from './chance'
import type { Verdict } from './nearest'

export type Random = () => number
type Set = Record<string, number>
/** A distribution on separate values, smallest first. */
export interface Pmf { at: number[]; p: number[] }

const judge = (start: boolean, reachable: () => boolean): Verdict => (start ? 'solved at the start' : reachable() ? 'open' : 'impossible')
const starts = (sliders: Range[] = []): Set => Object.fromEntries(sliders.map((s) => [s.param, s.value]))
function settings(sliders: Range[] = []): Set[] {
  return sliders.reduce<Set[]>((all, s) => all.flatMap((set) => Array.from({ length: Math.round((s.max - s.min) / s.step) + 1 }, (_, i) => ({ ...set, [s.param]: s.min + i * s.step }))), [{}])
}

/** The good and the others in a pile: counted, or as a share of its size. */
const urn = (s: Set) => { if (s.size === undefined) return [s.w, s.b]; const w = Math.round(s.size * s.part); return [w, s.size - w] }
/* The families. Endless ones are cut off at `to`; what lies beyond is `rest`. */
export const FAMILIES = {
  /** n tries with chance p each. With `mean`, p is mean/n. */
  binomial: { from: () => 0, to: (s: Set) => s.n, p: (k: number, s: Set) => { const p = s.mean === undefined ? s.p : s.mean / s.n; return choose(s.n, k) * p ** k * (1 - p) ** (s.n - k) } },
  /** k good ones among n drawn from w good and b others, without putting back. */
  hyper: { from: (s: Set) => Math.max(0, s.n - urn(s)[1]), to: (s: Set) => Math.min(s.n, urn(s)[0]), p: (k: number, s: Set) => { const [w, b] = urn(s); return (choose(w, k) * choose(b, s.n - k)) / choose(w + b, s.n) } },
  /** Failures before the first success. */
  geometric: { from: () => 0, to: () => Infinity, p: (k: number, s: Set) => s.p * (1 - s.p) ** k },
  /** Tries up to and with the first success. */
  first: { from: () => 1, to: () => Infinity, p: (k: number, s: Set) => s.p * (1 - s.p) ** (k - 1) },
  /** Failures before success number r. */
  negbin: { from: () => 0, to: () => Infinity, p: (k: number, s: Set) => choose(k + s.r - 1, s.r - 1) * s.p ** s.r * (1 - s.p) ** k },
  poisson: { from: () => 0, to: () => Infinity, p: (k: number, s: Set) => (Math.exp(-s.mean) * s.mean ** k) / fact(k) },
  /** The heights of a bell at the whole numbers. Without a variance it scatters like a Poisson. */
  bell: { from: () => 0, to: () => Infinity, p: (k: number, s: Set) => { const v = s.variance ?? s.mean; return Math.exp(-((k - s.mean) ** 2) / (2 * v)) / Math.sqrt(2 * Math.PI * v) } },
  uniform: { from: (s: Set) => s.a, to: (s: Set) => s.b, p: (_: number, s: Set) => 1 / (s.b - s.a + 1) },
}
export type Family = keyof typeof FAMILIES
/** Average and variance by formula, since a picture cuts the endless families off. */
export function momentsOf(kind: Family, s: Set): { mean: number; variance: number } {
  const q = 1 - s.p
  if (kind === 'binomial') { const p = s.mean === undefined ? s.p : s.mean / s.n; return { mean: s.n * p, variance: s.n * p * (1 - p) } }
  if (kind === 'hyper') { const [w, b] = urn(s), N = w + b; return { mean: (s.n * w) / N, variance: N > 1 ? (s.n * w * b * (N - s.n)) / (N * N * (N - 1)) : 0 } }
  if (kind === 'poisson') return { mean: s.mean, variance: s.mean }
  if (kind === 'bell') return { mean: s.mean, variance: s.variance ?? s.mean }
  if (kind === 'uniform') return { mean: (s.a + s.b) / 2, variance: ((s.b - s.a + 1) ** 2 - 1) / 12 }
  const r = kind === 'negbin' ? s.r : 1
  return { mean: kind === 'first' ? 1 / s.p : (r * q) / s.p, variance: (r * q) / s.p ** 2 }
}
export function pmf(kind: Family, s: Set, to = 40): Pmf {
  const f = FAMILIES[kind]
  const [a, b] = [f.from(s), Math.min(f.to(s), to)]
  const at = Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i)
  return { at, p: at.map((k) => f.p(k, s)) }
}
export const meanOf = (d: Pmf) => d.at.reduce((t, x, i) => t + x * d.p[i], 0)
export const varOf = (d: Pmf) => { const m = meanOf(d); return d.at.reduce((t, x, i) => t + (x - m) ** 2 * d.p[i], 0) }
/** The chance of lo to hi, both counted. */
export const between = (d: Pmf, lo: number, hi: number) => d.at.reduce((t, x, i) => t + (x >= lo - 1e-9 && x <= hi + 1e-9 ? d.p[i] : 0), 0)
/** The first value at which at least a share q lies at or below. */
export const quantile = (d: Pmf, q: number) => { let t = 0; for (let i = 0; i < d.at.length; i++) { t += d.p[i]; if (t >= q - 1e-12) return d.at[i] } return Infinity }

/* Bars of a distribution, an event marked on them, or the staircase that adds them up. */
export interface DistSetup {
  kind: Family
  set?: Set
  sliders?: Range[]
  /** Show values up to here. */
  to: number
  view?: 'bars' | 'stairs'
  /** The event marked at the start. */
  start?: [number, number]
  /** Another distribution, drawn as dots. */
  against?: { kind: Family; set?: Set; name: string }
  name?: string
  goal?: { text: string; event?: [number, number]; chance?: [number, number]; quantile?: number; close?: number; spread?: number }
}
export const distOf = (p: DistSetup, set: Set) => pmf(p.kind, { ...p.set, ...set }, p.to)
export const otherOf = (p: DistSetup, set: Set) => (p.against ? pmf(p.against.kind, { ...p.set, ...set, ...p.against.set }, p.to) : undefined)
/** The biggest difference between two bars. */
export const gap = (a: Pmf, b: Pmf) => Math.max(...[...new Set([...a.at, ...b.at])].map((x) => Math.abs(between(a, x, x) - between(b, x, x))))
export function distSolved(p: DistSetup, set: Set, [lo, hi]: [number, number]) {
  const g = p.goal
  if (!g) return false
  const d = distOf(p, set)
  const c = between(d, lo, hi)
  if (g.event && (lo !== g.event[0] || hi !== g.event[1])) return false
  if (g.chance && (c < g.chance[0] - 1e-9 || c > g.chance[1] + 1e-9)) return false
  if (g.quantile !== undefined && Math.floor(hi + 1e-9) !== quantile(d, g.quantile)) return false
  if (g.spread !== undefined && Math.sqrt(momentsOf(p.kind, { ...p.set, ...set }).variance) < g.spread) return false
  return g.close === undefined || gap(d, otherOf(p, set)!) <= g.close
}
export const distStart = (p: DistSetup): [number, number] => p.start ?? [0, p.view === 'stairs' ? 0 : p.to]
export function distGoal(p: DistSetup): Verdict {
  return judge(distSolved(p, starts(p.sliders), distStart(p)), () => settings(p.sliders).some((s) => {
    for (let lo = 0; lo <= p.to; lo++) for (let hi = lo; hi <= p.to; hi++) if (distSolved(p, s, [p.view === 'stairs' ? 0 : lo, hi])) return true
    return false
  }))
}

/* Try it, write down the number, pile them up. */
interface Sampler { run: (r: Random, s: Set) => number; exact?: (s: Set) => Pmf; mean: (s: Set) => number }
const pick = (r: Random, n: number) => Math.floor(r() * n)
const mixed = (r: Random, n: number) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = pick(r, i + 1); [a[i], a[j]] = [a[j], a[i]] } return a }
const twoSided = (n: number): Pmf => ({ at: Array.from({ length: n }, (_, i) => i + 1), p: Array.from({ length: n }, (_, i) => (2 * i + 1) / n ** 2) })
const harmonic = (n: number) => Array.from({ length: n }, (_, i) => 1 / (i + 1)).reduce((a, b) => a + b, 0)
/** Every order of n things, and the number each one gives. */
const overOrders = (n: number, f: (a: number[]) => number): Pmf => {
  const all: number[] = []
  const go = (a: number[], left: number[]) => (left.length ? left.forEach((x, i) => go([...a, x], [...left.slice(0, i), ...left.slice(i + 1)])) : void all.push(f(a)))
  go([], Array.from({ length: n }, (_, i) => i))
  const at = Array.from({ length: n + 1 }, (_, i) => i)
  return { at, p: at.map((k) => all.filter((x) => x === k).length / all.length) }
}
const right = (a: number[]) => a.filter((x, i) => x === i).length
const records = (a: number[]) => { let best = -1; return a.filter((x) => x > best && ((best = x), true)).length }
export const SAMPLERS = {
  hits: { run: (r, s) => Array.from({ length: s.n }, () => r()).filter((x) => x < s.p).length, exact: (s) => pmf('binomial', s, s.n), mean: (s) => s.n * s.p },
  drawn: { run: (r, s) => mixed(r, s.w + s.b).slice(0, s.n).filter((x) => x < s.w).length, exact: (s) => pmf('hyper', s, s.n), mean: (s) => (s.n * s.w) / (s.w + s.b) },
  wait: { run: (r, s) => { let k = 1; while (r() >= s.p) k++; return k }, exact: (s) => pmf('first', s, 60), mean: (s) => 1 / s.p },
  collect: { run: (r, s) => { const seen = new Set<number>(); let k = 0; while (seen.size < s.n) { seen.add(pick(r, s.n)); k++ } return k }, mean: (s) => s.n * harmonic(s.n) },
  matches: { run: (r, s) => right(mixed(r, s.n)), exact: (s) => overOrders(s.n, right), mean: () => 1 },
  records: { run: (r, s) => records(mixed(r, s.n)), exact: (s) => overOrders(s.n, records), mean: (s) => harmonic(s.n) },
  doubling: { run: (r) => { let v = 2; while (r() < 0.5) v *= 2; return v }, mean: () => Infinity },
  /** The bigger of two numbers from 1 to n. */
  higher: { run: (r, s) => Math.max(pick(r, s.n), pick(r, s.n)) + 1, exact: (s) => twoSided(s.n), mean: (s) => meanOf(twoSided(s.n)) },
  /** Bad ones opened before the first good one, none twice. */
  search: { run: (r, s) => mixed(r, s.w + s.b).findIndex((x) => x < s.w), exact: (s) => { const at = Array.from({ length: s.b + 1 }, (_, i) => i), left = (k: number) => choose(s.w + s.b - k, s.w) / choose(s.w + s.b, s.w); return { at, p: at.map((k) => left(k) - (k === s.b ? 0 : left(k + 1))) } }, mean: (s) => s.b / (s.w + 1) },
  /** The place of the last of n values that all come from the same source: 1 is the smallest. */
  rank: { run: (r, s) => mixed(r, s.n)[s.n - 1] + 1, exact: (s) => pmf('uniform', { a: 1, b: s.n }, s.n), mean: (s) => (s.n + 1) / 2 },
  /** Who arrives first, 1, 2 or 3, if each waits without memory at its own rate? */
  race: { run: (r, s) => { const t = [s.a, s.b, s.c].map((x) => -Math.log(1 - r()) / x); return t.indexOf(Math.min(...t)) + 1 }, exact: (s) => ({ at: [1, 2, 3], p: [s.a, s.b, s.c].map((x) => x / (s.a + s.b + s.c)) }), mean: () => NaN },
  /** Tosses until two heads in a row (same: 1), or heads and then tails (same: 0). */
  pattern: { run: (r, s) => { let [k, last] = [0, false]; for (;;) { const now = r() < 0.5; k++; if (last && now === !!s.same) return k; last = now } }, exact: (s) => { const at = Array.from({ length: 60 }, (_, i) => i + 1); const fib = [0, 1]; while (fib.length < 60) fib.push(fib[fib.length - 1] + fib[fib.length - 2]); return { at, p: at.map((k) => (s.same ? fib[k - 1] : k - 1) / 2 ** k) } }, mean: (s) => (s.same ? 6 : 4) },
  empty: { run: (r, s) => { const b = Array(s.n).fill(0); for (let i = 0; i < s.k; i++) b[pick(r, s.n)]++; return b.filter((x) => !x).length }, mean: (s) => s.n * (1 - 1 / s.n) ** s.k },
} satisfies Record<string, Sampler>
export type SamplerName = keyof typeof SAMPLERS
export interface SampleSetup {
  kind: SamplerName
  set?: Set
  /** Pile the results up, or follow their average. */
  show?: 'bars' | 'mean'
  /** Draw what the theory says. */
  truth?: boolean
  to: number
  what: string
  goal?: { text: string; n: number }
}
export const draw = (kind: SamplerName, r: Random, n: number, set: Set = {}) => { const s: Sampler = SAMPLERS[kind]; return Array.from({ length: n }, () => s.run(r, set)) }
export const sampleGoal = (p: SampleSetup): Verdict => judge(!!p.goal && p.goal.n <= 0, () => p.kind in SAMPLERS)

/* Outcomes that get a number written on them, and fall onto piles. */
export interface StackSetup { names: string[]; mass?: number[]; want: number[]; max: number; cols?: number; what: string; goal: { text: string } }
export const piles = (numbers: number[], mass: number[] | undefined, max: number) => Array.from({ length: max + 1 }, (_, v) => numbers.reduce((t, x, i) => t + (x === v ? (mass?.[i] ?? 1 / numbers.length) : 0), 0))
export const stackSolved = (p: StackSetup, numbers: number[]) => numbers.every((x, i) => x === p.want[i])
export const stackGoal = (p: StackSetup): Verdict => judge(stackSolved(p, p.names.map(() => 0)), () => p.want.length === p.names.length && p.want.every((x) => Number.isInteger(x) && x >= 0 && x <= p.max))

/* A plank with weights on it, and one support. */
export interface BalanceSetup { at: number[]; mass: (number | string)[]; from: number; to: number; snap: number; start: number; sliders?: Range[]; unit?: string; goal?: { text: string; mean?: number } }
export const weights = (p: BalanceSetup, set: Set): Pmf => { const m = p.mass.map((x) => (typeof x === 'string' ? set[x] : x)); const all = m.reduce((a, b) => a + b, 0); return { at: p.at, p: m.map((x) => x / all) } }
/** Which way it tips at this support: below 0 to the left. */
export const tips = (d: Pmf, support: number) => { const t = meanOf(d) - support; return Math.abs(t) < 1e-9 ? 0 : t }
export function balanceSolved(p: BalanceSetup, set: Set, support: number) {
  const d = weights(p, set)
  return Math.abs(tips(d, support)) <= p.snap / 2 - 1e-9 && (p.goal?.mean === undefined || Math.abs(support - p.goal.mean) < 1e-9)
}
export const balanceGoal = (p: BalanceSetup): Verdict => judge(balanceSolved(p, starts(p.sliders), p.start), () => settings(p.sliders).some((s) => {
  for (let i = 0; i <= Math.round((p.to - p.from) / p.snap); i++) if (balanceSolved(p, s, p.from + i * p.snap)) return true
  return false
}))

/* A random number that is changed by a rule, bar by bar. */
export const RULES = {
  same: { label: 'X', f: (x: number) => x },
  double: { label: '2X', f: (x: number) => 2 * x },
  shift: { label: 'X + 3', f: (x: number) => x + 3 },
  square: { label: 'X²', f: (x: number) => x * x },
  abs: { label: '|X|', f: (x: number) => Math.abs(x) },
  flip: { label: '4 − X', f: (x: number) => 4 - x },
  cap: { label: 'min(X, 2)', f: (x: number) => Math.min(x, 2) },
  some: { label: '1 if X > 0, else 0', f: (x: number) => (x > 0 ? 1 : 0) },
  off: { label: '(X − 2)²', f: (x: number) => (x - 2) ** 2 },
}
export type RuleName = keyof typeof RULES
export interface CarrySetup { x: Pmf; rules: RuleName[]; from: number; to: number; goal?: { text: string; rule: RuleName } }
/** The distribution of g(X): bars that land on the same value are added. */
export function carry(x: Pmf, rule: RuleName): Pmf {
  const to = new Map<number, number>()
  x.at.forEach((v, i) => { const y = RULES[rule].f(v); to.set(y, (to.get(y) ?? 0) + x.p[i]) })
  const at = [...to.keys()].sort((a, b) => a - b)
  return { at, p: at.map((v) => to.get(v)!) }
}
export const carryGoal = (p: CarrySetup): Verdict => judge(p.goal?.rule === 'same', () => !!p.goal && p.rules.includes(p.goal.rule) && Math.abs(p.x.p.reduce((a, b) => a + b, 0) - 1) < 1e-9)
/** Does everything land inside the picture? */
export const carryFits = (p: CarrySetup) => ['same' as const, ...p.rules].every((r) => carry(p.x, r).at.every((y) => y >= p.from && y <= p.to))

/* Points on a line, and the squares of their distances from the middle. */
export interface SquaresSetup { dots: number[]; min: number; max: number; goal?: { text: string; mean?: number; variance?: number; same?: 'mean' | 'variance' } }
export const spreadOf = (dots: number[]) => { const m = dots.reduce((a, b) => a + b, 0) / dots.length; return { mean: m, variance: dots.reduce((t, x) => t + (x - m) ** 2, 0) / dots.length } }
export function squaresSolved(p: SquaresSetup, dots: number[]) {
  const [g, s] = [p.goal, spreadOf(dots)]
  return !!g && (g.mean === undefined || Math.abs(s.mean - g.mean) < 1e-9) && (g.variance === undefined || Math.abs(s.variance - g.variance) < 1e-9)
}
export const squaresGoal = (p: SquaresSetup): Verdict => judge(squaresSolved(p, p.dots), () => {
  const go = (d: number[], from: number): boolean => { if (d.length === p.dots.length) return squaresSolved(p, d); for (let x = from; x <= p.max; x++) if (go([...d, x], x)) return true; return false }
  return go([], p.min)
})

/* Two random numbers at once: a table of chances, its edges, and one column at a time. */
export interface JointSetup { x: { name: string; at: (number | string)[] }; y: { name: string; at: (number | string)[] }; tables: { name: string; mass: number[][] }[]; goal?: { text: string; table?: number; column?: number } }
export const edges = (m: number[][]) => ({ x: m[0].map((_, j) => m.reduce((t, row) => t + row[j], 0)), y: m.map((row) => row.reduce((a, b) => a + b, 0)) })
/** What Y looks like once X is known: one column, made to add up to 1. */
export const given = (m: number[][], j: number) => { const all = edges(m).x[j]; return m.map((row) => row[j] / all) }
export const unlinked = (m: number[][]) => { const e = edges(m); return m.every((row, i) => row.every((v, j) => Math.abs(v - e.x[j] * e.y[i]) < 1e-9)) }
export const jointSolved = (p: JointSetup, table: number, column?: number) => !!p.goal && (p.goal.table === undefined || p.goal.table === table) && (p.goal.column === undefined || p.goal.column === column)
export const jointGoal = (p: JointSetup): Verdict => judge(jointSolved(p, 0, undefined), () => (p.goal?.table ?? 0) < p.tables.length && (p.goal?.column ?? 0) < p.x.at.length)
/** Every table has its rows and columns, and adds up to 1. */
export const jointSound = (p: JointSetup) => p.tables.every((t) => t.mass.length === p.y.at.length && t.mass.every((r) => r.length === p.x.at.length && r.every((v) => v >= 0)) && Math.abs(t.mass.flat().reduce((a, b) => a + b, 0) - 1) < 1e-9)
