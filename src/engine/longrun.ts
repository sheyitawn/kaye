/* In the long run: the maths behind the pictures of maths unit 10, first half (limits, averages, sums, growth, intervals). */
import type { Range } from './chance'
import { phi, Phi, studentBelow } from './curves'
import type { Verdict } from './nearest'
import type { Random } from './numbers'
import type { Pt } from './plotModels'

type Set = Record<string, number>
type Window = [number, number]
export const judge = (start: boolean, reachable: () => boolean): Verdict => (start ? 'solved at the start' : reachable() ? 'open' : 'impossible')
export const starts = (sliders: Range[] = []): Set => Object.fromEntries(sliders.map((s) => [s.param, s.value]))
export function settings(sliders: Range[] = []): Set[] {
  return sliders.reduce<Set[]>((all, s) => all.flatMap((set) => Array.from({ length: Math.round((s.max - s.min) / s.step) + 1 }, (_, i) => ({ ...set, [s.param]: s.min + i * s.step }))), [{}])
}
/** Is there a setting that passes? Tries them all, but spread out, so that a hit comes early. */
export function anySetting(sliders: Range[] | undefined, ok: (set: Set) => boolean) {
  const all = settings(sliders), n = all.length
  let jump = Math.max(1, Math.round(n * 0.618))
  const shared = (a: number, b: number): number => (b ? shared(b, a % b) : a)
  while (shared(n, jump) > 1) jump++
  for (let i = 0, at = 0; i < n; i++, at = (at + jump) % n) if (ok(all[at])) return true
  return false
}
export const within = (v: number, w?: Window) => !w || (v >= w[0] - 1e-9 && v <= w[1] + 1e-9)
const add = (l: number[]) => l.reduce((a, b) => a + b, 0)
/** One draw from the bell with average 0 and spread 1. */
export const bell = (r: Random) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())

/* A bent rule, and two values: the rule at the average against the average of the rule. */
export const RULES = {
  square: (x) => x * x,
  cube: (x) => x ** 3,
  inverse: (x) => 1 / x,
  root: (x) => Math.sqrt(x),
  log: (x) => Math.log2(x),
  double: (x) => 2 ** x,
  line: (x) => x,
} satisfies Record<string, (x: number) => number>
export type RuleName = keyof typeof RULES
export interface BendSetup {
  rule: RuleName
  /** The rule is multiplied by this: 60 turns hours into minutes. */
  times?: number
  from: number
  to: number
  snap: number
  start: Window
  /** The chance of the right-hand value, half if left out. As a slider: `w`. */
  w?: { min: number; max: number; step: number; value: number }
  goal?: { text: string; gap?: Window; mean?: Window; ends?: Window; w?: Window }
}
export function bendAt(p: Pick<BendSetup, 'rule' | 'times'>, [a, b]: Window, w = 0.5) {
  const g = (x: number) => (p.times ?? 1) * RULES[p.rule](x)
  const mean = (1 - w) * a + w * b
  const [inside, outside] = [g(mean), (1 - w) * g(a) + w * g(b)]
  return { mean, inside, outside, gap: outside - inside }
}
export function bendSolved(p: BendSetup, ends: Window, w = p.w?.value ?? 0.5) {
  const g = p.goal
  if (!g) return false
  const c = bendAt(p, ends, w)
  return within(c.gap, g.gap) && within(c.mean, g.mean) && within(w, g.w) && (!g.ends || g.ends.every((e, i) => Math.abs(e - ends[i]) < p.snap / 2))
}
const steps = (from: number, to: number, snap: number) => Array.from({ length: Math.round((to - from) / snap) + 1 }, (_, i) => from + i * snap)
export const bendGoal = (p: BendSetup): Verdict => judge(bendSolved(p, p.start), () => {
  const at = steps(p.from, p.to, p.snap)
  return (p.w ? steps(p.w.min, p.w.max, p.w.step) : [0.5]).some((w) => at.some((a) => at.some((b) => b >= a && bendSolved(p, [a, b], w))))
})

