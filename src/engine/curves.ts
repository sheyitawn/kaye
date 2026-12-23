/* Chance as an area: the maths behind the pictures of maths unit 8. */
import type { Range } from './chance'
import type { Verdict } from './nearest'
import type { Pmf, Random } from './numbers'

type Set = Record<string, number>
const judge = (start: boolean, reachable: () => boolean): Verdict => (start ? 'solved at the start' : reachable() ? 'open' : 'impossible')
const starts = (sliders: Range[] = []): Set => Object.fromEntries(sliders.map((s) => [s.param, s.value]))
function settings(sliders: Range[] = []): Set[] {
  return sliders.reduce<Set[]>((all, s) => all.flatMap((set) => Array.from({ length: Math.round((s.max - s.min) / s.step) + 1 }, (_, i) => ({ ...set, [s.param]: s.min + i * s.step }))), [{}])
}

/** The bell with average 0 and spread 1. */
export const phi = (z: number) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)
/** Its area up to z: a series that is exact to about 15 digits. */
export function Phi(z: number) {
  if (Math.abs(z) > 8) return z > 0 ? 1 : 0
  let [sum, term] = [z, z]
  for (let k = 3; Math.abs(term) > 1e-17 && k < 400; k += 2) sum += term *= (z * z) / k
  return 0.5 + sum * phi(z)
}
/** The gamma function (Lanczos), for the averages of the Weibull family. */
export function gamma(x: number): number {
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x))
  const c = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]
  const t = x + 6.5
  return Math.sqrt(2 * Math.PI) * t ** (x - 0.5) * Math.exp(-t) * c.reduce((a, v, i) => a + v / (x + i), 0.99999999999980993)
}

/** The area up to x under the sum of n squared bells, n a whole number: two at a time from n = 1 or 2. */
export function chiBelow(x: number, n: number) {
  if (x <= 0) return 0
  const h = x / 2
  let k = n % 2 ? 0.5 : 1
  let left = n % 2 ? 2 * Phi(-Math.sqrt(x)) : Math.exp(-h)
  // Each step adds the piece hᵏ e⁻ʰ / Γ(k + 1).
  for (let t = (h ** k * Math.exp(-h)) / gamma(k + 1); k < n / 2 - 0.1; k++) { left += t; t *= h / (k + 1) }
  return 1 - left
}
/** The area up to t under Student's curve with n degrees of freedom, n a whole number. */
export function studentBelow(t: number, n: number) {
  const a = Math.atan(t / Math.sqrt(n))
  const [s, c] = [Math.sin(a), Math.cos(a)]
  let [sum, term] = [0, n % 2 ? c : 1]
  for (let k = n % 2 ? 1 : 0; k <= n - 2; k += 2) { sum += term; term *= (c * c * (k + 1)) / (k + 2) }
  return n % 2 ? 0.5 + (a + s * sum) / Math.PI : 0.5 + (s * sum) / 2
}

interface Curve {
  pdf: (x: number, s: Set) => number
  cdf: (x: number, s: Set) => number
  /** Average, spread, lean (skewness), and how much sits far out (kurtosis, the bell being 0). */
  about: (s: Set) => { mean: number; sd: number; skew: number; kurt: number }
  /** Where the curve is highest. */
  mode: (s: Set) => number
}
/** All four numbers from the raw moments E(X), E(X²), E(X³), E(X⁴). */
const fromRaw = (a: number, b: number, c: number, d: number) => {
  const v = b - a * a
  return { mean: a, sd: Math.sqrt(v), skew: (c - 3 * a * b + 2 * a ** 3) / v ** 1.5, kurt: (d - 4 * a * c + 6 * a * a * b - 3 * a ** 4) / v ** 2 - 3 }
}
const after = (x: number, f: () => number) => (x > 0 ? f() : 0)

