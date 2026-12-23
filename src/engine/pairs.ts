/* Several numbers at once: the maths behind the pictures of maths unit 9. */
import type { Range } from './chance'
import { curve, gamma, phi, Phi, type CurveName } from './curves'
import type { Verdict } from './nearest'
import type { Random } from './numbers'
import type { Pt } from './plotModels'

type Set = Record<string, number>
type Window = [number, number]
const judge = (start: boolean, reachable: () => boolean): Verdict => (start ? 'solved at the start' : reachable() ? 'open' : 'impossible')
const starts = (sliders: Range[] = []): Set => Object.fromEntries(sliders.map((s) => [s.param, s.value]))
function settings(sliders: Range[] = []): Set[] {
  return sliders.reduce<Set[]>((all, s) => all.flatMap((set) => Array.from({ length: Math.round((s.max - s.min) / s.step) + 1 }, (_, i) => ({ ...set, [s.param]: s.min + i * s.step }))), [{}])
}
const within = (v: number, w?: Window) => !w || (v >= w[0] - 1e-9 && v <= w[1] + 1e-9)
const add = (l: number[]) => l.reduce((a, b) => a + b, 0)
const average = (l: number[]) => add(l) / l.length
/** Simpson's rule: exact for cubics, very good for everything smooth. */
function area(f: (x: number) => number, a: number, b: number, n = 60) {
  if (!(b > a)) return 0
  const h = (b - a) / n
  let t = f(a) + f(b)
  for (let i = 1; i < n; i++) t += f(a + i * h) * (i % 2 ? 4 : 2)
  return (t * h) / 3
}

/* A cloud of errors in the plane, and the ellipse that goes with it. sx, sy: the spreads; rho: the correlation; k: how many spreads wide the ellipse is; x: what has been learned about the first number. */
export type CloudRead = 'cov' | 'rho' | 'area' | 'inside' | 'axes' | 'given' | 'sum' | 'difference'
export interface CloudSetup {
  set: Set
  sliders?: Range[]
  /** The board shows −r to r. */
  r: number
  read?: CloudRead[]
  goal?: { text: string; set?: Record<string, Window>; area?: Window; inside?: Window; mean?: Window; left?: Window; sum?: Window; difference?: Window }
}
export function cloudAt(p: { set: Set }, now: Set = {}) {
  const { sx = 1, sy = 1, rho = 0, k = 1, x = 0 } = { ...p.set, ...now }
  const cov = rho * sx * sy
  // Half axes and tilt from the eigenvalues of [[sx², cov], [cov, sy²]].
  const [mid, off] = [(sx * sx + sy * sy) / 2, Math.hypot((sx * sx - sy * sy) / 2, cov)]
  const long = Math.sqrt(mid + off)
  const short = Math.sqrt(Math.max(0, mid - off))
  return {
    sx, sy, rho, k, x, cov, long, short,
    tilt: Math.atan2(2 * cov, sx * sx - sy * sy) / 2,
    area: Math.PI * k * k * sx * sy * Math.sqrt(1 - rho * rho),
    inside: 1 - Math.exp((-k * k) / 2),
    mean: ((rho * sy) / sx) * x,
    left: sy * Math.sqrt(1 - rho * rho),
    sum: Math.sqrt(sx * sx + sy * sy + 2 * cov),
    difference: Math.sqrt(Math.max(0, sx * sx + sy * sy - 2 * cov)),
  }
}
/** Pairs of independent errors with average 0, spread 1 and no link, exactly: what the picture shows then comes from the sliders alone. Always the same ones. */
export function calm(n: number): Pt[] {
  let a = 20260101
  const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const raw = Array.from({ length: n }, (): Pt => { const [d, w] = [Math.sqrt(-2 * Math.log(1 - r())), 2 * Math.PI * r()]; return [d * Math.cos(w), d * Math.sin(w)] })
  const [mx, my] = [average(raw.map((p) => p[0])), average(raw.map((p) => p[1]))]
  const c = raw.map((p): Pt => [p[0] - mx, p[1] - my])
  const sx = Math.sqrt(average(c.map((p) => p[0] ** 2)))
  const slope = average(c.map((p) => p[0] * p[1])) / (sx * sx)
  const rest = c.map((p) => p[1] - slope * p[0])
  const sy = Math.sqrt(average(rest.map((v) => v * v)))
  return c.map((p, i): Pt => [p[0] / sx, rest[i] / sy])
}
/** The calm pairs, stretched and linked. */
export const linked = (pts: Pt[], c: { sx: number; sy: number; rho: number }) => pts.map(([u, v]): Pt => [c.sx * u, c.sy * (c.rho * u + Math.sqrt(1 - c.rho ** 2) * v)])
/** How many spreads out a point lies, along the ellipse: the root of zᵀP⁻¹z. */
export const farOut = ([x, y]: Pt, c: { sx: number; sy: number; rho: number }) => { const [u, v] = [x / c.sx, y / c.sy]; return Math.sqrt((u * u - 2 * c.rho * u * v + v * v) / (1 - c.rho ** 2)) }
export function cloudSolved(p: CloudSetup, now: Set) {
  const g = p.goal
  if (!g) return false
  const c = cloudAt(p, now)
  const all: Set = { ...p.set, ...now }
  return Object.entries(g.set ?? {}).every(([q, w]) => within(all[q], w)) && (['area', 'inside', 'mean', 'left', 'sum', 'difference'] as const).every((q) => within(c[q], g[q]))
}
export const cloudGoal = (p: CloudSetup): Verdict => judge(cloudSolved(p, starts(p.sliders)), () => settings(p.sliders).some((s) => cloudSolved(p, s)))

