/*
 * Slopes, sums and areas: named curves with their exact slopes and areas, series that hug a curve,
 * landscapes to walk on, slices of a region, sets and a slide rule. Used by the pictures of maths
 * unit 5 and tested on its own.
 */
import type { Verdict } from './nearest'
import type { Vec } from './plane'

export interface Curve {
  f: (x: number) => number
  /** Its slope. */
  d: (x: number) => number
  /** A function whose slope is f: areas come from it. */
  whole: (x: number) => number
}

/** Area by Simpson's rule, for curves whose area has no simple formula. */
export function simpson(f: (x: number) => number, a: number, b: number, n = 200): number {
  const h = (b - a) / n
  let s = f(a) + f(b)
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h)
  return (s * h) / 3
}
const bell = (x: number) => Math.exp((-x * x) / 2)

export const CURVES = {
  square: { f: (x) => x * x, d: (x) => 2 * x, whole: (x) => x ** 3 / 3 },
  cubic: { f: (x) => x ** 3 - 3 * x, d: (x) => 3 * x * x - 3, whole: (x) => x ** 4 / 4 - 1.5 * x * x },
  sin: { f: Math.sin, d: Math.cos, whole: (x) => -Math.cos(x) },
  cos: { f: Math.cos, d: (x) => -Math.sin(x), whole: Math.sin },
  exp: { f: Math.exp, d: Math.exp, whole: Math.exp },
  decay: { f: (x) => Math.exp(-x), d: (x) => -Math.exp(-x), whole: (x) => -Math.exp(-x) },
  ln: { f: Math.log, d: (x) => 1 / x, whole: (x) => x * Math.log(x) - x },
  recip: { f: (x) => 1 / x, d: (x) => -1 / (x * x), whole: Math.log },
  bell: { f: bell, d: (x) => -x * bell(x), whole: (x) => simpson(bell, 0, x) },
  /** ln(1 + x), √(1 + x) and 1/(1 − x), for series round 0. */
  ln1: { f: (x) => Math.log(1 + x), d: (x) => 1 / (1 + x), whole: (x) => (1 + x) * Math.log(1 + x) - x },
  root: { f: (x) => Math.sqrt(1 + x), d: (x) => 0.5 / Math.sqrt(1 + x), whole: (x) => (2 / 3) * (1 + x) ** 1.5 },
  geo: { f: (x) => 1 / (1 - x), d: (x) => 1 / (1 - x) ** 2, whole: (x) => -Math.log(1 - x) },
  /** Joules a small boat needs per metre at v m/s: 54 W for its electronics, and drag. */
  cost: { f: (v) => 54 / v + 8 * v * v, d: (v) => -54 / (v * v) + 16 * v, whole: (v) => 54 * Math.log(v) + (8 / 3) * v ** 3 },
  /** A boat's speed on a short trip of 6 s, and the way it has come. */
  speed: { f: (t) => (t * (6 - t)) / 3, d: (t) => 2 - (2 * t) / 3, whole: (t) => t * t - t ** 3 / 9 },
  trip: { f: (t) => t * t - t ** 3 / 9, d: (t) => (t * (6 - t)) / 3, whole: (t) => t ** 3 / 3 - t ** 4 / 36 },
  /** Slowing down, stopping, and going back. */
  brake: { f: (t) => 3 - t, d: () => -1, whole: (t) => 3 * t - (t * t) / 2 },
  /** A sharp tip at 0: no slope there. */
  corner: { f: Math.abs, d: (x) => (x ? Math.sign(x) : NaN), whole: (x) => (x * Math.abs(x)) / 2 },
} satisfies Record<string, Curve>
export type CurveName = keyof typeof CURVES

/* Slopes. */
export interface SlopeSetup {
  f: CurveName
  x: [number, number]
  y: [number, number]
  /** Where the point starts. */
  at: number
  /** A second point this far to the right; the line then goes through both. */
  h?: number
  /** The slope to find (within `near`), or how close the line through two points has to get to the true slope. */
  goal?: { text: string; slope?: number; near?: number; close?: number }
}
/** The slope at x, or between x and x + h. */
export const slopeAt = (name: CurveName, x: number, h = 0) => (h ? (CURVES[name].f(x + h) - CURVES[name].f(x)) / h : CURVES[name].d(x))
export const slopeSolved = (p: SlopeSetup, at: number, h = 0) =>
  !!p.goal &&
  (p.goal.slope === undefined || Math.abs(slopeAt(p.f, at) - p.goal.slope) <= (p.goal.near ?? 0.05)) &&
  (p.goal.close === undefined || (h > 0 && Math.abs(slopeAt(p.f, at, h) - slopeAt(p.f, at)) <= p.goal.close))
