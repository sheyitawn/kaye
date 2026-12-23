/* Guesses, votes and matches: the maths behind the pictures of robotics unit 9, third part. */
import type { Range } from './chance'
import { seeded } from './filters'
import { anySetting, bell, judge, starts, within } from './longrun'
import type { Verdict } from './nearest'
import type { Random } from './numbers'
import type { Pt } from './plotModels'

type Set = Record<string, number>
type Window = [number, number]
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0)
/** How many guesses still count: 1 over the sum of the squared weights. */
export const counts = (w: number[]) => 1 / sum(w.map((v) => v * v))
const share = (w: number[]) => { const t = sum(w); return w.map((v) => v / t) }

/** Copy by a comb: m teeth at equal distances, pushed in by r (0 to 1, in tooth gaps). Gives the number of the guess under each tooth. */
export function comb(w: number[], m: number, r: number): number[] {
  const all = share(w), out: number[] = []
  let i = 0, c = all[0]
  for (let k = 0; k < m; k++) { const u = (k + r) / m; while (u >= c && i < all.length - 1) c += all[++i]; out.push(i) }
  return out
}
/** Copy by m free draws, each on its own. */
export function draws(w: number[], m: number, dice: Random): number[] {
  const all = share(w)
  return Array.from({ length: m }, () => { let u = dice(), i = 0; while (u >= all[i] && i < all.length - 1) u -= all[i++]; return i })
}

/* Weights as a strip, and a comb with teeth over it. */
export interface CombSetup {
  names: string[]
  weights: number[]
  teeth: number
  /** Where the comb starts, in hundredths of a tooth gap. */
  start: number
  /** Can be switched to free draws. */
  free?: boolean
  seed: number
  goal?: { text: string; copies?: number[]; /** This guess gets no copy at all. */ lost?: number; /** The comb was tried in at least so many places. */ tries?: number }
}
export const copiesOf = (p: CombSetup, picks: number[]) => p.weights.map((_, i) => picks.filter((k) => k === i).length)
export const combPicks = (p: CombSetup, at: number, throwNo?: number) => (throwNo === undefined ? comb(p.weights, p.teeth, at / 100) : draws(p.weights, p.teeth, seeded(p.seed + throwNo)))
export function combSolved(p: CombSetup, picks: number[], tries: number) {
  const g = p.goal
  if (!g) return false
  const c = copiesOf(p, picks)
  return (!g.copies || g.copies.every((n, i) => n === c[i])) && (g.lost === undefined || c[g.lost] === 0) && tries >= (g.tries ?? 0)
}
export const combGoal = (p: CombSetup): Verdict => judge(combSolved(p, combPicks(p, p.start), 0), () => Array.from({ length: 100 }, (_, i) => combPicks(p, i)).some((c) => combSolved(p, c, 99)) || (!!p.free && Array.from({ length: 30 }, (_, i) => combPicks(p, 0, i + 1)).some((c) => combSolved(p, c, 99))))

