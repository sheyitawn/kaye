/* One step after another: the maths behind the pictures of maths unit 10, second half (chains, page ranks, sampling by wandering, Poisson processes). */
import type { Range } from './chance'
import { phi } from './curves'
import { bell, judge, settings, starts, within } from './longrun'
import type { Verdict } from './nearest'
import type { Random } from './numbers'
import type { Pt } from './plotModels'

type Set = Record<string, number>
type Window = [number, number]
const add = (l: number[]) => l.reduce((a, b) => a + b, 0)

/* A chain: places, and the chance of every step between them. Row i of q says where you go from place i. */
export interface WanderSetup {
  names: string[]
  /** Where the places stand in the picture, 0 to 1 both ways, y upwards. */
  at: Pt[]
  q: number[][]
  /** A slider may set the chance of one step; the rest of that row stays where it is. */
  sliders?: Range[]
  moves?: Record<string, [number, number]>
  first?: number
  /** walk: one walker. crowd: the chances themselves, step by step. pick: tap places. flows: how much goes each way at rest. */
  view: 'walk' | 'crowd' | 'pick' | 'flows'
  goal?: { text: string; steps?: number; pick?: number[]; rest?: number[]; near?: number; back?: boolean }
}
export function rows(p: Pick<WanderSetup, 'q' | 'moves'>, set: Set = {}) {
  const q = p.q.map((r) => [...r])
  for (const [k, [i, j]] of Object.entries(p.moves ?? {})) if (set[k] !== undefined) { q[i][i] += q[i][j] - set[k]; q[i][j] = set[k] }
  return q
}
export const stepOn = (t: number[], q: number[][]) => t.map((_, j) => add(t.map((v, i) => v * q[i][j])))
/** The chances after n steps, from the place `first`. */
export function chancesAfter(q: number[][], first: number, n: number) {
  let t = q.map((_, i): number => (i === first ? 1 : 0))
  for (let k = 0; k < n; k++) t = stepOn(t, q)
  return t
}
/** From i, which places can be reached at all, in one step or more? */
export function reach(q: number[][], i: number) {
  const seen = new Set<number>()
  const go = (a: number) => q[a].forEach((v, b) => { if (v > 1e-12 && !seen.has(b)) { seen.add(b); go(b) } })
  go(i)
  return seen
}
/** Places that you leave for good at some point: you can get somewhere from which there's no way back. */
export const lost = (q: number[][]) => q.map((_, i) => i).filter((i) => [...reach(q, i)].some((j) => !reach(q, j).has(i)))
/** Every place can be reached from every place. */
export const whole = (q: number[][]) => q.every((_, i) => reach(q, i).size === q.length)
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
/** The step length that all round trips from i share. */
export function period(q: number[][], i: number) {
  let [t, d] = [q.map((_, j) => j === i), 0]
  for (let n = 1; n <= 2 * q.length * q.length + 2; n++) { t = q.map((_, j) => t.some((on, a) => on && q[a][j] > 1e-12)); if (t[i]) d = gcd(d, n) }
  return d
}
/** The shares that a step leaves as they are, if there is only one such set: from s Q = s and a total of 1. */
export function resting(q: number[][]) {
  const n = q.length
  const m = q.map((_, j) => [...q.map((r, i) => (j === n - 1 ? 1 : r[j] - (i === j ? 1 : 0))), j === n - 1 ? 1 : 0])
  for (let c = 0; c < n; c++) {
    const p = m.slice(c).reduce((best, r, i) => (Math.abs(r[c]) > Math.abs(m[best][c]) ? i + c : best), c)
    if (Math.abs(m[p][c]) < 1e-11) return undefined
    ;[m[c], m[p]] = [m[p], m[c]]
    for (let r = 0; r < n; r++) if (r !== c) { const f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k] }
  }
  return m.map((r, i) => r[n] / r[i])
}
/** Does as much go from i to j as from j to i, for every pair? */
export function balanced(q: number[][]) { const s = resting(q); return !!s && q.every((r, i) => r.every((v, j) => Math.abs(s[i] * v - s[j] * q[j][i]) < 1e-9)) }
export function pickRow(row: number[], r: Random) { let u = r(); for (let j = 0; j < row.length; j++) { u -= row[j]; if (u < 0) return j } return row.length - 1 }
export function walk(q: number[][], from: number, n: number, r: Random) { const path: number[] = []; for (let k = 0, i = from; k < n; k++) path.push((i = pickRow(q[i], r))); return path }
export interface WanderNow { steps: number; pick: number[] }
export function wanderSolved(p: WanderSetup, set: Set, now: WanderNow) {
  const g = p.goal
  if (!g) return false
  const q = rows(p, set)
  if (g.steps !== undefined && now.steps < g.steps) return false
  if (g.pick && !(g.pick.length === now.pick.length && g.pick.every((i) => now.pick.includes(i)))) return false
  if (g.rest) { const s = resting(q); if (!s || s.some((v, i) => Math.abs(v - g.rest![i]) > 0.005)) return false }
  if (g.near !== undefined) { const s = resting(q); if (!s || chancesAfter(q, p.first ?? 0, now.steps).some((v, i) => Math.abs(v - s[i]) > g.near!)) return false }
  return !g.back || balanced(q)
}
export const wanderGoal = (p: WanderSetup): Verdict => judge(wanderSolved(p, starts(p.sliders), { steps: 0, pick: [] }), () => settings(p.sliders).some((s) => wanderSolved(p, s, { steps: p.view === 'crowd' ? 60 : 100000, pick: p.goal!.pick ?? [] })))
/** Rows add up to 1, whatever the sliders say. */
export const wanderSound = (p: WanderSetup) => settings(p.sliders).every((s) => rows(p, s).every((r) => Math.abs(add(r) - 1) < 1e-9 && r.every((v) => v >= -1e-9)))