export const H_STEPS = [2, 1.5, 1, 0.75, 0.5, 0.25, 0.1, 0.05, 0.01, 0.001]
/** How far the point jumps when it’s dragged: a round number, about a hundredth of the picture. */
export const slideStep = ([from, to]: [number, number]) => [0.01, 0.02, 0.05, 0.1, 0.2].reduce((best, s) => (Math.abs(s - (to - from) / 100) < Math.abs(best - (to - from) / 100) ? s : best))
export function slopeGoal(p: SlopeSetup): Verdict {
  if (slopeSolved(p, p.at, p.h)) return 'solved at the start'
  const step = slideStep(p.x)
  const spots = Array.from({ length: Math.floor((p.x[1] - p.x[0]) / step) + 1 }, (_, i) => (Math.ceil(p.x[0] / step) + i) * step)
  const gaps = p.h ? H_STEPS : [0]
  return (p.h ? [p.at] : spots).some((x) => gaps.some((h) => slopeSolved(p, x, h))) ? 'open' : 'impossible'
}

/* Areas. */
export type Rule = 'left' | 'right' | 'middle' | 'trapezium'
export interface AreaSetup {
  f: CurveName
  x: [number, number]
  y: [number, number]
  a: number
  b: number
  /** How many strips; none for the exact area. */
  n?: number
  most?: number
  rule?: Rule
  /** The right end can be moved. */
  move?: boolean
  goal?: { text: string; off?: number; value?: number }
}
export function strips(name: CurveName, a: number, b: number, n: number, rule: Rule = 'left'): { x: number; w: number; left: number; right: number }[] {
  const { f } = CURVES[name]
  const w = (b - a) / n
  return Array.from({ length: n }, (_, i) => {
    const x = a + i * w
    const one = rule === 'left' ? f(x) : rule === 'right' ? f(x + w) : f(x + w / 2)
    return rule === 'trapezium' ? { x, w, left: f(x), right: f(x + w) } : { x, w, left: one, right: one }
  })
}
export const total = (s: ReturnType<typeof strips>) => s.reduce((t, q) => t + (q.w * (q.left + q.right)) / 2, 0)
export const exact = (name: CurveName, a: number, b: number) => CURVES[name].whole(b) - CURVES[name].whole(a)
export const areaSolved = (p: AreaSetup, b: number, n: number) =>
  !!p.goal && (p.goal.off === undefined || Math.abs(total(strips(p.f, p.a, b, n, p.rule)) - exact(p.f, p.a, b)) <= p.goal.off) && (p.goal.value === undefined || Math.abs(exact(p.f, p.a, b) - p.goal.value) <= 0.05)
export function areaGoal(p: AreaSetup): Verdict {
  if (areaSolved(p, p.b, p.n ?? 1)) return 'solved at the start'
  const ends = p.move ? Array.from({ length: Math.round((p.x[1] - p.a) / 0.05) + 1 }, (_, i) => p.a + i * 0.05) : [p.b]
  const counts = p.n ? Array.from({ length: p.most ?? 40 }, (_, i) => i + 1) : [1]
  return ends.some((b) => counts.some((n) => areaSolved(p, b, n))) ? 'open' : 'impossible'
}

/* Polynomials that hug a curve. */
const factorial = (n: number): number => (n < 2 ? 1 : n * factorial(n - 1))
/** The number in front of xⁿ in the series round 0. */
export function term(name: CurveName, n: number): number {
  const sign = (k: number) => (k % 2 ? -1 : 1)
  if (name === 'exp') return 1 / factorial(n)
  if (name === 'sin') return n % 2 ? sign((n - 1) / 2) / factorial(n) : 0
  if (name === 'cos') return n % 2 ? 0 : sign(n / 2) / factorial(n)
  if (name === 'geo') return 1
  if (name === 'ln1') return n ? sign(n + 1) / n : 0
  if (name === 'bell') return n % 2 ? 0 : sign(n / 2) / (2 ** (n / 2) * factorial(n / 2))
  if (name === 'root') return Array.from({ length: n }, (_, k) => (0.5 - k) / (k + 1)).reduce((a, b) => a * b, 1)
  throw new Error(`no series for ${name}`)
}
export const taylor = (name: CurveName, n: number, x: number) => Array.from({ length: n + 1 }, (_, k) => term(name, k) * x ** k).reduce((a, b) => a + b, 0)
export interface NearSetup {
  f: CurveName
  x: [number, number]
  y: [number, number]
  n: number
  most?: number
  /** Where the two are compared. */
  probe: number
  goal?: { text: string; off: number }
}
/** The fewest terms (highest power) that come within `off` at x, or -1. */
export const fewestTerms = (name: CurveName, x: number, off: number, most = 12) => Array.from({ length: most + 1 }, (_, n) => n).find((n) => Math.abs(taylor(name, n, x) - CURVES[name].f(x)) <= off) ?? -1
export const nearSolved = (p: NearSetup, n: number) => !!p.goal && n === fewestTerms(p.f, p.probe, p.goal.off, p.most ?? 10)
export const nearGoal = (p: NearSetup): Verdict => (nearSolved(p, p.n) ? 'solved at the start' : fewestTerms(p.f, p.probe, p.goal?.off ?? 0, p.most ?? 10) < 0 ? 'impossible' : 'open')