/* A swarm of guesses on a chart. */
export interface SwarmSetup {
  r: number
  marks: Pt[]
  /** What a mark tells: its distance, or the direction in which it is seen (clockwise from north). */
  kind: 'range' | 'bearing'
  truth: Pt
  /** What the boat does, round after round (and from the start again). */
  moves: Pt[]
  /**
   * n: how many guesses. shake: spread of each guess's own move. slip: spread of the boat's real move. noise: of the sensor (metres or degrees). told: the noise the weights believe in. stray: percent of fresh guesses in every copying. way: 0 free draws, 1 comb.
   * x, y, wide: where the guesses start (wide 0: anywhere on the chart). marks: use only so many.
   */
  set: Set
  sliders?: Range[]
  seed: number
  buttons: ('move' | 'weigh' | 'copy' | 'round')[]
  goal?: { text: string; off?: Window; eff?: Window; kinds?: Window; /** From so many presses to so many. */ presses?: Window; /** At least so many moves. */ moves?: number; set?: Record<string, Window> }
}
export interface Swarm { pts: Pt[]; w: number[]; from: number[]; at: Pt; moves: number; presses: number; weighed: boolean }
const all = (p: SwarmSetup, set: Set): Set => ({ n: 200, shake: 0.3, slip: 0, noise: 0.5, told: 0.5, stray: 0, way: 1, x: 0, y: 0, wide: 0, ...p.set, ...set })
const anywhere = (r: number, dice: Random): Pt => [r * (2 * dice() - 1), r * (2 * dice() - 1)]
export function swarmStart(p: SwarmSetup, set: Set = {}): Swarm {
  const s = all(p, set), dice = seeded(p.seed)
  const pts = Array.from({ length: s.n }, (): Pt => (s.wide ? [s.x + s.wide * bell(dice), s.y + s.wide * bell(dice)] : anywhere(p.r, dice)))
  return { pts, w: pts.map(() => 1 / s.n), from: pts.map((_, i) => i), at: p.truth, moves: 0, presses: 0, weighed: false }
}
const toDeg = 180 / Math.PI
const look = (kind: SwarmSetup['kind'], m: Pt, x: Pt) => (kind === 'range' ? Math.hypot(m[0] - x[0], m[1] - x[1]) : Math.atan2(m[0] - x[0], m[1] - x[1]) * toDeg)
export function swarmStep(p: SwarmSetup, set: Set, q: Swarm, kind: 'move' | 'weigh' | 'copy'): Swarm {
  const s = all(p, set), dice = seeded(p.seed * 131 + q.presses + 1), next = { ...q, presses: q.presses + 1 }
  if (kind === 'move') {
    const [a, b] = p.moves[q.moves % p.moves.length]
    return { ...next, moves: q.moves + 1, weighed: false, at: [q.at[0] + a + s.slip * bell(dice), q.at[1] + b + s.slip * bell(dice)], pts: q.pts.map((x): Pt => [x[0] + a + s.shake * bell(dice), x[1] + b + s.shake * bell(dice)]) }
  }
  if (kind === 'weigh') {
    const marks = p.marks.slice(0, s.marks ?? p.marks.length), z = marks.map((m) => look(p.kind, m, q.at) + s.noise * bell(dice))
    const fold = (v: number) => (p.kind === 'range' ? v : v - 360 * Math.round(v / 360))
    const log = q.pts.map((x, i) => Math.log(q.w[i] + 1e-300) - 0.5 * sum(marks.map((m, j) => (fold(z[j] - look(p.kind, m, x)) / s.told) ** 2)))
    const top = Math.max(...log)
    return { ...next, weighed: true, w: share(log.map((v) => Math.exp(v - top))) }
  }
  const picks = s.way ? comb(q.w, s.n, dice()) : draws(q.w, s.n, dice)
  const fresh = Math.round((s.stray / 100) * s.n)
  return { ...next, w: picks.map(() => 1 / s.n), pts: picks.map((k, i) => (i < fresh ? anywhere(p.r, dice) : q.pts[k])), from: picks.map((k, i) => (i < fresh ? -1 - i : q.from[k])) }
}
export function swarmAt(q: Swarm) {
  const m: Pt = [sum(q.pts.map((x, i) => q.w[i] * x[0])), sum(q.pts.map((x, i) => q.w[i] * x[1]))]
  const wide = Math.sqrt(sum(q.pts.map((x, i) => q.w[i] * ((x[0] - m[0]) ** 2 + (x[1] - m[1]) ** 2))))
  return { m, wide, off: Math.hypot(m[0] - q.at[0], m[1] - q.at[1]), eff: counts(q.w), kinds: new globalThis.Set(q.from).size }
}
export function swarmSolved(p: SwarmSetup, set: Set, q: Swarm) {
  const g = p.goal
  if (!g || q.presses === 0) return false
  const s = swarmAt(q), v = all(p, set)
  return within(s.off, g.off) && within(s.eff, g.eff) && within(s.kinds, g.kinds) && within(q.presses, g.presses) && q.moves >= (g.moves ?? 0) && Object.entries(g.set ?? {}).every(([k, w]) => within(v[k], w))
}
export const swarmRound = (p: SwarmSetup, set: Set, q: Swarm) => (['move', 'weigh', 'copy'] as const).reduce((s, k) => swarmStep(p, set, s, k), q)
/** Can it be done with twelve rounds in the usual order, or by pressing one button over and over? */
export const swarmGoal = (p: SwarmSetup): Verdict => judge(swarmSolved(p, starts(p.sliders), swarmStart(p, starts(p.sliders))), () => anySetting(p.sliders, (set) => {
  const plans: ('move' | 'weigh' | 'copy')[][] = p.buttons.includes('round') || p.buttons.length >= 3 ? [['move', 'weigh', 'copy'], ['weigh', 'copy', 'move']] : []
  for (const b of p.buttons) if (b !== 'round') plans.push([b])
  return plans.some((plan) => { let q = swarmStart(p, set); for (let i = 0; i < 12; i++) for (const k of plan) { q = swarmStep(p, set, q, k); if ((plan.length === 1 || k === plan.at(-1) || !p.buttons.includes('round')) && swarmSolved(p, set, q)) return true } return false })
}))