export const CURVES = {
  /** Equally likely everywhere from a to b. */
  uniform: { pdf: (x, s) => (x >= s.a && x <= s.b ? 1 / (s.b - s.a) : 0), cdf: (x, s) => Math.max(0, Math.min(1, (x - s.a) / (s.b - s.a))), about: (s) => ({ mean: (s.a + s.b) / 2, sd: (s.b - s.a) / Math.sqrt(12), skew: 0, kurt: -1.2 }), mode: (s) => (s.a + s.b) / 2 },
  normal: { pdf: (x, s) => phi((x - s.mu) / s.sd) / s.sd, cdf: (x, s) => Phi((x - s.mu) / s.sd), about: (s) => ({ mean: s.mu, sd: s.sd, skew: 0, kurt: 0 }), mode: (s) => s.mu },
  /** The wait for the next arrival, `rate` of them per unit of time. */
  expo: { pdf: (x, s) => (x >= 0 ? s.rate * Math.exp(-s.rate * x) : 0), cdf: (x, s) => after(x, () => 1 - Math.exp(-s.rate * x)), about: (s) => ({ mean: 1 / s.rate, sd: 1 / s.rate, skew: 2, kurt: 6 }), mode: () => 0 },
  /** The wait for arrival number n. */
  nth: {
    pdf: (x, s) => after(x, () => (s.rate * (s.rate * x) ** (s.n - 1) * Math.exp(-s.rate * x)) / gamma(s.n)),
    cdf: (x, s) => after(x, () => { let [t, sum] = [1, 1]; for (let k = 1; k < s.n; k++) sum += t *= (s.rate * x) / k; return 1 - Math.exp(-s.rate * x) * sum }),
    about: (s) => ({ mean: s.n / s.rate, sd: Math.sqrt(s.n) / s.rate, skew: 2 / Math.sqrt(s.n), kurt: 6 / s.n }), mode: (s) => (s.n - 1) / s.rate,
  },
  /** The last of n independent waits. */
  last: {
    pdf: (x, s) => after(x, () => s.n * s.rate * Math.exp(-s.rate * x) * (1 - Math.exp(-s.rate * x)) ** (s.n - 1)),
    cdf: (x, s) => after(x, () => (1 - Math.exp(-s.rate * x)) ** s.n),
    // One after the other: the first of n, then the first of the n − 1 left, … Cumulants of independent pieces add up.
    about: (s) => { const k = (m: number) => Array.from({ length: s.n }, (_, i) => 1 / (s.rate * (i + 1)) ** m).reduce((a, b) => a + b, 0); return { mean: k(1), sd: Math.sqrt(k(2)), skew: (2 * k(3)) / k(2) ** 1.5, kurt: (6 * k(4)) / k(2) ** 2 } },
    mode: (s) => Math.log(s.n) / s.rate,
  },
  logistic: { pdf: (x, s) => { const e = Math.exp(-Math.abs(x - s.mu) / s.s); return e / (s.s * (1 + e) ** 2) }, cdf: (x, s) => 1 / (1 + Math.exp(-(x - s.mu) / s.s)), about: (s) => ({ mean: s.mu, sd: (s.s * Math.PI) / Math.sqrt(3), skew: 0, kurt: 1.2 }), mode: (s) => s.mu },
  /** How far from the centre a hit lands that scatters by s in both directions. */
  rayleigh: { pdf: (x, s) => after(x, () => (x / s.s ** 2) * Math.exp((-x * x) / (2 * s.s ** 2))), cdf: (x, s) => after(x, () => 1 - Math.exp((-x * x) / (2 * s.s ** 2))), about: (s) => fromRaw(s.s * Math.sqrt(Math.PI / 2), 2 * s.s ** 2, 3 * s.s ** 3 * Math.sqrt(Math.PI / 2), 8 * s.s ** 4), mode: (s) => s.s },
  /** Straight up from a to the top at c, straight down to b. */
  triangle: {
    pdf: (x, s) => (x <= s.a || x >= s.b ? 0 : x < s.c ? (2 * (x - s.a)) / ((s.b - s.a) * (s.c - s.a)) : (2 * (s.b - x)) / ((s.b - s.a) * Math.max(1e-12, s.b - s.c))),
    cdf: (x, s) => (x <= s.a ? 0 : x >= s.b ? 1 : x < s.c ? (x - s.a) ** 2 / ((s.b - s.a) * (s.c - s.a)) : 1 - (s.b - x) ** 2 / ((s.b - s.a) * Math.max(1e-12, s.b - s.c))),
    about: ({ a, b, c }) => { const v = (a * a + b * b + c * c - a * b - a * c - b * c) / 18; return { mean: (a + b + c) / 3, sd: Math.sqrt(v), skew: ((a + b - 2 * c) * (2 * a - b - c) * (a - 2 * b + c)) / (270 * v ** 1.5), kurt: -0.6 } },
    mode: (s) => s.c,
  },
  /** The j-th smallest of n numbers that fall anywhere between 0 and 1. */
  place: {
    pdf: (x, s) => (x < 0 || x > 1 ? 0 : (s.n * gamma(s.n) * x ** (s.j - 1) * (1 - x) ** (s.n - s.j)) / (gamma(s.j) * gamma(s.n - s.j + 1))),
    cdf: (x, s) => { if (x <= 0) return 0; if (x >= 1) return 1; let sum = 0; for (let k = s.j; k <= s.n; k++) sum += (gamma(s.n + 1) / (gamma(k + 1) * gamma(s.n - k + 1))) * x ** k * (1 - x) ** (s.n - k); return sum },
    about: (s) => { const m = (k: number) => Array.from({ length: k }, (_, i) => (s.j + i) / (s.n + 1 + i)).reduce((a, b) => a * b, 1); return fromRaw(m(1), m(2), m(3), m(4)) },
    mode: (s) => (s.n > 1 ? (s.j - 1) / (s.n - 1) : 0.5),
  },
  /** e to the power of a normal number. */
  lognormal: { pdf: (x, s) => after(x, () => phi((Math.log(x) - s.mu) / s.sd) / (x * s.sd)), cdf: (x, s) => after(x, () => Phi((Math.log(x) - s.mu) / s.sd)), about: (s) => { const raw = (n: number) => Math.exp(n * s.mu + (n * n * s.sd ** 2) / 2); return fromRaw(raw(1), raw(2), raw(3), raw(4)) }, mode: (s) => Math.exp(s.mu - s.sd ** 2) },
  /** A life that wears out (k above 1) or gets tougher (k below 1). */
  weibull: { pdf: (x, s) => after(x, () => (s.k / s.scale) * (x / s.scale) ** (s.k - 1) * Math.exp(-((x / s.scale) ** s.k))), cdf: (x, s) => after(x, () => 1 - Math.exp(-((x / s.scale) ** s.k))), about: (s) => { const raw = (n: number) => s.scale ** n * gamma(1 + n / s.k); return fromRaw(raw(1), raw(2), raw(3), raw(4)) }, mode: (s) => (s.k > 1 ? s.scale * ((s.k - 1) / s.k) ** (1 / s.k) : 0) },
  /** Two equal bells, `gap` to the left and to the right of mu. */
  humps: { pdf: (x, s) => (phi((x - s.mu - s.gap) / s.sd) + phi((x - s.mu + s.gap) / s.sd)) / (2 * s.sd), cdf: (x, s) => (Phi((x - s.mu - s.gap) / s.sd) + Phi((x - s.mu + s.gap) / s.sd)) / 2, about: (s) => { const v = s.sd ** 2 + s.gap ** 2; return { mean: s.mu, sd: Math.sqrt(v), skew: 0, kurt: (3 * s.sd ** 4 + 6 * (s.sd * s.gap) ** 2 + s.gap ** 4) / v ** 2 - 3 } }, mode: (s) => (s.gap > s.sd ? s.mu - s.gap : s.mu) },
  /** Looks like a bell, but far-out values are common (a t with 3 degrees of freedom, brought to spread sd). */
  heavy: { pdf: (x, s) => { const z = (x - s.mu) / s.sd; return 2 / (Math.PI * s.sd * (1 + z * z) ** 2) }, cdf: (x, s) => { const z = (x - s.mu) / s.sd; return 0.5 + (Math.atan(z) + z / (1 + z * z)) / Math.PI }, about: (s) => ({ mean: s.mu, sd: s.sd, skew: 0, kurt: Infinity }), mode: (s) => s.mu },
  /** The sum of n squared bells. */
  chi: { pdf: (x, s) => after(x, () => (x / 2) ** (s.n / 2 - 1) * Math.exp(-x / 2) / (2 * gamma(s.n / 2))), cdf: (x, s) => after(x, () => chiBelow(x, s.n)), about: (s) => ({ mean: s.n, sd: Math.sqrt(2 * s.n), skew: Math.sqrt(8 / s.n), kurt: 12 / s.n }), mode: (s) => Math.max(0, s.n - 2) },
  /** A bell over a spread that was estimated from n + 1 readings. With n of 1 or 2 its spread has no end; n = 1 has no average either. */
  student: { pdf: (x, s) => (gamma((s.n + 1) / 2) / (Math.sqrt(s.n * Math.PI) * gamma(s.n / 2))) * (1 + (x * x) / s.n) ** (-(s.n + 1) / 2), cdf: (x, s) => studentBelow(x, s.n), about: (s) => ({ mean: 0, sd: s.n > 2 ? Math.sqrt(s.n / (s.n - 2)) : Infinity, skew: 0, kurt: s.n > 4 ? 6 / (s.n - 4) : Infinity }), mode: () => 0 },
  /** The square of a number that is equally likely everywhere from 0 to 1. */
  squared: { pdf: (x) => (x > 0 && x <= 1 ? 1 / (2 * Math.sqrt(x)) : 0), cdf: (x) => Math.sqrt(Math.max(0, Math.min(1, x))), about: () => fromRaw(1 / 3, 1 / 5, 1 / 7, 1 / 9), mode: () => 0 },
} satisfies Record<string, Curve>
export type CurveName = keyof typeof CURVES
export const curve = (kind: CurveName) => CURVES[kind] as Curve
/** The value that a share q stays below, by halving. */
export function under(kind: CurveName, s: Set, q: number) {
  const f = curve(kind)
  const { mean, sd } = f.about(s)
  const wide = Number.isFinite(sd) ? sd : 1
  let [lo, hi] = [mean - wide, mean + wide]
  while (f.cdf(lo, s) > q && lo > -1e9) lo -= 2 * (hi - lo)
  while (f.cdf(hi, s) < q && hi < 1e9) hi += 2 * (hi - lo)
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (f.cdf(m, s) < q) lo = m; else hi = m }
  return (lo + hi) / 2
}
/** One draw: a random height between 0 and 1, sent through the S-curve. */
export const drawFrom = (kind: CurveName, s: Set, r: Random) => {
  const u = r()
  if (kind === 'uniform') return s.a + u * (s.b - s.a)
  if (kind === 'expo') return -Math.log(1 - u) / s.rate
  if (kind === 'normal') return s.mu + s.sd * Math.sqrt(-2 * Math.log(1 - u)) * Math.cos(2 * Math.PI * r())
  return under(kind, s, u)
}

