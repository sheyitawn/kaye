/*
 * Belief from evidence: small Bayesian networks, filters over a few states or a row of cells, evidence in
 * log odds, bits, gates, bells sent through a curve, beacons, and beliefs about whole lines.
 * The widgets of the robotics unit on belief draw what is worked out here.
 */
import { anySetting, judge, starts, within } from './longrun'
import { calm } from './pairs'
import type { Pt } from './plotModels'

type Window = [number, number]
type Vals = Record<string, number>
interface Dial { param: string; min: number; max: number; step: number; value: number }
/** A number, or the name of the slider it comes from. */
type N = number | string
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0)
const share = (l: number[]) => { const t = sum(l); return t > 0 ? l.map((v) => v / t) : l }
const pick = (x: N | undefined, v: Vals, or = 0) => (x === undefined ? or : typeof x === 'number' ? x : v[x])
const bellAt = (x: number, m: number, s: number) => Math.exp(-0.5 * ((x - m) / s) ** 2)

/* A small network of yes-or-no things. */
export interface Clue {
  id: string
  name: string
  /** Where it sits: 0 to 1 across, 0 to 1 down. */
  at: [number, number]
  from?: string[]
  /** The chance of a yes: one number, or one for every mix of the parents, the last parent switching fastest, "no" first. */
  p: number | number[]
}
export type Seen = Record<string, boolean | undefined>
export interface CluesSetup {
  nodes: Clue[]
  start?: Record<string, boolean>
  /** Nodes that can't be looked at. */
  shut?: string[]
  goal?: { text: string; node: string; p: Window; looks?: number }
}
/** The chance of a yes at every node, once some have been seen. Goes through every world there is. */
export function cluesAt(nodes: Clue[], seen: Seen): Record<string, number> {
  const yes = nodes.map(() => 0)
  let all = 0
  for (let w = 0; w < 1 << nodes.length; w++) {
    const on = (i: number) => !!((w >> i) & 1)
    if (nodes.some((n, i) => seen[n.id] !== undefined && seen[n.id] !== on(i))) continue
    const p = nodes.reduce((q, n, i) => {
      const row = (n.from ?? []).reduce((r, id) => 2 * r + (on(nodes.findIndex((x) => x.id === id)) ? 1 : 0), 0)
      const t = typeof n.p === 'number' ? n.p : n.p[row]
      return q * (on(i) ? t : 1 - t)
    }, 1)
    all += p
    nodes.forEach((_, i) => { if (on(i)) yes[i] += p })
  }
  return Object.fromEntries(nodes.map((n, i) => [n.id, yes[i] / all]))
}
const looks = (seen: Seen) => Object.values(seen).filter((v) => v !== undefined).length
export const cluesSolved = (p: CluesSetup, seen: Seen) => !!p.goal && looks(seen) <= (p.goal.looks ?? 99) && within(cluesAt(p.nodes, seen)[p.goal.node], p.goal.p)
export function cluesGoal(p: CluesSetup) {
  const free = p.nodes.map((n) => n.id).filter((id) => !p.shut?.includes(id) && id !== p.goal?.node)
  const go = (i: number, seen: Seen): boolean => (i === free.length ? cluesSolved(p, seen) : [undefined, true, false].some((v) => go(i + 1, { ...seen, [free[i]]: v })))
  return judge(cluesSolved(p, p.start ?? {}), () => go(0, {}))
}