/* Points and their signed rectangles: covariance is the average of them. */
export interface QuadsSetup { dots: Pt[]; r: number; snap: number; goal?: { text: string; cov?: Window; rho?: Window } }
export function quadsAt(dots: Pt[]) {
  const [mx, my] = [average(dots.map((d) => d[0])), average(dots.map((d) => d[1]))]
  const cov = average(dots.map((d) => (d[0] - mx) * (d[1] - my)))
  const [vx, vy] = [average(dots.map((d) => (d[0] - mx) ** 2)), average(dots.map((d) => (d[1] - my) ** 2))]
  return { mx, my, cov, rho: vx * vy > 1e-12 ? cov / Math.sqrt(vx * vy) : NaN }
}
export const quadsSolved = (p: QuadsSetup, dots: Pt[]) => { const q = quadsAt(dots); return !!p.goal && within(q.cov, p.goal.cov) && (!p.goal.rho || (Number.isFinite(q.rho) && within(q.rho, p.goal.rho))) }
export const quadsGoal = (p: QuadsSetup): Verdict =>
  judge(quadsSolved(p, p.dots), () => {
    // One or two points moved are enough for a fair puzzle.
    const line = Array.from({ length: Math.round((2 * p.r) / p.snap) + 1 }, (_, i) => -p.r + i * p.snap)
    const moved = (dots: Pt[], i: number, at: Pt) => dots.map((d, j) => (j === i ? at : d))
    const one = p.dots.flatMap((_, i) => line.flatMap((x) => line.map((y) => moved(p.dots, i, [x, y]))))
    return one.some((d) => quadsSolved(p, d)) || one.some((d, k) => k % 7 === 0 && p.dots.some((_, i) => ([[-p.r, p.r], [p.r, -p.r], [p.r, p.r], [-p.r, -p.r], [0, 0]] as Pt[]).some((at) => quadsSolved(p, moved(d, i, at)))))
  })