/* A curve with an area marked under it, and the S-curve that adds the area up. */
export interface DensitySetup {
  kind: CurveName
  set?: Set
  sliders?: Range[]
  from: number
  to: number
  snap: number
  /** Both ends of the area at the start. With `one`, only the right end moves and everything to its left counts. */
  start: [number, number]
  one?: boolean
  against?: { kind: CurveName; set?: Set; name: string }
  goal?: { text: string; ends?: [number, number]; area?: [number, number]; quantile?: number; set?: Record<string, [number, number]> }
}
export const densitySet = (p: DensitySetup, set: Set) => ({ ...p.set, ...set })
export const areaOf = (p: DensitySetup, set: Set, [a, b]: [number, number]) => { const f = curve(p.kind), s = densitySet(p, set); return f.cdf(b, s) - (p.one ? 0 : f.cdf(a, s)) }
export function densitySolved(p: DensitySetup, set: Set, [a, b]: [number, number]) {
  const g = p.goal
  if (!g) return false
  const near = (x: number, y: number) => Math.abs(x - y) < p.snap / 2 + 1e-9
  if (g.ends && !((p.one || near(a, g.ends[0])) && near(b, g.ends[1]))) return false
  const c = areaOf(p, set, [a, b])
  if (g.area && (c < g.area[0] || c > g.area[1])) return false
  if (g.quantile !== undefined && !near(b, under(p.kind, densitySet(p, set), g.quantile))) return false
  return Object.entries(g.set ?? {}).every(([k, [lo, hi]]) => densitySet(p, set)[k] >= lo - 1e-9 && densitySet(p, set)[k] <= hi + 1e-9)
}
export const densityGoal = (p: DensitySetup): Verdict => judge(densitySolved(p, starts(p.sliders), p.start), () => {
  const n = Math.round((p.to - p.from) / p.snap)
  const at = Array.from({ length: n + 1 }, (_, i) => p.from + i * p.snap)
  return settings(p.sliders).some((s) => (p.one || !p.goal?.ends ? at : [p.goal.ends[0]]).some((a, i) => (!p.one || i === 0) && at.some((b) => b >= a && densitySolved(p, s, [a, b]))))
})