/* Counters in columns. Read as a pile of values (how much can lie far out?) or as chances (how surprised will you be?). */
export interface StacksSetup {
  /** beyond: values far from the average, counted in spreads. high: values from `from` on, none below 0. surprise: the counters are the truth. belief: the truth is given, the counters are what you believe. */
  mode: 'beyond' | 'high' | 'surprise' | 'belief'
  names: string[]
  /** What each column stands for, in the modes beyond and high. */
  at?: number[]
  start: number[]
  /** beyond: at least this many spreads off. high: at least this value. */
  from?: number
  truth?: number[]
  goal?: { text: string; share?: Window; mean?: Window; average?: Window }
}
const bits = (p: number) => Math.log2(1 / p)
/** The average surprise in bits, if things happen with the chances p and you believed q. */
export const surprise = (p: number[], q: number[] = p) => add(p.map((x, i) => (x > 0 ? x * bits(q[i]) : 0)))
export function stacksAt(p: StacksSetup, count: number[]) {
  const n = add(count)
  const share = count.map((c) => c / n)
  const at = p.at ?? []
  const mean = add(share.map((s, i) => s * (at[i] ?? 0)))
  const sd = Math.sqrt(add(share.map((s, i) => s * ((at[i] ?? 0) - mean) ** 2)))
  const k = p.from ?? 2
  const out = at.map((x) => (p.mode === 'beyond' ? sd > 1e-12 && Math.abs(x - mean) >= k * sd - 1e-9 : x >= k - 1e-9))
  return {
    n, share, mean, sd, out,
    beyond: add(share.filter((_, i) => out[i])),
    /** The most that can lie out there, whatever the values are. */
    limit: Math.min(1, p.mode === 'beyond' ? 1 / k ** 2 : mean / k),
    average: p.mode === 'belief' ? surprise(p.truth!, share) : surprise(share),
    least: p.truth ? surprise(p.truth) : 0,
  }
}
export function stacksSolved(p: StacksSetup, count: number[]) {
  const g = p.goal
  if (!g || add(count) !== add(p.start)) return false
  const s = stacksAt(p, count)
  return within(s.beyond, g.share) && within(s.mean, g.mean) && within(s.average, g.average)
}
/** Every way to put n counters in k columns. */
export function piles(n: number, k: number): number[][] {
  return k === 1 ? [[n]] : Array.from({ length: n + 1 }, (_, i) => piles(n - i, k - 1).map((rest) => [i, ...rest])).flat()
}
export const stacksGoal = (p: StacksSetup): Verdict => judge(stacksSolved(p, p.start), () => piles(add(p.start), p.names.length).some((c) => stacksSolved(p, c)))

/* Averages in the long run, and what they hide. */
export const DRAWS = {
  coin: { mean: 0.5, sd: 0.5, one: (r) => (r() < 0.5 ? 1 : 0) },
  die: { mean: 3.5, sd: Math.sqrt(35 / 12), one: (r) => 1 + Math.floor(6 * r()) },
  /** Minutes until the next danfo, ten on average. */
  wait: { mean: 10, sd: 10, one: (r) => -10 * Math.log(1 - r()) },
  /** Where a lamp that turns at random hits a long wall. No average exists. */
  lamp: { mean: NaN, sd: NaN, one: (r) => Math.tan(Math.PI * (r() - 0.5)) },
} satisfies Record<string, { mean: number; sd: number; one: (r: Random) => number }>
export type DrawName = keyof typeof DRAWS
export type SettleView = 'share' | 'lead'
export interface SettleSetup {
  kind: DrawName
  runs?: number
  views: SettleView[]
  /** The share view shows from here to here. */
  y: Window
  /** Draw two spreads of the average as a funnel. */
  funnel?: boolean
  goal?: { text: string; n: number; views?: SettleView[] }
}
export const settleSolved = (p: SettleSetup, n: number, seen: SettleView[]) => !!p.goal && n >= p.goal.n && (p.goal.views ?? []).every((v) => seen.includes(v))
export const settleGoal = (p: SettleSetup): Verdict => judge(settleSolved(p, 0, [p.views[0]]), () => p.goal!.n <= 20000 && (p.goal!.views ?? []).every((v) => p.views.includes(v)))
/** How many readings Chebyshev asks for, so that the average is at least `off` away with a chance of at most `miss`. */
export const readingsFor = (sd: number, off: number, miss: number) => Math.ceil(sd ** 2 / (off ** 2 * miss) - 1e-9)

/* Rain on a map: an area from the share of drops that fall inside. */
export const PONDS = {
  /** The circle with radius 1. */
  disc: { box: [-1, 1, -1, 1], in: (x, y) => x * x + y * y <= 1, area: Math.PI },
  /** A pond with bays: its edge lies 0.62 + 0.2 sin 3a + 0.1 cos 5a from the middle. Half the average of the square, times 2π. */
  pond: { box: [-1, 1, -1, 1], in: (x, y) => Math.hypot(x, y) <= pondEdge(Math.atan2(y, x)), area: Math.PI * (0.62 ** 2 + 0.2 ** 2 / 2 + 0.1 ** 2 / 2) },
  /** Below the bell curve between 0 and 2, in a box that is 0.4 high. */
  bell: { box: [0, 2, 0, 0.4], in: (x, y) => y <= phi(x), area: Phi(2) - 0.5 },
} satisfies Record<string, { box: [number, number, number, number]; in: (x: number, y: number) => boolean; area: number }>
export function pondEdge(a: number) { return 0.62 + 0.2 * Math.sin(3 * a) + 0.1 * Math.cos(5 * a) }
export type PondName = keyof typeof PONDS
export interface RainSetup { shape: PondName; scale?: number; unit?: string; goal?: { text: string; n: number } }
export const boxArea = (s: PondName) => { const [a, b, c, d] = PONDS[s].box; return (b - a) * (d - c) }
export const rainSolved = (p: RainSetup, n: number) => !!p.goal && n >= p.goal.n
export const rainGoal = (p: RainSetup): Verdict => judge(rainSolved(p, 0), () => p.goal!.n <= 50000)
/** The usual error of the estimated area after n drops. */
export const rainError = (s: PondName, n: number) => { const q = PONDS[s].area / boxArea(s); return boxArea(s) * Math.sqrt((q * (1 - q)) / n) }