/* A filter over a few named states: buttons that move, buttons that look. */
export interface RoundsSetup {
  states: string[]
  prior: number[]
  /** to[i][j]: the chance to end in state j, coming from state i. */
  acts?: { name: string; to: number[][] }[]
  /** p[i]: the chance of this reading in state i. */
  sees?: { name: string; p: number[] }[]
  goal?: { text: string; state: number; p: Window; presses?: Window; acts?: Window; sees?: Window }
}
export type Press = { act: number } | { see: number }
export function press(p: RoundsSetup, bel: number[], b: Press): number[] {
  if ('act' in b) { const to = p.acts![b.act].to; return bel.map((_, j) => sum(bel.map((q, i) => q * to[i][j]))) }
  return share(bel.map((q, i) => q * p.sees![b.see].p[i]))
}
export const roundsSolved = (p: RoundsSetup, done: Press[], bel: number[]) => {
  const g = p.goal
  if (!g || !done.length) return false
  const acts = done.filter((b) => 'act' in b).length
  return within(bel[g.state], g.p) && within(done.length, g.presses) && within(acts, g.acts) && within(done.length - acts, g.sees)
}
export function roundsGoal(p: RoundsSetup) {
  const keys: Press[] = [...(p.acts ?? []).map((_, act) => ({ act })), ...(p.sees ?? []).map((_, see) => ({ see }))]
  const most = Math.min(7, p.goal?.presses?.[1] ?? 6)
  const go = (done: Press[], bel: number[]): boolean => roundsSolved(p, done, bel) || (done.length < most && keys.some((k) => go([...done, k], press(p, bel, k))))
  return judge(false, () => go([], p.prior))
}

/* A boat over a canal bed, with a map of the depth and a sounder. */
export interface SeabedSetup {
  /** Depth in metres, one for each cell. */
  depth: number[]
  /** Length of a cell in metres. */
  cell: number
  /** Spread of the sounder in metres. */
  sd: number
  /** How far one drive is meant to go, in cells, and the chances to end short, right or one too far. */
  step: number
  miss: [number, number, number]
  /** Where the boat really starts (cell, from 0), and what the current really adds to every drive, in cells. */
  at: number
  drift?: number
  /** An error that all soundings share, in metres: the tide that nobody told the filter about. */
  tide?: number
  /** Where it is believed to be at the start. Nothing: anywhere. */
  prior?: number
  /** The errors of the soundings, in spreads, used one after the other. */
  off: number[]
  /** Set by hand: extra spread of a drive, in cells (`blur`), and how good the filter believes the sounder to be, in metres (`sd`). */
  sliders?: Dial[]
  /** Drives and soundings done at once, whenever a slider moves. */
  auto?: number
  goal?: { text: string; near?: Window; presses?: Window; wrong?: Window }
}
export interface BedState { bel: number[]; at: number; n: number; soundings: number; heard?: number; edge?: boolean }
export const bedStart = (p: SeabedSetup): BedState => ({ bel: share(p.depth.map((_, i) => (p.prior === undefined ? 1 : bellAt(i, p.prior, 0.7)))), at: p.at, n: 0, soundings: 0 })
export function bedSound(p: SeabedSetup, s: BedState, sd = p.sd): BedState {
  const heard = Math.round(10 * (p.depth[Math.round(s.at)] + (p.tide ?? 0) + p.sd * p.off[s.soundings % p.off.length])) / 10
  return { ...s, bel: share(s.bel.map((b, i) => b * (bellAt(heard, p.depth[i], sd) + 1e-9))), n: s.n + 1, soundings: s.soundings + 1, heard }
}
export function bedDrive(p: SeabedSetup, s: BedState, blur = 0): BedState {
  const last = p.depth.length - 1
  if (s.at + p.step + (p.drift ?? 0) > last) return { ...s, edge: true }
  let bel = p.depth.map(() => 0)
  s.bel.forEach((b, i) => p.miss.forEach((q, k) => { bel[Math.min(last, i + p.step + k - 1)] += b * q }))
  if (blur) bel = bel.map((_, j) => sum(bel.map((b, i) => b * bellAt(i, j, blur) / sum(bel.map((_, k) => bellAt(k, i, blur))))))
  return { ...s, bel, at: s.at + p.step + (p.drift ?? 0), n: s.n + 1, heard: undefined }
}
export function bedAuto(p: SeabedSetup, set: Vals): BedState {
  let s = bedStart(p)
  for (let k = 0; k < (p.auto ?? 0); k++) s = bedSound(p, bedDrive(p, s, set.blur ?? 0), set.sd)
  return s
}
/** The share of belief within one cell of the truth. */
export const bedNear = (s: BedState) => sum(s.bel.filter((_, i) => Math.abs(i - s.at) <= 1.5))
export const bedMean = (s: BedState) => sum(s.bel.map((b, i) => b * i))
export const bedSolved = (p: SeabedSetup, s: BedState) => !!p.goal && s.n > 0 && within(bedNear(s), p.goal.near) && within(s.n, p.goal.presses) && within(Math.abs(bedMean(s) - s.at), p.goal.wrong)
export function bedGoal(p: SeabedSetup) {
  if (p.auto) return judge(bedSolved(p, bedAuto(p, starts(p.sliders))), () => anySetting(p.sliders, (set) => bedSolved(p, bedAuto(p, set))))
  const go = (s: BedState): boolean => bedSolved(p, s) || (s.n < (p.goal?.presses?.[1] ?? 10) && (go(bedSound(p, s)) || (!bedDrive(p, s).edge && go(bedDrive(p, s)))))
  return judge(false, () => go(bedStart(p)))
}