/* Two numbers whose chance lies over a piece of the plane. */
interface Land {
  x: (s: Set) => Window
  y: (s: Set) => Window
  /** Where the second number can be, once the first is known. */
  support: (x: number, s: Set) => Window
  f: (x: number, y: number, s: Set) => number
  /** The highest value the shading shows. */
  top: (s: Set) => number
}
const box = (a: number, b: number) => () => [a, b] as Window
export const LANDS = {
  square: { x: box(0, 1), y: box(0, 1), support: box(0, 1), f: () => 1, top: () => 1 },
  disc: { x: box(-1, 1), y: box(-1, 1), support: (x) => { const h = Math.sqrt(Math.max(0, 1 - x * x)); return [-h, h] }, f: () => 1 / Math.PI, top: () => 1 / Math.PI },
  /** Break a stick at x, then break the left piece at y. */
  stick: { x: box(0, 1), y: box(0, 1), support: (x) => [0, x], f: (x) => 1 / Math.max(1e-9, x), top: () => 5 },
  /** Evenly over the triangle below the line x + y = 1. */
  corner: { x: box(0, 1), y: box(0, 1), support: (x) => [0, 1 - x], f: () => 2, top: () => 2 },
  ramp: { x: box(0, 1), y: box(0, 1), support: box(0, 1), f: (x, y) => x + y, top: () => 2 },
  bell: { x: box(-3, 3), y: box(-3, 3), support: box(-7, 7), f: (x, y, s) => { const q = 1 - s.rho ** 2; return Math.exp(-(x * x - 2 * s.rho * x * y + y * y) / (2 * q)) / (2 * Math.PI * Math.sqrt(q)) }, top: (s) => 1 / (2 * Math.PI * Math.sqrt(1 - s.rho ** 2)) },
  /** Two waits without memory, with the rates a and b. */
  race: { x: (s) => [0, s.to], y: (s) => [0, s.to], support: (_, s) => [0, Math.max(s.to, 30 / s.b)], f: (x, y, s) => s.a * s.b * Math.exp(-s.a * x - s.b * y), top: (s) => s.a * s.b },
} satisfies Record<string, Land>
export type LandName = keyof typeof LANDS
export type Region = 'above' | 'sum' | 'apart' | 'max'
export interface CarpetSetup {
  kind: LandName
  set?: Set
  sliders?: Range[]
  /** Where the slice starts. Left out: no slice, only a region. */
  slice?: { value: number; step: number }
  /** A marked part: y > x, x + y at most t, |x − y| at most t, both at most t. t is a slider or in set. */
  region?: Region
  goal?: { text: string; x?: Window; stretched?: boolean; chance?: Window; set?: Record<string, Window> }
}
export const land = (k: LandName) => LANDS[k] as Land
export const inLand = (k: LandName, x: number, y: number, s: Set) => { const [a, b] = land(k).support(x, s); return y >= a && y <= b ? land(k).f(x, y, s) : 0 }
/** How much of the slice at x lies between two heights. */
const along = (k: LandName, x: number, s: Set, lo = -Infinity, hi = Infinity) => { const [a, b] = land(k).support(x, s); return area((y) => land(k).f(x, y, s), Math.max(a, lo), Math.min(b, hi), k === 'bell' || k === 'race' ? 160 : 8) }
/** The density of the first number alone: all of its slice. */
export const margin = (k: LandName, x: number, s: Set) => along(k, x, s)
/** The density of the second number alone, by collecting it from every slice. */
export function marginY(k: LandName, y: number, s: Set) {
  const [a, b] = land(k).x(s)
  const far = k === 'bell' ? ([-7, 7] as Window) : k === 'race' ? ([0, Math.max(b, 30 / s.a)] as Window) : ([a, b] as Window)
  // Midpoints, because some lands have an edge or a peak right at the border.
  const n = 2000
  const h = (far[1] - far[0]) / n
  let t = 0
  for (let i = 0; i < n; i++) t += inLand(k, far[0] + (i + 0.5) * h, y, s)
  return t * h
}
export const inRegion = (r: Region, x: number, y: number, t: number) => (r === 'above' ? y > x : r === 'sum' ? x + y <= t : r === 'apart' ? Math.abs(x - y) <= t : x <= t && y <= t)
export function regionChance(p: CarpetSetup, now: Set = {}) {
  const s = { ...p.set, ...now }
  const { t = 0 } = s
  const [a, b] = p.kind === 'bell' ? [-7, 7] : p.kind === 'race' ? [0, 30 / Math.min(s.a, s.b)] : land(p.kind).x(s)
  const piece = (x: number): Window => (p.region === 'above' ? [x, Infinity] : p.region === 'sum' ? [-Infinity, t - x] : p.region === 'apart' ? [x - t, x + t] : [-Infinity, x <= t ? t : -Infinity])
  const n = 1200
  const h = (b - a) / n
  let total = 0
  for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * h; const [lo, hi] = piece(x); total += along(p.kind, x, s, lo, hi) }
  return total * h
}
export function carpetSolved(p: CarpetSetup, now: Set, x: number | undefined, stretched: boolean) {
  const g = p.goal
  if (!g) return false
  const s: Set = { ...p.set, ...now }
  return Object.entries(g.set ?? {}).every(([q, w]) => within(s[q], w)) && (!g.x || (x !== undefined && within(x, g.x))) && (!g.stretched || stretched) && (!g.chance || within(regionChance(p, now), g.chance))
}
const slicesOf = (p: CarpetSetup, s: Set) => { if (!p.slice) return [undefined]; const [a, b] = land(p.kind).x({ ...p.set, ...s }); return Array.from({ length: Math.round((b - a) / p.slice.step) + 1 }, (_, i) => a + i * p.slice!.step) }
export const carpetGoal = (p: CarpetSetup): Verdict => judge(carpetSolved(p, starts(p.sliders), p.slice?.value, false), () => settings(p.sliders).some((s) => slicesOf(p, s).some((x) => carpetSolved(p, s, x, true))))