/* Pages that link to each other, and someone who clicks at random. */
export interface PagesSetup { names: string[]; at: Pt[]; links: [number, number][]; follow: { min: number; max: number; step: number; value: number }; goal?: { text: string; top?: number; changes?: number; fixed?: [number, number][] } }
/** The chain of the surfer: with the chance f a random link of the page, otherwise any page. A page without links leads everywhere. */
export function surfer(n: number, links: [number, number][], f: number) {
  return Array.from({ length: n }, (_, i) => { const out = links.filter((l) => l[0] === i).map((l) => l[1]); return Array.from({ length: n }, (_, j) => (out.length ? (f * (out.includes(j) ? 1 : 0)) / out.length : f / n) + (1 - f) / n) })
}
export function ranks(n: number, links: [number, number][], f: number) {
  const q = surfer(n, links, f)
  let t = Array<number>(n).fill(1 / n)
  for (let k = 0; k < 400; k++) t = stepOn(t, q)
  return t
}
export const sameLink = (a: [number, number], b: [number, number]) => a[0] === b[0] && a[1] === b[1]
export const changed = (p: PagesSetup, links: [number, number][]) => links.filter((l) => !p.links.some((o) => sameLink(l, o))).length + p.links.filter((l) => !links.some((o) => sameLink(l, o))).length
export function pagesSolved(p: PagesSetup, links: [number, number][], f: number) {
  const g = p.goal
  if (!g) return false
  const r = ranks(p.names.length, links, f)
  return (g.top === undefined || r.every((v, i) => i === g.top || v < r[g.top!] - 1e-9)) && changed(p, links) <= (g.changes ?? 99)
}
/** May this link be changed? Links that start on the page you want to push are yours; `fixed` ones are not. */
export const toggle = (links: [number, number][], l: [number, number]) => (links.some((o) => sameLink(o, l)) ? links.filter((o) => !sameLink(o, l)) : [...links, l])
export const pagesGoal = (p: PagesSetup): Verdict => judge(pagesSolved(p, p.links, p.follow.value), () => {
  const n = p.names.length
  const all = Array.from({ length: n * n }, (_, k): [number, number] => [Math.floor(k / n), k % n]).filter(([a, b]) => a !== b)
  const one = all.map((l) => toggle(p.links, l))
  return one.some((l) => pagesSolved(p, l, p.follow.value)) || ((p.goal?.changes ?? 99) > 1 && one.some((l) => all.some((m) => pagesSolved(p, toggle(l, m), p.follow.value))))
})

/* Wandering so that every place is visited as often as it should be. */
export interface MetroSetup { heights: number[]; what: string; first?: number; goal?: { text: string; steps: number } }
/** One proposal: a step left or right, half each. Off the edge counts as staying. */
export function propose(h: number[], i: number, r: Random) { const j = i + (r() < 0.5 ? -1 : 1); return { to: j, chance: j < 0 || j >= h.length ? 0 : Math.min(1, h[j] / h[i]) } }
/** The chain that the rule makes, as rows. */
export const metroRows = (h: number[]) => h.map((v, i) => { const row = h.map((w, j) => (Math.abs(i - j) === 1 ? Math.min(1, w / v) / 2 : 0)); row[i] = 1 - add(row); return row })
export const metroSolved = (p: MetroSetup, n: number) => !!p.goal && n >= p.goal.steps
export const metroGoal = (p: MetroSetup): Verdict => judge(metroSolved(p, 0), () => p.goal!.steps <= 50000 && p.heights.every((h) => h > 0))