/** Does the picture hold nearly all of the curve, whatever the sliders say? Otherwise it must admit that by its goal or caption. */
export const densitySound = (p: DensitySetup) => p.from < p.to && p.start[0] >= p.from - 1e-9 && p.start[1] <= p.to + 1e-9 && settings(p.sliders).every((s) => { const f = curve(p.kind), q = densitySet(p, s); return f.cdf(p.to, q) - f.cdf(p.from, q) > 0.9 })

/* Many draws in boxes. Narrower boxes: every share shrinks, the share per unit doesn't. */
export interface HistogramSetup { kind: CurveName; set?: Set; from: number; to: number; widths: number[]; width: number; per?: boolean; goal?: { text: string; n: number; width?: number; per?: boolean } }
export function boxes(values: number[], from: number, to: number, width: number) {
  const n = Math.round((to - from) / width)
  const count = Array<number>(n).fill(0)
  for (const v of values) { const i = Math.floor((v - from) / width + 1e-9); if (i >= 0 && i < n) count[i]++ }
  return count.map((c, i) => ({ x: from + i * width, share: values.length ? c / values.length : 0 }))
}
export const histogramSolved = (p: HistogramSetup, n: number, width: number, per: boolean) => !!p.goal && n >= p.goal.n && (p.goal.width === undefined || width <= p.goal.width + 1e-9) && (!p.goal.per || per)
export const histogramGoal = (p: HistogramSetup): Verdict => judge(histogramSolved(p, 0, p.width, !!p.per), () => p.widths.some((w) => histogramSolved(p, p.goal!.n, w, true)) && p.widths.includes(p.width))