/* Dots that should lie on a line, and some that don't belong. */
export interface VoteSetup {
  dots: Pt[]
  x: Window
  y: Window
  /** A dot votes for a line if it lies within this distance of it, straight up or down. */
  tol: number
  /** two: tap two dots, the line runs through them. loud: every dot pulls, and is weighed anew in each round (sliders `rounds`, `cost`: 0 squares, 1 Cauchy, 2 Geman-McClure, and `scale`). */
  mode: 'two' | 'loud'
  set?: Set
  sliders?: Range[]
  /** The true line: height at x = 0, and slope. */
  line: Window
  names: [string, string]
  goal?: { text: string; votes?: number; tries?: number; off?: Window; rounds?: Window; set?: Record<string, Window> }
}
export function lineOf(a: Pt, b: Pt): Window { const k = (b[1] - a[1]) / (b[0] - a[0]); return [a[1] - k * a[0], k] }
export const missBy = (dots: Pt[], [c, k]: Window) => dots.map(([x, y]) => y - c - k * x)
export const votes = (p: VoteSetup, l: Window) => missBy(p.dots, l).map((v) => Math.abs(v) <= p.tol + 1e-9)
/** The line of the smallest weighted sum of squares. */
export function weighted(dots: Pt[], w: number[]): Window {
  const t = sum(w), mx = sum(dots.map((d, i) => w[i] * d[0])) / t, my = sum(dots.map((d, i) => w[i] * d[1])) / t
  const k = sum(dots.map((d, i) => w[i] * (d[0] - mx) * (d[1] - my))) / sum(dots.map((d, i) => w[i] * (d[0] - mx) ** 2))
  return [my - k * mx, k]
}
/** What a dot's pull is worth if it is u spreads off. */
export const PULL = [() => 1, (u: number) => 1 / (1 + u * u), (u: number) => 1 / (1 + u * u) ** 2]
export function loudAt(p: VoteSetup, set: Set = {}) {
  const s: Set = { rounds: 0, cost: 1, scale: 1, ...p.set, ...set }
  let w = p.dots.map(() => 1), l = weighted(p.dots, w)
  const past = [l]
  for (let i = 0; i < s.rounds; i++) { w = missBy(p.dots, l).map((v) => PULL[s.cost](v / s.scale)); l = weighted(p.dots, w); past.push(l) }
  return { line: l, w, past, off: offLine(p, l) }
}
/** The worst distance from the true line, over the whole picture. */
export const offLine = (p: VoteSetup, l: Window) => Math.max(...p.x.map((x) => Math.abs(l[0] - p.line[0] + (l[1] - p.line[1]) * x)))
export function voteSolved(p: VoteSetup, set: Set, pick: [number, number] | null, tries: number) {
  const g = p.goal
  if (!g) return false
  if (p.mode === 'loud') { const s: Set = { rounds: 0, ...p.set, ...set }; return within(loudAt(p, set).off, g.off) && within(s.rounds, g.rounds) && Object.entries(g.set ?? {}).every(([k, w]) => within(s[k], w)) }
  return !!pick && votes(p, lineOf(p.dots[pick[0]], p.dots[pick[1]])).filter(Boolean).length >= (g.votes ?? 0) && tries >= (g.tries ?? 0)
}
export const voteGoal = (p: VoteSetup): Verdict => judge(voteSolved(p, starts(p.sliders), null, 0), () => (p.mode === 'loud' ? anySetting(p.sliders, (set) => voteSolved(p, set, null, 0)) : p.dots.some((a, i) => p.dots.some((b, j) => j > i && a[0] !== b[0] && voteSolved(p, {}, [i, j], 99)))))