/* A belief about a chance (beta) or about a rate (gamma), and what each new piece of news does to it. */
export interface LearnSetup {
  kind: 'beta' | 'gamma'
  /** beta: hits and misses + 1. gamma: arrivals, and the time they took. */
  a: number
  b: number
  /** Gamma only: the largest rate shown. */
  to?: number
  /** Gamma only: how much time one press adds. */
  time?: number
  /** Draw the news from a hidden truth, instead of choosing it. */
  truth?: number
  goal?: { text: string; mean?: Window; sd?: Window; n?: number }
}
/** The share of the beta distribution below x (continued fraction). */
export function betaBelow(x: number, a: number, b: number): number {
  if (x <= 0) return 0
  if (x >= 1) return 1
  if (x > (a + 1) / (a + b + 2)) return 1 - betaBelow(1 - x, b, a)
  const front = Math.exp(a * Math.log(x) + b * Math.log(1 - x)) / (a * betaArea(a, b))
  let [c, d, f] = [1, 1 - ((a + b) * x) / (a + 1), 0]
  d = 1 / (Math.abs(d) < 1e-30 ? 1e-30 : d)
  f = d
  for (let m = 1; m < 300; m++) {
    const even = (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m))
    d = 1 / (1 + even * d); c = 1 + even / c; f *= c * d
    const odd = (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1))
    d = 1 / (1 + odd * d); c = 1 + odd / c
    const step = c * d
    f *= step
    if (Math.abs(step - 1) < 1e-15) break
  }
  return front * f
}
/** The logarithm of the gamma function, which itself soon gets too large to write down. */
export const logGamma = (x: number): number => (x > 100 ? (x - 0.5) * Math.log(x) - x + 0.5 * Math.log(2 * Math.PI) + 1 / (12 * x) - 1 / (360 * x ** 3) : Math.log(gamma(x)))
/** ∫ x^(a−1) (1−x)^(b−1) dx. */
export const betaArea = (a: number, b: number) => Math.exp(logGamma(a) + logGamma(b) - logGamma(a + b))
export const betaAt = (x: number, a: number, b: number) => (x < 0 || x > 1 || (x === 0 && a < 1) || (x === 1 && b < 1) ? 0 : (x ** (a - 1) * (1 - x) ** (b - 1)) / betaArea(a, b))
export const gammaAt = (x: number, a: number, rate: number) => (x <= 0 ? (a === 1 && x === 0 ? rate : 0) : Math.exp(a * Math.log(rate) + (a - 1) * Math.log(x) - rate * x - logGamma(a)))
/** The share of the gamma distribution below x, by strips. */
export const gammaBelow = (x: number, a: number, rate: number) => area((v) => gammaAt(v, a, rate), 0, x, 2000)
export const learnAt = (kind: 'beta' | 'gamma', a: number, b: number) => (kind === 'beta' ? { mean: a / (a + b), sd: Math.sqrt((a * b) / ((a + b) ** 2 * (a + b + 1))) } : { mean: a / b, sd: Math.sqrt(a) / b })
export const learnPdf = (kind: 'beta' | 'gamma', x: number, a: number, b: number) => (kind === 'beta' ? betaAt(x, a, b) : gammaAt(x, a, b))
/** The middle 95 in 100 of the belief. */
export function middle(kind: 'beta' | 'gamma', a: number, b: number): Window {
  const below = (x: number) => (kind === 'beta' ? betaBelow(x, a, b) : gammaBelow(x, a, b))
  const find = (p: number) => { let [lo, hi] = [0, kind === 'beta' ? 1 : (a + 12 * Math.sqrt(a) + 12) / b]; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (below(m) < p) lo = m; else hi = m } return (lo + hi) / 2 }
  return [find(0.025), find(0.975)]
}
export function learnSolved(p: LearnSetup, a: number, b: number, n: number) {
  const g = p.goal
  if (!g) return false
  const now = learnAt(p.kind, a, b)
  return n >= (g.n ?? 0) && within(now.mean, g.mean) && within(now.sd, g.sd)
}
export const learnGoal = (p: LearnSetup): Verdict =>
  judge(learnSolved(p, p.a, p.b, 0), () => {
    if (p.truth !== undefined) return !p.goal?.mean && !p.goal?.sd && (p.goal?.n ?? 0) > 0
    for (let n = 1; n <= 60; n++) for (let k = 0; k <= n; k++) if (learnSolved(p, p.a + k, p.b + (n - k) * (p.kind === 'beta' ? 1 : (p.time ?? 1)), n)) return true
    return false
  })