/* One beam over a row of cells: evidence for and against "something is here", added up in log odds. */
export interface PingSetup {
  cells: number
  /** The echoes, as the number of the cell they came from. 0: no echo. */
  echoes: number[]
  /** What one echo makes of a cell nobody knew anything about, and what a clear pass makes of it. */
  hit: N
  free: N
  /** Belief before anything was heard. */
  prior?: number
  /** Log odds never leave −limit to limit. */
  limit?: N
  /** The word for what is in the cell. */
  what?: string
  sliders?: Dial[]
  /** `n` pings have been heard. As a slider, or all of them. */
  goal?: { text: string; cell: number; p: Window; n?: Window; other?: { cell: number; p: Window } }
}
export const logit = (p: number) => Math.log(p / (1 - p))
export const unlogit = (l: number) => 1 / (1 + Math.exp(-l))
export function pingAt(p: PingSetup, set: Vals = {}) {
  const l0 = logit(p.prior ?? 0.5), cap = pick(p.limit, set, 99)
  const [up, down] = [logit(pick(p.hit, set)) - l0, logit(pick(p.free, set)) - l0]
  const n = set.n ?? p.echoes.length
  const l = Array.from({ length: p.cells }, () => l0)
  for (const e of p.echoes.slice(0, n)) for (let c = 1; c <= p.cells; c++) if (!e || c <= e) l[c - 1] = Math.max(-cap, Math.min(cap, l[c - 1] + (c === e ? up : down)))
  return { l, p: l.map(unlogit), up, down, last: n ? p.echoes[n - 1] : undefined, n }
}
export const pingSolved = (p: PingSetup, set: Vals) => {
  const g = p.goal
  if (!g) return false
  const s = pingAt(p, set)
  return within(s.p[g.cell - 1], g.p) && within(s.n, g.n) && (!g.other || within(s.p[g.other.cell - 1], g.other.p))
}
export const pingGoal = (p: PingSetup) => judge(pingSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => pingSolved(p, set)))

/* Doubt in bits, and the price of believing the wrong thing. */
export const entropy = (p: number[]) => -sum(p.map((q) => (q > 0 ? q * Math.log2(q) : 0))) + 0
/** Extra bits per message if the truth is p and you believe q. */
export const divergence = (p: number[], q: number[]) => sum(p.map((v, i) => (v > 0 ? (q[i] > 0 ? v * Math.log2(v / q[i]) : Infinity) : 0))) + 0
export interface BitsSetup {
  names: string[]
  /** Heights of the bars, whole numbers up to `top`. */
  start: number[]
  top?: number
  /** The truth, if this is about a wrong belief. */
  truth?: number[]
  goal?: { text: string; bits?: Window; extra?: Window; back?: Window; peak?: Window }
}
export function bitsAt(p: BitsSetup, bars: number[]) {
  const q = share(bars)
  const t = p.truth && share(p.truth)
  return { q, truth: t, bits: entropy(q), extra: t ? divergence(t, q) : 0, back: t ? divergence(q, t) : 0, peak: Math.max(...q) }
}
export function bitsSolved(p: BitsSetup, bars: number[]) {
  const g = p.goal
  if (!g || !sum(bars)) return false
  const s = bitsAt(p, bars)
  return within(s.bits, g.bits) && within(s.extra, g.extra) && within(s.back, g.back) && within(s.peak, g.peak)
}
export function bitsGoal(p: BitsSetup) {
  const top = p.top ?? 16
  const levels = [...new Set([0, 1, 2, 3, 4, 6, 8, 12, 16, ...(p.truth ?? [])])].filter((v) => v <= top)
  const go = (bars: number[]): boolean => (bars.length === p.names.length ? bitsSolved(p, bars) : levels.some((v) => go([...bars, v])))
  return judge(bitsSolved(p, p.start), () => go([]))
}