/* Which spot is which buoy? The boat isn't sure of its own place, and that shifts all spots together. */
export interface TagsSetup {
  r: number
  /** On the chart. */
  marks: { name: string; at: Pt }[]
  /** Seen, and put on the chart from where the boat thinks it is. */
  spots: Pt[]
  /** Spread of one spot on its own, and of the boat's place, which all spots share. */
  own: number
  shared: number
  unit: string
  goal: { text: string }
}
/** For a choice of buoys: the one shift that fits best, and the bill in squared spreads. */
export function tagsAt(p: TagsSetup, pick: (number | null)[]) {
  const q = pick.flatMap((m, j): Pt[] => (m === null ? [] : [[p.marks[m].at[0] - p.spots[j][0], p.marks[m].at[1] - p.spots[j][1]]]))
  const a = 1 / p.own ** 2, b = 1 / p.shared ** 2, d = q.length * a + b
  const shift: Pt = [(a * sum(q.map((v) => v[0]))) / d, (a * sum(q.map((v) => v[1]))) / d]
  const twice = pick.some((m, j) => m !== null && pick.indexOf(m) !== j)
  return { shift, twice, full: pick.every((m) => m !== null), bill: a * sum(q.map((v) => (v[0] - shift[0]) ** 2 + (v[1] - shift[1]) ** 2)) + b * (shift[0] ** 2 + shift[1] ** 2), alone: q.map((v) => (v[0] ** 2 + v[1] ** 2) / (p.own ** 2 + p.shared ** 2)) }
}
export const nearestTags = (p: TagsSetup) => p.spots.map((s) => p.marks.reduce((b, m, i) => (Math.hypot(m.at[0] - s[0], m.at[1] - s[1]) < Math.hypot(p.marks[b].at[0] - s[0], p.marks[b].at[1] - s[1]) ? i : b), 0))
export function bestTags(p: TagsSetup): { pick: number[]; bill: number }[] {
  const out: { pick: number[]; bill: number }[] = []
  const go = (pick: number[]) => { if (pick.length === p.spots.length) out.push({ pick, bill: tagsAt(p, pick).bill }); else p.marks.forEach((_, i) => !pick.includes(i) && go([...pick, i])) }
  go([])
  return out.sort((a, b) => a.bill - b.bill)
}
export const tagsSolved = (p: TagsSetup, pick: (number | null)[]) => { const t = tagsAt(p, pick); return t.full && !t.twice && t.bill <= bestTags(p)[0].bill + 1e-9 }
/** Open, if taking the nearest buoy for each spot isn't already the answer. */
export const tagsGoal = (p: TagsSetup): Verdict => judge(tagsSolved(p, p.spots.map(() => null)), () => bestTags(p).length > 1)