/* Adding is smearing: one curve is pulled over the other. */
export interface SmearSetup { f: { kind: CurveName; set: Set }; g: { kind: CurveName; set: Set }; from: number; to: number; t: { min: number; max: number; step: number; value: number }; goal?: { text: string; t?: Window } }
const pdfOf = (c: { kind: CurveName; set: Set }, x: number) => curve(c.kind).pdf(x, c.set)
/** Where a curve is above 0. */
const reach = (c: { kind: CurveName; set: Set }): Window => (c.kind === 'uniform' || c.kind === 'triangle' ? [c.set.a, c.set.b] : ['expo', 'nth', 'last', 'rayleigh', 'lognormal', 'weibull', 'squared'].includes(c.kind) ? [0, c.kind === 'squared' ? 1 : Infinity] : [-Infinity, Infinity])
/** The density of the sum at t: for every x, f there and g at what is still missing. */
export function smearAt(p: Pick<SmearSetup, 'f' | 'g' | 'from' | 'to'>, t: number) {
  // Only where both curves can be: a jump inside the range would cost accuracy.
  const [f, g] = [reach(p.f), reach(p.g)]
  const wide = p.to - p.from
  const [a, b] = [Math.max(p.from - wide, f[0], t - g[1]), Math.min(p.to + wide, f[1], t - g[0])]
  if (!(b > a)) return 0
  const n = 1500
  const h = (b - a) / n
  let s = 0
  for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * h; s += pdfOf(p.f, x) * pdfOf(p.g, t - x) }
  return s * h
}
export const smearSolved = (p: SmearSetup, t: number) => !!p.goal && within(t, p.goal.t)
export const smearGoal = (p: SmearSetup): Verdict => judge(smearSolved(p, p.t.value), () => settings([{ param: 't', ...p.t }]).some((s) => smearSolved(p, s.t)))

/* A random number sent through a function: narrow strips become wide and thin, or narrow and tall. */
export const BENDS = {
  square: { g: (x: number) => x * x, slope: (x: number) => 2 * x, back: (y: number) => (y > 0 ? [Math.sqrt(y), -Math.sqrt(y)] : []) },
  exp: { g: (x: number) => Math.exp(x), slope: (x: number) => Math.exp(x), back: (y: number) => (y > 0 ? [Math.log(y)] : []) },
  tan: { g: (x: number) => Math.tan(x), slope: (x: number) => 1 + Math.tan(x) ** 2, back: (y: number) => [Math.atan(y)] },
  root: { g: (x: number) => Math.sqrt(Math.max(0, x)), slope: (x: number) => 1 / (2 * Math.sqrt(Math.max(1e-12, x))), back: (y: number) => (y >= 0 ? [y * y] : []) },
  double: { g: (x: number) => 2 * x, slope: () => 2, back: (y: number) => [y / 2] },
  turn: { g: (x: number) => 1 / x, slope: (x: number) => -1 / (x * x), back: (y: number) => (y !== 0 ? [1 / y] : []) },
}
export type BendName = keyof typeof BENDS
export interface StretchSetup { kind: CurveName; set: Set; bend: BendName; x: { min: number; max: number; step: number; value: number }; y: Window; goal?: { text: string; x?: Window; slope?: Window } }
/** The density after the bend: collected from every x that leads to y, divided by how much the bend stretches there. */
export const bent = (p: Pick<StretchSetup, 'kind' | 'set' | 'bend'>, y: number) => add(BENDS[p.bend].back(y).map((x) => { const s = Math.abs(BENDS[p.bend].slope(x)); return s > 1e-9 ? curve(p.kind).pdf(x, p.set) / s : 0 }))
export const stretchSolved = (p: StretchSetup, x: number) => !!p.goal && within(x, p.goal.x) && within(Math.abs(BENDS[p.bend].slope(x)), p.goal.slope)
export const stretchGoal = (p: StretchSetup): Verdict => judge(stretchSolved(p, p.x.value), () => settings([{ param: 'x', ...p.x }]).some((s) => stretchSolved(p, s.x)))