/* Something is lost in one of these squares. Where to look? */
export interface LostSetup {
  wide: number
  /** How much you believe in each square, row by row. Any scale. */
  prior: number[]
  /** The chance to see it if you look at the right square: one number, or one for each. */
  see: number | number[]
  goal?: { text: string; looks: number; found: number }
}
const seeAt = (p: LostSetup, i: number) => (typeof p.see === 'number' ? p.see : p.see[i])
const h2 = (q: number) => entropy([q, 1 - q])
/** All looks so far found nothing: what you believe now, and how likely it was to find it by now. */
export function lostAt(p: LostSetup, looked: number[]) {
  const left = share(p.prior).map((b, i) => b * (1 - seeAt(p, i)) ** looked.filter((k) => k === i).length)
  const bel = share(left)
  return { bel, found: 1 - sum(left), bits: entropy(bel) }
}
/** What one more look at a square is worth: the chance to find it, and the bits you expect to win. */
export const lookWorth = (p: LostSetup, bel: number[], i: number) => ({ chance: bel[i] * seeAt(p, i), bits: h2(bel[i] * seeAt(p, i)) - bel[i] * h2(seeAt(p, i)) })
export const bestLook = (p: LostSetup, bel: number[]) => bel.reduce((b, _, i) => (lookWorth(p, bel, i).chance > lookWorth(p, bel, b).chance + 1e-12 ? i : b), 0)
export const lostSolved = (p: LostSetup, looked: number[]) => !!p.goal && looked.length > 0 && looked.length <= p.goal.looks && lostAt(p, looked).found >= p.goal.found - 1e-9
export function lostGoal(p: LostSetup) {
  const best: number[] = []
  for (let k = 0; k < (p.goal?.looks ?? 0); k++) best.push(bestLook(p, lostAt(p, best).bel))
  return judge(false, () => lostSolved(p, best))
}

/* Two by two, symmetric: [xx, xy, yy]. */
export type Sym = [number, number, number]
export const inverse = ([a, b, d]: Sym): Sym => { const q = a * d - b * b; return [d / q, -b / q, a / q] }
/** The two half axes of the ellipse, longest first, and how far the long one is turned, in degrees. */
export function axesOf([a, b, d]: Sym) {
  const [mid, off] = [(a + d) / 2, Math.hypot((a - d) / 2, b)]
  return { long: Math.sqrt(mid + off), short: Math.sqrt(Math.max(0, mid - off)), turn: (Math.atan2(2 * b, a - d) / 2) * (180 / Math.PI) }
}
/** Distance in spreads: the root of zᵀS⁻¹z. */
export const spreadsOut = ([x, y]: Pt, s: Sym) => { const [a, b, d] = inverse(s); return Math.sqrt(a * x * x + 2 * b * x * y + d * y * y) }
/** In two dimensions the ellipse of size k holds 1 − e^(−k²/2) of all readings. */
export const sizeFor = (inside: number) => Math.sqrt(-2 * Math.log(1 - inside))
export const insideOf = (k: number) => 1 - Math.exp(-(k * k) / 2)
export interface GateSetup {
  /** Covariance of what is expected: [xx, xy, yy]. */
  cov: Sym
  r: number
  snap: number
  start: Pt
  /** Share of honest readings the gate lets through. As a slider: `inside`, in percent. */
  inside: number
  sliders?: Dial[]
  goal?: { text: string; far?: Window; spreads?: Window; pass?: boolean }
}
export function gateAt(p: GateSetup, at: Pt, set: Vals = {}) {
  const k = sizeFor(set.inside === undefined ? p.inside : set.inside / 100)
  const spreads = spreadsOut(at, p.cov)
  return { k, spreads, far: Math.hypot(...at), pass: spreads <= k }
}
export const gateSolved = (p: GateSetup, at: Pt, set: Vals = {}) => {
  const g = p.goal, s = gateAt(p, at, set)
  return !!g && within(s.far, g.far) && within(s.spreads, g.spreads) && (g.pass === undefined || g.pass === s.pass)
}
export function gateGoal(p: GateSetup) {
  const n = Math.round(p.r / p.snap), line = Array.from({ length: 2 * n + 1 }, (_, i) => (i - n) * p.snap)
  return judge(gateSolved(p, p.start, starts(p.sliders)), () => line.some((x) => line.some((y) => anySetting(p.sliders, (set) => gateSolved(p, [x, y], set)))))
}