/* Any distribution from one: a random height, sent across to the S-curve and down. */
export interface ThroughSetup { kind: CurveName; set?: Set; from: number; to: number; start: number; goal?: { text: string; n?: number; quantile?: number } }
export const throughSolved = (p: ThroughSetup, n: number, u: number) => !!p.goal && (p.goal.n === undefined || n >= p.goal.n) && (p.goal.quantile === undefined || Math.abs(u - p.goal.quantile) < 0.0051)
export const throughGoal = (p: ThroughSetup): Verdict => judge(throughSolved(p, 0, p.start), () => (p.goal?.quantile === undefined || (p.goal.quantile > 0 && p.goal.quantile < 1)) && (p.goal?.n ?? 0) <= 20000)

/* Arrivals on a timeline. */
export interface ArrivalsSetup {
  /** Per hour. */
  rate: number
  /** Count them per box, measure the gaps between them, or turn up yourself and wait. */
  show: 'counts' | 'gaps' | 'wait'
  /** Can be switched to a timetable with equal gaps. */
  timetable?: boolean
  unit?: string
  goal?: { text: string; n: number; random?: boolean }
}
/** Times of the arrivals between 0 and `long`: gap after gap. */
export function arrive(rate: number, long: number, r: Random) { const at: number[] = []; for (let t = drawFrom('expo', { rate }, r); t < long; t += drawFrom('expo', { rate }, r)) at.push(t); return at }
/** From each arrival to the next. After the last one you wait on past the end: stopping there would lose the long gaps. */
export const gapsAfter = (line: number[], rate: number, long: number, r: Random) => line.map((t, i) => (i + 1 < line.length ? line[i + 1] : long + drawFrom('expo', { rate }, r)) - t)
/** You turn up at a random moment: the gap you land in, and how long you still wait. */
export function turnUp(rate: number, timetable: boolean, r: Random) {
  if (timetable) { const u = r(); return { gap: 1 / rate, wait: u / rate } }
  // Looking back and looking ahead, both are fresh waits.
  const [back, wait] = [drawFrom('expo', { rate }, r), drawFrom('expo', { rate }, r)]
  return { gap: back + wait, wait }
}
export const arrivalsSolved = (p: ArrivalsSetup, n: number, timetable: boolean) => !!p.goal && n >= p.goal.n && !(p.goal.random && timetable)
export const arrivalsGoal = (p: ArrivalsSetup): Verdict => judge(arrivalsSolved(p, 0, !!p.timetable), () => p.goal!.n <= 20000 && p.rate > 0)