/* Landscapes over the plane. */
export interface Land { f: (x: number, y: number) => number; dx: (x: number, y: number) => number; dy: (x: number, y: number) => number }
export const LANDS = {
  mound: { f: (x, y) => 9 - (x - 1) ** 2 - 2 * (y - 1) ** 2, dx: (x) => -2 * (x - 1), dy: (_, y) => -4 * (y - 1) },
  trough: { f: (x, y) => (x * x + 8 * y * y) / 2, dx: (x) => x, dy: (_, y) => 8 * y },
  pass: { f: (x, y) => x * y, dx: (_, y) => y, dy: (x) => x },
  slant: { f: (x, y) => x + 2 * y, dx: () => 1, dy: () => 2 },
} satisfies Record<string, Land>
export type LandName = keyof typeof LANDS
export interface HillSetup {
  f: LandName
  r?: number
  start: Vec
  /** Roll downhill from the start: this many steps, each `rate` times the slope. */
  walk?: { rate: number; min: number; max: number; step: number; n: number }
  goal?: { text: string; flat?: boolean; level?: boolean; reach?: boolean }
}
export const gradient = (name: LandName, [x, y]: Vec): Vec => [LANDS[name].dx(x, y), LANDS[name].dy(x, y)]
export function downhill(name: LandName, start: Vec, rate: number, n: number): Vec[] {
  const out = [start]
  for (let i = 0; i < n; i++) {
    const [x, y] = out[i]
    const [gx, gy] = gradient(name, [x, y])
    out.push([x - rate * gx, y - rate * gy])
  }
  return out
}
export function hillSolved(p: HillSetup, at: Vec, rate = p.walk?.rate ?? 0): boolean {
  if (!p.goal) return false
  const height = (v: Vec) => LANDS[p.f].f(v[0], v[1])
  if (p.goal.reach) return Math.hypot(...downhill(p.f, p.start, rate, p.walk?.n ?? 0).at(-1)!) <= 0.1
  if (p.goal.flat) return Math.hypot(...gradient(p.f, at)) <= 0.3
  return !!p.goal.level && Math.hypot(at[0] - p.start[0], at[1] - p.start[1]) >= 1.5 && Math.abs(height(at) - height(p.start)) <= 0.15
}
export function hillGoal(p: HillSetup): Verdict {
  if (hillSolved(p, p.start)) return 'solved at the start'
  const r = p.r ?? 3
  if (p.walk) return Array.from({ length: Math.round((p.walk.max - p.walk.min) / p.walk.step) + 1 }, (_, i) => p.walk!.min + i * p.walk!.step).some((k) => hillSolved(p, p.start, k)) ? 'open' : 'impossible'
  const spots = Array.from({ length: Math.round((2 * r) / 0.25) + 1 }, (_, i) => -r + i * 0.25)
  return spots.some((x) => spots.some((y) => hillSolved(p, [x, y]))) ? 'open' : 'impossible'
}