/* A distance and a bearing, turned into a place: a bell sent through a curve. */
export interface BananaSetup {
  /** Distance in metres, spread of the distance in metres, spread of the bearing in degrees. */
  d: N
  sr: N
  sb: N
  /** Which way the thing lies, in degrees from the x-axis. */
  to?: number
  sliders?: Dial[]
  goal?: { text: string; inside?: Window; short?: Window; set?: Record<string, Window> }
}
const BASE = calm(400)
export function bananaAt(p: BananaSetup, set: Vals = {}) {
  const [d, sr, sb] = [pick(p.d, set), pick(p.sr, set), pick(p.sb, set)]
  const to = ((p.to ?? 90) * Math.PI) / 180, s = (sb * Math.PI) / 180
  const pts = BASE.map(([u, v]): Pt => [(d + sr * u) * Math.cos(to + s * v), (d + sr * u) * Math.sin(to + s * v)])
  const mean: Pt = [sum(pts.map((q) => q[0])) / pts.length, sum(pts.map((q) => q[1])) / pts.length]
  const at: Pt = [d * Math.cos(to), d * Math.sin(to)]
  const [c, k, a, b] = [Math.cos(to), Math.sin(to), sr * sr, (d * s) ** 2]
  const cov: Sym = [a * c * c + b * k * k, (a - b) * c * k, a * k * k + b * c * c]
  // The true average distance shrinks by e^(−s²/2).
  const short = d * (1 - Math.exp((-s * s) / 2))
  const inside = pts.filter((q) => spreadsOut([q[0] - at[0], q[1] - at[1]], cov) <= 2).length / pts.length
  return { d, sr, sb, pts, mean, at, cov, short, inside, across: d * s }
}
export const bananaSolved = (p: BananaSetup, set: Vals) => {
  const g = p.goal
  if (!g) return false
  const s = bananaAt(p, set)
  return within(100 * s.inside, g.inside) && within(s.short, g.short) && Object.entries(g.set ?? {}).every(([k, w]) => within(set[k], w))
}
export const bananaGoal = (p: BananaSetup) => judge(bananaSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => bananaSolved(p, set)))