/* Points on a line, their average and their middle one; or one guess, and what it costs. */
export interface CentresSetup { dots: number[]; min: number; max: number; snap?: number; guess?: number; cost?: 'squares' | 'distance'; goal?: { text: string; mean?: number; median?: number; apart?: number; best?: boolean } }
export const averageOf = (d: number[]) => d.reduce((a, b) => a + b, 0) / d.length
export const medianOf = (d: number[]) => { const s = [...d].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
export const costOf = (d: number[], c: number, kind: 'squares' | 'distance') => averageOf(d.map((x) => (kind === 'squares' ? (x - c) ** 2 : Math.abs(x - c))))
export function centresSolved(p: CentresSetup, dots: number[], guess?: number) {
  const g = p.goal
  if (!g) return false
  const [mean, median] = [averageOf(dots), medianOf(dots)]
  if (g.mean !== undefined && Math.abs(mean - g.mean) > 1e-9) return false
  if (g.median !== undefined && Math.abs(median - g.median) > 1e-9) return false
  if (g.apart !== undefined && mean - median < g.apart - 1e-9) return false
  if (g.best) { const best = Math.min(costOf(dots, mean, p.cost!), costOf(dots, median, p.cost!)); return guess !== undefined && costOf(dots, guess, p.cost!) <= best + 1e-6 }
  return true
}
export const centresGoal = (p: CentresSetup): Verdict => judge(centresSolved(p, p.dots, p.guess), () => {
  const snap = p.snap ?? 1
  if (p.goal?.best) return Array.from({ length: Math.round((p.max - p.min) / snap) + 1 }, (_, i) => p.min + i * snap).some((c) => centresSolved(p, p.dots, c))
  const go = (d: number[], from: number): boolean => { if (d.length === p.dots.length) return centresSolved(p, d); for (let x = from; x <= p.max; x += snap) if (go([...d, x], x)) return true; return false }
  return go([], p.min)
})

/* Which bell made these readings? The one under which they were most likely. */
export interface LikelySetup { data: number[]; from: number; to: number; mu: { value: number; step: number }; sd: { value: number; step: number; min: number; max: number }; free: 'mu' | 'both'; what: string; goal?: { text: string } }
export const logLikelihood = (data: number[], mu: number, sd: number) => data.reduce((t, x) => t + Math.log(phi((x - mu) / sd) / sd), 0)
/** The best that the handles allow. */
export function bestOf(p: LikelySetup) {
  const m = Array.from({ length: Math.round((p.to - p.from) / p.mu.step) + 1 }, (_, i) => p.from + i * p.mu.step)
  const s = p.free === 'both' ? Array.from({ length: Math.round((p.sd.max - p.sd.min) / p.sd.step) + 1 }, (_, i) => p.sd.min + i * p.sd.step) : [p.sd.value]
  return Math.max(...m.flatMap((a) => s.map((b) => logLikelihood(p.data, a, b))))
}
export const likelySolved = (p: LikelySetup, mu: number, sd: number, best = bestOf(p)) => !!p.goal && logLikelihood(p.data, mu, sd) >= best - 1e-9
export const likelyGoal = (p: LikelySetup): Verdict => judge(likelySolved(p, p.mu.value, p.sd.value), () => p.data.every((x) => x >= p.from && x <= p.to))

/* A small sample always sits too close to its own average. */
export interface EstimateSetup { sd: number; n: Range; what: string; goal?: { text: string; rounds: number } }
export function sampleRound(n: number, sd: number, r: Random) { const x = Array.from({ length: n }, () => drawFrom('normal', { mu: 0, sd }, r)); const m = averageOf(x); return { x, mean: m, squares: x.reduce((t, v) => t + (v - m) ** 2, 0) } }
export const estimateGoal = (p: EstimateSetup): Verdict => judge(!!p.goal && p.goal.rounds <= 0, () => p.goal!.rounds <= 20000 && p.n.min >= 2)

/* Two independent numbers in a table: every diagonal is one sum. */
export interface AddupSetup { x: Pmf & { name: string }; y: Pmf & { name: string }; start: number; goal?: { text: string; sum: number } }
export function addUp(x: Pmf, y: Pmf): Pmf {
  const to = new Map<number, number>()
  x.at.forEach((a, i) => y.at.forEach((b, j) => to.set(a + b, (to.get(a + b) ?? 0) + x.p[i] * y.p[j])))
  const at = [...to.keys()].sort((a, b) => a - b)
  return { at, p: at.map((v) => to.get(v)!) }
}
export const addupGoal = (p: AddupSetup): Verdict => judge(p.goal?.sum === p.start, () => !!p.goal && addUp(p.x, p.y).at.includes(p.goal.sum))
export const addupSound = (p: AddupSetup) => [p.x, p.y].every((d) => d.at.length === d.p.length && Math.abs(d.p.reduce((a, b) => a + b, 0) - 1) < 1e-9)