/* The same on a line, with steps from a bell of a width that you choose. */
export const TARGETS = {
  bell: (x: number) => phi(x),
  humps: (x: number) => 0.6 * phi((x + 3) / 0.7) / 0.7 + 0.4 * phi((x - 3) / 0.7) / 0.7,
} satisfies Record<string, (x: number) => number>
export interface TraceSetup { target: keyof typeof TARGETS; widths: number[]; width: number; first: number; range: Window; goal?: { text: string; accept?: Window; steps: number } }
export function roam(target: keyof typeof TARGETS, from: number, width: number, n: number, r: Random) {
  const f = TARGETS[target]
  const path: number[] = []
  let [x, taken] = [from, 0]
  for (let k = 0; k < n; k++) {
    const y = x + width * bell(r)
    if (r() < f(y) / f(x)) { x = y; taken++ }
    path.push(x)
  }
  return { path, taken }
}
/** The share of accepted steps for the bell, in the long run: the overlap of two bells. */
export const bellAccept = (width: number) => (2 / Math.PI) * Math.atan(2 / width)
/** How alike values are that lie k steps apart. */
export function alike(path: number[], k: number) {
  const m = add(path) / path.length
  const v = add(path.map((x) => (x - m) ** 2)) / path.length
  if (v < 1e-12) return 1
  let c = 0
  for (let i = 0; i + k < path.length; i++) c += (path[i] - m) * (path[i + k] - m)
  return c / (path.length - k) / v
}
/** How many independent values the path is worth. Adds up the likeness until it's lost in the noise. */
export function worth(path: number[]) {
  let sum = 0
  for (let k = 1; k < path.length / 4; k++) { const a = alike(path, k); if (a < 0.05) break; sum += a }
  return path.length / (1 + 2 * sum)
}
export const traceSolved = (p: TraceSetup, width: number, steps: number, taken: number) => !!p.goal && steps >= p.goal.steps && within(taken / Math.max(1, steps), p.goal.accept) && p.widths.includes(width)
export const traceGoal = (p: TraceSetup): Verdict => judge(traceSolved(p, p.width, 0, 0), () => p.widths.some((w) => { let a = 7; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647 }; const n = p.goal!.steps, { taken } = roam(p.target, p.first, w, n, r); return traceSolved(p, w, n, taken) }))

/* What to load when not everything fits: by hand, or by wandering downhill now and then. */
export interface CargoSetup { items: { name: string; kg: number; worth: number }[]; limit: number; goal?: { text: string; worth: number } }
export const loadOf = (p: CargoSetup, on: boolean[]) => ({ kg: add(p.items.map((x, i) => (on[i] ? x.kg : 0))), worth: add(p.items.map((x, i) => (on[i] ? x.worth : 0))) })
export function bestLoad(p: CargoSetup) {
  let best = { worth: 0, on: p.items.map(() => false) }
  for (let m = 0; m < 2 ** p.items.length; m++) { const on = p.items.map((_, i) => !!((m >> i) & 1)); const l = loadOf(p, on); if (l.kg <= p.limit && l.worth > best.worth) best = { worth: l.worth, on } }
  return best
}
/** One move: take one thing in or out, or swap two. Worse is accepted with the chance e^(difference / heat). */
export function jiggle(p: CargoSetup, on: boolean[], heat: number, r: Random) {
  const j = Math.floor(r() * p.items.length)
  // Half of the time two things change at once: without that a full boat could never swap.
  const k = r() < 0.5 ? (j + 1 + Math.floor(r() * (p.items.length - 1))) % p.items.length : j
  const next = on.map((v, i) => (i === j || i === k ? !v : v))
  const [a, b] = [loadOf(p, on), loadOf(p, next)]
  return b.kg <= p.limit && r() < Math.exp((b.worth - a.worth) / heat) ? next : on
}
export const cargoSolved = (p: CargoSetup, on: boolean[]) => !!p.goal && loadOf(p, on).kg <= p.limit && loadOf(p, on).worth >= p.goal.worth
export const cargoGoal = (p: CargoSetup): Verdict => judge(cargoSolved(p, p.items.map(() => false)), () => cargoSolved(p, bestLoad(p).on))