/* How well can anyone know a place from distances, or bearings, to known points? */
export interface BeaconsSetup {
  beacons: Pt[]
  boat: Pt
  kind: 'range' | 'bearing'
  /** Spread of one reading: metres, or degrees. */
  sd: number
  r: number
  snap: number
  /** What can be dragged. */
  drag: 'beacons' | 'boat' | 'both'
  /** The ellipse is drawn this much bigger. */
  zoom?: number
  /** Beacons can't come closer to the boat than this. */
  apart?: number
  goal?: { text: string; long?: Window; ratio?: Window; area?: Window }
}
export function beaconsAt(p: Pick<BeaconsSetup, 'kind' | 'sd'>, beacons: Pt[], boat: Pt) {
  const J: Sym = [0, 0, 0]
  for (const b of beacons) {
    const [x, y] = [boat[0] - b[0], boat[1] - b[1]], d = Math.max(1e-6, Math.hypot(x, y))
    const [u, v, w] = p.kind === 'range' ? [x / d, y / d, 1 / p.sd ** 2] : [-y / d, x / d, 1 / (d * p.sd * (Math.PI / 180)) ** 2]
    J[0] += w * u * u; J[1] += w * u * v; J[2] += w * v * v
  }
  const blind = J[0] * J[2] - J[1] ** 2 < 1e-9 * (J[0] + J[2]) ** 2
  const cov: Sym = blind ? [Infinity, 0, Infinity] : inverse(J)
  return { J, blind, cov, ...(blind ? { long: Infinity, short: 0, turn: 0 } : axesOf(cov)) }
}
export function beaconsSolved(p: BeaconsSetup, beacons: Pt[], boat: Pt) {
  const g = p.goal
  if (!g) return false
  const s = beaconsAt(p, beacons, boat)
  return !s.blind && beacons.every((b) => Math.hypot(b[0] - boat[0], b[1] - boat[1]) >= (p.apart ?? 0) - 1e-9) && within(s.long, g.long) && within(s.long / s.short, g.ratio) && within(Math.PI * s.long * s.short, g.area)
}
export function beaconsGoal(p: BeaconsSetup) {
  const step = Math.max(p.snap, Math.ceil(p.r / 5 / p.snap) * p.snap), n = Math.floor(p.r / step)
  const line = Array.from({ length: 2 * n + 1 }, (_, i) => (i - n) * step), spots = line.flatMap((x) => line.map((y): Pt => [x, y]))
  const boat = () => spots.some((b) => beaconsSolved(p, p.beacons, b))
  // One beacon after the other, as long as something can still improve; two at a time find the rest.
  const beacons = () => p.beacons.some((_, i) => p.beacons.some((_, j) => i <= j && spots.some((a) => (i === j ? [a] : spots).some((b) => beaconsSolved(p, p.beacons.map((q, k) => (k === i ? a : k === j ? b : q)), p.boat)))))
  return judge(beaconsSolved(p, p.beacons, p.boat), () => (p.drag !== 'beacons' && boat()) || (p.drag !== 'boat' && beacons()))
}