/* The sum of n equal pieces, exactly, next to the bell with the same average and spread. */
export const PIECES = {
  coin: [0.5, 0.5],
  die: [0, 1, 1, 1, 1, 1, 1].map((v) => v / 6),
  /** Nearly always nothing. */
  rare: [0.95, 0.05],
  /** Low or high, hardly anything between. */
  humps: [0.3, 0.15, 0.05, 0, 0, 0, 0.05, 0.15, 0.3],
  /** Each value half as likely as the one before. */
  lopsided: Array.from({ length: 13 }, (_, i) => (i < 12 ? 2 ** -(i + 1) : 2 ** -12)),
} satisfies Record<string, number[]>
export type PieceName = keyof typeof PIECES
export function sumOf(kind: PieceName, n: number) {
  const one: number[] = PIECES[kind]
  let all = [1]
  for (let k = 0; k < n; k++) {
    const next = Array<number>(all.length + one.length - 1).fill(0)
    all.forEach((a, i) => one.forEach((b, j) => (next[i + j] += a * b)))
    all = next
  }
  const mean = n * add(one.map((v, i) => v * i))
  const sd = Math.sqrt(n * (add(one.map((v, i) => v * i * i)) - (mean / n) ** 2))
  // The largest gap between the stairs of the sum and the S-curve of the bell, read half a step on.
  let [stairs, gap] = [0, 0]
  all.forEach((v, i) => { stairs += v; gap = Math.max(gap, Math.abs(stairs - Phi((i + 0.5 - mean) / sd))) })
  return { p: all, mean, sd, gap }
}
export interface SumsSetup { kinds: PieceName[]; n: { min: number; max: number; value: number }; goal?: { text: string; kind?: PieceName; gap?: Window; n?: Window; first?: boolean } }
export function sumsSolved(p: SumsSetup, kind: PieceName, n: number) {
  const g = p.goal
  if (!g || (g.kind && kind !== g.kind) || !within(n, g.n) || !within(sumOf(kind, n).gap, g.gap)) return false
  // `first`: no smaller n will do.
  return !g.first || n === p.n.min || !within(sumOf(kind, n - 1).gap, g.gap)
}
export const sumsGoal = (p: SumsSetup): Verdict => judge(sumsSolved(p, p.kinds[0], p.n.value), () => p.kinds.some((k) => steps(p.n.min, p.n.max, 1).some((n) => sumsSolved(p, k, n))))

/* Every round you stake a share f of what you have. It grows by `up` or shrinks by `down`, both equally likely. */
export interface StakeSetup { up: number; down: number; rounds: number; f: { min: number; max: number; step: number; value: number }; goal?: { text: string; f?: Window; played?: number } }
export function stakeAt({ up, down }: Pick<StakeSetup, 'up' | 'down'>, f: number) {
  const typical = Math.sqrt((1 + f * up) * (1 - f * down))
  return { average: 1 + (f * (up - down)) / 2, typical, best: (up - down) / (2 * up * down) }
}
export const stakeSolved = (p: StakeSetup, f: number, played: number) => !!p.goal && within(f, p.goal.f) && played >= (p.goal.played ?? 0)
export const stakeGoal = (p: StakeSetup): Verdict => judge(stakeSolved(p, p.f.value, 0), () => steps(p.f.min, p.f.max, p.f.step).some((f) => stakeSolved(p, f, 1000)))

/* Teams measure the same thing, each a few times, and each gives a range: average ± factor · S/√n. */
export interface CoverSetup {
  n: number
  /** The teams know the true spread and don't have to estimate it. */
  known?: boolean
  factor: { min: number; max: number; step: number; value: number }
  truth: number
  sd: number
  unit: string
  what: string
  goal?: { text: string; share?: Window; teams?: number }
}
/** The share of teams whose range holds the truth. */
export const coverShare = (p: Pick<CoverSetup, 'n' | 'known'>, factor: number) => (p.known ? 2 * Phi(factor) - 1 : 2 * studentBelow(factor, p.n - 1) - 1)
export function team(p: Pick<CoverSetup, 'n' | 'known' | 'truth' | 'sd'>, r: Random) {
  const x = Array.from({ length: p.n }, () => p.truth + p.sd * bell(r))
  const mean = add(x) / p.n
  const s = p.known ? p.sd : Math.sqrt(add(x.map((v) => (v - mean) ** 2)) / (p.n - 1))
  return { mean, half: s / Math.sqrt(p.n) }
}
export const coverSolved = (p: CoverSetup, factor: number, teams: number) => !!p.goal && within(coverShare(p, factor), p.goal.share) && teams >= (p.goal.teams ?? 0)
export const coverGoal = (p: CoverSetup): Verdict => judge(coverSolved(p, p.factor.value, 0), () => steps(p.factor.min, p.factor.max, p.factor.step).some((f) => coverSolved(p, f, 100000)))

/** A path of averages, thinned so that the picture stays light. */
export const thin = (path: Pt[], most = 400) => (path.length > most ? path.filter((_, i) => i % 2 === 0 || i === path.length - 1) : path)