/* Regions, cut into slices upright or across. */
export interface Region { max: number; upright: (x: number) => [number, number]; across: (y: number) => [number, number]; words: { upright: [string, string]; across: [string, string] } }
export const REGIONS = {
  triangle: { max: 2, upright: (x) => [0, x], across: (y) => [y, 2], words: { upright: ['0', 'x'], across: ['y', '2'] } },
  lens: { max: 2, upright: (x) => [(x * x) / 2, x], across: (y) => [y, Math.sqrt(2 * y)], words: { upright: ['x²/2', 'x'], across: ['y', '√(2y)'] } },
  quarter: { max: 2, upright: (x) => [0, Math.sqrt(Math.max(0, 4 - x * x))], across: (y) => [0, Math.sqrt(Math.max(0, 4 - y * y))], words: { upright: ['0', '√(4 − x²)'], across: ['0', '√(4 − y²)'] } },
} satisfies Record<string, Region>
export type RegionName = keyof typeof REGIONS
export type Way = 'upright' | 'across'
export interface SlicesSetup { shape: RegionName; way?: Way; goal?: { text: string; share: number } }
/** The area covered by the slices from 0 up to t. */
export const swept = (shape: RegionName, way: Way, t: number) => simpson((s) => { const [lo, hi] = REGIONS[shape][way](s); return hi - lo }, 0, t, 400)
export const slicesSolved = (p: SlicesSetup, way: Way, t: number) => !!p.goal && Math.abs(swept(p.shape, way, t) / swept(p.shape, way, REGIONS[p.shape].max) - p.goal.share) <= 0.02
export const slicesGoal = (p: SlicesSetup): Verdict => (slicesSolved(p, p.way ?? 'upright', 0) ? 'solved at the start' : Array.from({ length: 41 }, (_, i) => i * 0.05).some((t) => slicesSolved(p, p.way ?? 'upright', t)) ? 'open' : 'impossible')

/* Small patches: a rectangle that grows, and a piece of a ring. */
export type PatchSetup =
  | { kind: 'product'; u: number; v: number; grow: number; goal?: { text: string; corner: number } }
  | { kind: 'polar'; r: number; dr: number; angle: number; goal?: { text: string; area: number } }
/** The rectangle u by v grows by g% of each side: the two strips and the corner. */
export const growing = (u: number, v: number, g: number) => ({ right: u * g * v, top: v * g * u, corner: u * g * (v * g) })
/** The true area between r and r + dr over an angle in degrees. */
export const ringPiece = (r: number, dr: number, degrees: number) => (((r + dr) ** 2 - r ** 2) / 2) * ((degrees * Math.PI) / 180)
export const patchSolved = (p: PatchSetup, v: number) => {
  if (!p.goal) return false
  if (p.kind === 'polar') return Math.abs(ringPiece(v, p.dr, p.angle) - p.goal.area) <= 0.02 * p.goal.area
  const g = growing(p.u, p.v, v / 100)
  return g.corner / (g.right + g.top + g.corner) <= p.goal.corner
}
export const patchGoal = (p: PatchSetup): Verdict => {
  if (patchSolved(p, p.kind === 'polar' ? p.r : p.grow)) return 'solved at the start'
  return (p.kind === 'polar' ? Array.from({ length: 81 }, (_, i) => i * 0.05) : Array.from({ length: 50 }, (_, i) => i + 1)).some((v) => patchSolved(p, v)) ? 'open' : 'impossible'
}

/* Sets: shade the right pieces. A piece is named by the sets it lies in, "out" is outside all of them. */
export const OUTSIDE = 'out'
export interface VennSetup { names: string[]; numbers?: Record<string, number>; unit?: string; start?: string[]; goal?: { text: string; shade: string[] } }
export const pieces = (names: string[]) => Array.from({ length: 2 ** names.length }, (_, k) => names.filter((_, i) => k & (1 << i)).join('') || OUTSIDE)
export const vennSolved = (p: VennSetup, shaded: string[]) => !!p.goal && shaded.length === p.goal.shade.length && p.goal.shade.every((k) => shaded.includes(k))
export const vennGoal = (p: VennSetup): Verdict => (vennSolved(p, p.start ?? []) ? 'solved at the start' : (p.goal?.shade ?? []).every((k) => pieces(p.names).includes(k)) ? 'open' : 'impossible')

/* The slide rule: lengths that are logarithms. */
export interface RuleSetup { start?: number; look: number; goal?: { text: string; times: number } }
export const RULE_STEP = 0.005
/** The slider catches on the whole numbers and halves, so 3 is 3 and not 2.99. */
export const caught = (s: number) => [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10].map(Math.log10).find((v) => Math.abs(v - s) <= 0.012) ?? s
export const ruleSolved = (p: RuleSetup, shift: number) => !!p.goal && Math.abs(shift - Math.log10(p.goal.times)) <= 0.004
export const ruleGoal = (p: RuleSetup): Verdict => (ruleSolved(p, p.start ?? 0) ? 'solved at the start' : Array.from({ length: 201 }, (_, i) => i * RULE_STEP).some((s) => ruleSolved(p, s)) ? 'open' : 'impossible')