/* A belief about a whole line: known at a few places, less and less sure away from them. */
export const TRUTHS = {
  canal: (x) => 2 + 0.9 * Math.sin(0.55 * x) + 0.5 * Math.sin(1.25 * x + 1),
  slope: (x) => 1 + 0.22 * x + 0.3 * Math.sin(1.1 * x),
} satisfies Record<string, (x: number) => number>
export interface RibbonSetup {
  truth: keyof typeof TRUTHS
  from: number
  to: number
  snap: number
  /** The average line, how far truth strays from it, how far along it stays alike, spread of a reading. */
  mean: number
  amp: N
  reach: N
  noise: N
  at?: number[]
  most: number
  sliders?: Dial[]
  goal?: { text: string; band?: Window; hits?: number; set?: Record<string, Window>; n?: Window }
}
/** Solves a symmetric positive system by elimination without pivoting. */
function solveAll(A: number[][], bs: number[][]) {
  const n = A.length, M = A.map((r, i) => [...r, ...bs.map((b) => b[i])])
  for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) { const f = M[k][i] / M[i][i]; for (let j = i; j < M[k].length; j++) M[k][j] -= f * M[i][j] }
  for (let i = n - 1; i >= 0; i--) for (let j = n; j < M[i].length; j++) { for (let k = i + 1; k < n; k++) M[i][j] -= M[i][k] * M[k][j]; M[i][j] /= M[i][i] }
  return bs.map((_, b) => M.map((r) => r[n + b]))
}
const OFF = [0.4, -0.9, 0.7, 1.1, -0.3, -1.2, 0.2, 0.8, -0.5, 1.3]
export function ribbonAt(p: RibbonSetup, at: number[], set: Vals = {}, n = 80) {
  const [amp, reach, noise] = [pick(p.amp, set), pick(p.reach, set), pick(p.noise, set)]
  const f = TRUTHS[p.truth]
  const k = (a: number, b: number) => amp * amp * bellAt(a, b, reach)
  const ys = at.map((x, i) => f(x) + noise * OFF[i % OFF.length])
  const K = at.map((a, i) => at.map((b, j) => k(a, b) + (i === j ? noise * noise + 1e-6 : 0)))
  const [w] = at.length ? solveAll(K, [ys.map((y) => y - p.mean)]) : [[]]
  const xs = Array.from({ length: n + 1 }, (_, i) => p.from + ((p.to - p.from) * i) / n)
  const kx = xs.map((x) => at.map((a) => k(x, a)))
  const back = at.length ? solveAll(K, kx) : []
  const mid = xs.map((x, i): Pt => [x, p.mean + sum(kx[i].map((v, j) => v * w[j]))])
  const sd = xs.map((_, i) => Math.sqrt(Math.max(0, amp * amp - (at.length ? sum(kx[i].map((v, j) => v * back[i][j])) : 0))))
  const truth = xs.map((x): Pt => [x, f(x)])
  return { mid, sd, ys, truth, band: 2 * Math.max(...sd), hits: truth.filter((t, i) => Math.abs(t[1] - mid[i][1]) <= 2 * sd[i] + 1e-9).length / truth.length }
}
export function ribbonSolved(p: RibbonSetup, at: number[], set: Vals = {}) {
  const g = p.goal
  if (!g) return false
  const s = ribbonAt(p, at, set, 40)
  return within(s.band, g.band) && (g.hits === undefined || s.hits >= g.hits) && within(at.length, g.n) && Object.entries(g.set ?? {}).every(([k, w]) => within(set[k], w))
}
export function ribbonGoal(p: RibbonSetup) {
  const evenly = (m: number) => Array.from({ length: m }, (_, i) => p.from + Math.round(((p.to - p.from) * (i + 0.5)) / m / p.snap) * p.snap)
  const tries = [p.at ?? [], ...Array.from({ length: p.most }, (_, i) => evenly(i + 1))]
  return judge(ribbonSolved(p, p.at ?? [], starts(p.sliders)), () => tries.some((at) => anySetting(p.sliders, (set) => ribbonSolved(p, at, set))))
}

/* A round cloud pressed through a matrix, with noise on top. */
export interface MouldSetup {
  /** Rows of the matrix, or a turn in degrees with a spread along and across. */
  m?: [N, N, N, N]
  turn?: N
  along?: N
  across?: N
  /** Spread added at the end, the same in all directions. */
  noise?: N
  names: [string, string]
  r: number
  sliders?: Dial[]
  /** Another covariance to match, drawn dashed. */
  want?: Sym
  goal?: { text: string; cov?: [Window, Window, Window]; long?: Window; short?: Window; turn?: Window }
}
export function mouldAt(p: MouldSetup, set: Vals = {}) {
  const t = (pick(p.turn, set) * Math.PI) / 180, [a, b] = [pick(p.along, set, 1), pick(p.across, set, 1)]
  const m = p.m ? p.m.map((x) => pick(x, set)) : [a * Math.cos(t), -b * Math.sin(t), a * Math.sin(t), b * Math.cos(t)]
  const q = pick(p.noise, set) ** 2
  const cov: Sym = [m[0] ** 2 + m[1] ** 2 + q, m[0] * m[2] + m[1] * m[3], m[2] ** 2 + m[3] ** 2 + q]
  return { m, q, cov: cov.map((v) => v + 0) as Sym, ...axesOf(cov) }
}
export function mouldSolved(p: MouldSetup, set: Vals) {
  const g = p.goal
  if (!g) return false
  const s = mouldAt(p, set)
  return s.cov.every((v, i) => within(v, g.cov?.[i])) && within(s.long, g.long) && within(s.short, g.short) && within(s.turn, g.turn)
}
export const mouldGoal = (p: MouldSetup) => judge(mouldSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => mouldSolved(p, set)))