/* Two linked numbers, redrawn one at a time. */
export interface GibbsSetup { set: { rho: number }; sliders?: Range[]; first: Pt; goal?: { text: string; rounds: number; rho?: Window } }
/** Draws the first number afresh, given the second, then the second, given the new first. */
export function redraw([, y]: Pt, rho: number, r: Random): Pt { const s = Math.sqrt(1 - rho * rho); const x = rho * y + s * bell(r); return [x, rho * x + s * bell(r)] }
export const gibbsSolved = (p: GibbsSetup, set: Set, rounds: number) => !!p.goal && rounds >= p.goal.rounds && within(set.rho ?? p.set.rho, p.goal.rho)
export const gibbsGoal = (p: GibbsSetup): Verdict => judge(gibbsSolved(p, starts(p.sliders), 0), () => settings(p.sliders).some((s) => gibbsSolved(p, s, 100000)))

/* Streams of arrivals: laid on top of each other, split by a coin, or looked at when their number is known. */
export interface StreamsSetup {
  mode: 'merge' | 'split' | 'given'
  names: [string, string]
  /** merge: rates a and b. split: rate and the share p. given: n arrivals in a time of `long`, of which the first `part` is marked. */
  set?: Set
  sliders?: Range[]
  long: number
  unit: string
  goal?: { text: string; total?: Window; share?: Window; a?: Window; b?: Window; runs?: number; part?: Window }
}
export function streamsAt(p: StreamsSetup, now: Set = {}) {
  const s = { ...p.set, ...now }
  const [a, b] = p.mode === 'split' ? [s.rate * s.p, s.rate * (1 - s.p)] : [s.a ?? 0, s.b ?? 0]
  return { a, b, total: a + b, share: a / (a + b), part: s.part ?? 0, n: s.n ?? 0 }
}
export function streamsSolved(p: StreamsSetup, now: Set, runs: number) {
  const g = p.goal
  if (!g) return false
  const s = streamsAt(p, now)
  return within(s.total, g.total) && within(s.share, g.share) && within(s.a, g.a) && within(s.b, g.b) && within(s.part, g.part) && runs >= (g.runs ?? 0)
}
export const streamsGoal = (p: StreamsSetup): Verdict => judge(streamsSolved(p, starts(p.sliders), 0), () => settings(p.sliders).some((s) => streamsSolved(p, s, 100000)))

/* Things that lie about at random, on a map of 10 by 10. */
export interface FieldSetup {
  /** which: three maps, one of them random. circle: how often is nothing within r of the middle? */
  mode: 'which' | 'circle'
  /** Things per unit of area. */
  rate: number
  sliders?: Range[]
  what: string
  unit: string
  goal?: { text: string; pick?: number; empty?: Window; maps?: number }
}
export function poisson(mean: number, r: Random) { let [k, p] = [0, r()]; const stop = Math.exp(-mean); while (p > stop) { k++; p *= r() } return k }
export const scatter = (n: number, r: Random) => Array.from({ length: n }, (): Pt => [10 * r(), 10 * r()])
/** As if somebody had taken care: none closer than `apart` to the next. */
export function spaced(n: number, apart: number, r: Random) { const all: Pt[] = []; for (let k = 0; k < 20000 && all.length < n; k++) { const p: Pt = [10 * r(), 10 * r()]; if (all.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= apart)) all.push(p) } return all }
/** Drawn together around a few middles. */
export function clumped(n: number, r: Random) { const mid = Array.from({ length: 6 }, (): Pt => [1.5 + 7 * r(), 1.5 + 7 * r()]); return Array.from({ length: n }, (): Pt => { const m = mid[Math.floor(6 * r())]; const c = (v: number) => Math.max(0.1, Math.min(9.9, v)); return [c(m[0] + 0.7 * bell(r)), c(m[1] + 0.7 * bell(r))] }) }
/** The chance that nothing lies within the distance d. */
export const emptyCircle = (rate: number, d: number) => Math.exp(-rate * Math.PI * d * d)
export const fieldSolved = (p: FieldSetup, set: Set, pick: number | undefined, maps: number) => !!p.goal && (p.goal.pick === undefined || pick === p.goal.pick) && (!p.goal.empty || within(emptyCircle(p.rate, set.d), p.goal.empty)) && maps >= (p.goal.maps ?? 0)
export const fieldGoal = (p: FieldSetup): Verdict => judge(fieldSolved(p, starts(p.sliders), undefined, 0), () => settings(p.sliders).some((s) => fieldSolved(p, s, p.goal!.pick, 100000)))