/* Groups of values: one guess for each group, or the spread inside the groups against the spread between them. */
export interface ColumnsSetup {
  groups: { name: string; dots: number[] }[]
  range: Window
  snap: number
  /** guess: one handle per group for a guess. split: the handles lift whole groups. */
  mode: 'guess' | 'split'
  /** Guesses to begin with (mode guess). */
  start?: number[]
  goal?: { text: string; best?: boolean; between?: Window; share?: Window }
}
export const costOfGuesses = (groups: number[][], guess: number[]) => average(groups.flatMap((d, i) => d.map((v) => (v - guess[i]) ** 2)))
/** All variance = the average variance inside the groups + the variance of their averages, both weighted by size. */
export function split(groups: number[][]) {
  const all = groups.flat()
  const mean = average(all)
  const inside = add(groups.map((d) => add(d.map((v) => (v - average(d)) ** 2)))) / all.length
  const between = add(groups.map((d) => d.length * (average(d) - mean) ** 2)) / all.length
  return { mean, inside, between, total: average(all.map((v) => (v - mean) ** 2)), share: inside + between > 1e-12 ? between / (inside + between) : 0 }
}
export const lifted = (p: ColumnsSetup, by: number[]) => p.groups.map((g, i) => g.dots.map((v) => v + by[i]))
export function columnsSolved(p: ColumnsSetup, at: number[]) {
  const g = p.goal
  if (!g) return false
  if (p.mode === 'guess') { const dots = p.groups.map((x) => x.dots); return !!g.best && costOfGuesses(dots, at) <= costOfGuesses(dots, dots.map((d) => Math.round(average(d) / p.snap) * p.snap)) + 1e-9 }
  const s = split(lifted(p, at))
  return within(s.between, g.between) && within(s.share, g.share)
}
export const columnsStart = (p: ColumnsSetup) => (p.mode === 'guess' ? (p.start ?? p.groups.map(() => (p.range[0] + p.range[1]) / 2)) : p.groups.map(() => 0))
export const columnsGoal = (p: ColumnsSetup): Verdict =>
  judge(columnsSolved(p, columnsStart(p)), () => {
    if (p.mode === 'guess') return true
    // Each group can go as far as all of its points stay in the picture.
    const ways = p.groups.map((g) => { const [lo, hi] = [p.range[0] - Math.min(...g.dots), p.range[1] - Math.max(...g.dots)]; return Array.from({ length: Math.floor((hi - Math.ceil(lo / p.snap) * p.snap) / p.snap) + 1 }, (_, i) => Math.ceil(lo / p.snap) * p.snap + i * p.snap) })
    return ways.reduce<number[][]>((all, w) => all.flatMap((a) => w.map((v) => [...a, v])), [[]]).some((by) => columnsSolved(p, by))
  })
/** Every dot is inside the picture. */
export const columnsSound = (p: ColumnsSetup) => p.groups.every((g) => g.dots.length > 0 && g.dots.every((v) => v >= p.range[0] && v <= p.range[1]))

/** How likely a linked pair of bells is given one of them: used by the pictures and the tests. */
export const givenBell = (y: number, x: number, rho: number) => phi((y - rho * x) / Math.sqrt(1 - rho ** 2)) / Math.sqrt(1 - rho ** 2)
/** One pair of linked bells, made from two calm ones. */
export const drawPair = (rho: number, r: Random): Pt => { const [d, w] = [Math.sqrt(-2 * Math.log(1 - r())), 2 * Math.PI * r()]; const [u, v] = [d * Math.cos(w), d * Math.sin(w)]; return [u, rho * u + Math.sqrt(1 - rho ** 2) * v] }
export const bothAbove = (z: number) => 1 - Phi(z)
