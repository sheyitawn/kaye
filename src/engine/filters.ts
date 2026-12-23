/* A belief that learns: the maths behind the pictures of maths unit 11 (blending, belief on a grid, bells, Kalman filters). */
import type { Range } from './chance'
import { bell, judge, settings, starts, within } from './longrun'
import type { Verdict } from './nearest'
import type { Pt } from './plotModels'

type Set = Record<string, number>
type Window = [number, number]
type Pair = [number, number]
/** A symmetric 2 × 2 table: both variances, and the covariance in the middle. */
export type Cov = [number, number, number]

/** Repeatable random numbers from 0 to 1, so a lesson looks the same every time. */
export function seeded(seed: number) {
  let a = seed * 7919 + 13
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rms = (l: number[]) => Math.sqrt(l.reduce((t, v) => t + v * v, 0) / Math.max(1, l.length))
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0)

/* Something moves, a sensor reads it, a filter follows. */
export const COURSES = {
  still: () => 0,
  steady: (k, s) => s.speed * k,
  stop: (k, s) => s.speed * Math.min(k, s.at),
  turn: (k, s) => s.speed * (k < s.at ? k : 2 * s.at - k),
  faster: (k, s) => s.speed * k + (s.accel * k * k) / 2,
  wave: (k, s) => s.size * Math.sin((2 * Math.PI * k) / s.period),
} satisfies Record<string, (k: number, s: Set) => number>
export interface TrackSetup {
  course: keyof typeof COURSES
  /** The truth: start, speed, at, accel, size, period. The sensor: noise. The filter: x0, and v0, g, h or u, P0, Q, R. */
  set: Set
  n: number
  seed: number
  /** gh: guess with a speed that is learnt (h = 0: a speed that is taken as given). kalman: guess with a known step u, and a gain that is worked out. */
  filter: 'gh' | 'kalman'
  sliders?: Range[]
  /** Errors count from this reading on. */
  from?: number
  /** error: typical error against the truth. lag: how far behind at the end. over: how far it swings past the truth. inside: share of surprises within two of their spreads. */
  goal?: { text: string; error?: Window; lag?: Window; over?: Window; inside?: Window; set?: Record<string, Window> }
}
export interface Tracked { truth: number[]; z: number[]; x: number[]; guess: number[]; gain: number[]; P: number[]; surprise: number[]; S: number[]; error: number; raw: number; lag: number; over: number; inside: number }
export function track(p: TrackSetup, set: Set, seed = p.seed): Tracked {
  const s: Set = { start: 0, speed: 0, noise: 0, h: 0, v0: 0, u: 0, P0: 0, Q: 0, R: 1, ...p.set, ...set }
  const r = seeded(seed)
  const truth = Array.from({ length: p.n }, (_, k) => s.start + COURSES[p.course](k + 1, s))
  const z = truth.map((t) => { const e = bell(r); return t + s.noise * e })
  const out: Tracked = { truth, z, x: [], guess: [], gain: [], P: [], surprise: [], S: [], error: 0, raw: 0, lag: 0, over: 0, inside: 0 }
  let [x, v, P] = [s.x0 ?? s.start, s.v0, s.P0]
  for (const reading of z) {
    const guess = x + (p.filter === 'gh' ? v : s.u)
    P += s.Q
    const g = p.filter === 'gh' ? s.g : P / (P + s.R)
    const y = reading - guess
    out.guess.push(guess); out.surprise.push(y); out.S.push(P + s.R); out.gain.push(g)
    x = guess + g * y
    v += s.h * y
    P *= 1 - g
    out.x.push(x); out.P.push(P)
  }
  const from = (p.from ?? 1) - 1
  const off = out.x.map((v, k) => v - truth[k])
  const side = Math.sign((s.x0 ?? s.start) - s.start || off[0] || 1)
  out.error = rms(off.slice(from))
  out.raw = rms(z.map((v, k) => v - truth[k]).slice(from))
  out.lag = -sum(off.slice(-5)) / 5
  out.over = Math.max(0, ...off.map((e) => -side * e))
  out.inside = (100 * out.surprise.slice(from).filter((y, k) => Math.abs(y) <= 2 * Math.sqrt(out.S[from + k])).length) / (p.n - from)
  return out
}
export function trackSolved(p: TrackSetup, set: Set, seed = p.seed) {
  const g = p.goal
  if (!g) return false
  const t = track(p, set, seed)
  return within(t.error, g.error) && within(t.lag, g.lag) && within(t.over, g.over) && within(t.inside, g.inside) && Object.entries(g.set ?? {}).every(([k, w]) => within(set[k], w))
}
export const trackGoal = (p: TrackSetup): Verdict => judge(trackSolved(p, starts(p.sliders)), () => settings(p.sliders).some((set) => trackSolved(p, set)))

/* You are the filter: a guess, a reading, and you say where the thing is. */
export interface BlendSetup { course: keyof typeof COURSES; set: Set; n: number; seed: number; goal: { text: string; better: number } }
export function blendRun(p: BlendSetup, shares: number[], seed = p.seed) {
  const all = track({ ...p, goal: undefined, filter: 'gh' }, { g: 1, h: 0 }, seed)
  const start = p.set.x0 ?? p.set.start ?? 0
  const x: number[] = [], guess: number[] = []
  for (let k = 0; k < p.n; k++) { guess.push((x.at(-1) ?? start) + (p.set.v0 ?? 0)); if (k >= shares.length) break; x.push(guess[k] + shares[k] * (all.z[k] - guess[k])) }
  const off = (l: number[]) => rms(l.map((v, k) => v - all.truth[k]))
  return { truth: all.truth, z: all.z, x, guess, mine: off(x), raw: off(all.z.slice(0, x.length)), blind: off(all.truth.slice(0, x.length).map((_, k) => start + (k + 1) * (p.set.v0 ?? 0))) }
}
export const blendSolved = (p: BlendSetup, shares: number[], seed = p.seed) => { const r = blendRun(p, shares, seed); return shares.length >= p.n && r.mine <= p.goal.better * r.raw }
export const blendGoal = (p: BlendSetup): Verdict => judge(blendSolved(p, []), () => Array.from({ length: 21 }, (_, i) => i / 20).some((w) => blendSolved(p, Array(p.n).fill(w))))

/* Where am I? A belief over places in a row, a sensor that knows two words, and steps that can go wrong. */
export interface HallSetup {
  /** One figure for each place: 1 where there is a door (or a post, a crane), 0 where there is none. */
  map: string
  /** After the last place comes the first again. */
  ring?: boolean
  /** The chance that the sensor reports a door at a door, and at a place without one. */
  hit: number
  wrong: number
  /** Chances to stay, to move one place, to move two. */
  step?: [number, number, number]
  /** free: you choose what the sensor says. live: a hidden robot, and a sensor that says what it says. plan: the story is given, you put up the doors. */
  mode: 'free' | 'live' | 'plan'
  prior?: number[]
  /** For plan: d = door, w = wall, > = one step. */
  story?: string
  /** For plan: at most this many places may be changed. */
  build?: number
  at?: number
  /** peak: the largest share is at least this (at place `at`, counted from 1). flat: no share is larger. */
  goal?: { text: string; peak?: number; at?: number; flat?: number; presses?: Window }
}
export const evenly = (n: number) => Array<number>(n).fill(1 / n)
export const hallStart = (p: HallSetup) => p.prior ?? evenly(p.map.length)
export const chanceOf = (p: Pick<HallSetup, 'hit' | 'wrong'>, door: boolean, word: string) => { const yes = door ? p.hit : p.wrong; return word === 'd' ? yes : 1 - yes }
/** One word from the sensor. Nothing if the word was impossible. */
export function hear(p: Pick<HallSetup, 'hit' | 'wrong'>, map: string, belief: number[], word: string): number[] | null {
  const raw = belief.map((b, i) => b * chanceOf(p, map[i] === '1', word))
  const total = sum(raw)
  return total > 1e-12 ? raw.map((v) => v / total) : null
}
/** One step to the right, with its doubt. Without a ring the last place holds what would go further. */
export function rolled(p: Pick<HallSetup, 'step' | 'ring'>, belief: number[]) {
  const n = belief.length
  const next = Array<number>(n).fill(0)
  belief.forEach((b, i) => (p.step ?? [0, 1, 0]).forEach((q, k) => { next[p.ring ? (i + k) % n : Math.min(n - 1, i + k)] += b * q }))
  return next
}
export const follow = (p: HallSetup, map: string, story: string) => [...story].reduce<number[] | null>((b, c) => b && (c === '>' ? rolled(p, b) : hear(p, map, b, c)), hallStart(p))
export const changes = (a: string, b: string) => [...a].filter((c, i) => c !== b[i]).length
export function hallSolved(p: HallSetup, belief: number[], presses: number, truth?: number) {
  const g = p.goal
  if (!g) return false
  const top = Math.max(...belief), at = belief.indexOf(top)
  return (g.peak === undefined || (top >= g.peak - 1e-9 && (g.at === undefined || at === g.at - 1) && (p.mode !== 'live' || at === truth))) && (g.flat === undefined || top <= g.flat + 1e-9) && within(presses, g.presses)
}
/** A hidden robot walks: feel, roll, feel, roll. How many presses until the goal is reached? */
export function hallWalk(p: HallSetup, seed: number, max = 160) {
  const r = seeded(seed)
  let at = (p.at ?? 1) - 1, belief = hallStart(p)
  for (let k = 1; k <= max; k++) {
    if (k % 2) belief = hear(p, p.map, belief, r() < chanceOf(p, p.map[at] === '1', 'd') ? 'd' : 'w')!
    else { belief = rolled(p, belief); at = wander(p, at, r()) }
    if (hallSolved(p, belief, k, at)) return k
  }
  return Infinity
}
export function wander(p: HallSetup, at: number, u: number) {
  const [stay, one] = p.step ?? [0, 1, 0]
  const to = at + (u < stay ? 0 : u < stay + one ? 1 : 2)
  return p.ring ? to % p.map.length : Math.min(p.map.length - 1, to)
}
const told = (p: HallSetup, map: string) => { const b = follow(p, map, p.story ?? ''); return !!b && hallSolved(p, b, 0) }
export const hallGoal = (p: HallSetup): Verdict => judge(p.mode === 'plan' ? told(p, p.map) : hallSolved(p, hallStart(p), 0, (p.at ?? 1) - 1), () => {
  if (p.mode === 'live') return Array.from({ length: 40 }, (_, i) => hallWalk(p, i + 1)).filter(Number.isFinite).length >= 36
  if (p.mode === 'plan') {
    let maps = [p.map]
    for (let k = 0; k < (p.build ?? 1); k++) maps = [...new Set(maps.flatMap((m) => [m, ...Array.from(m, (c, i) => m.slice(0, i) + (c === '1' ? '0' : '1') + m.slice(i + 1))]))]
    return maps.some((m) => told(p, m))
  }
  let all = [hallStart(p)]
  for (let k = 1; k <= Math.min(p.goal?.presses?.[1] ?? 7, 9); k++) {
    all = all.flatMap((b) => ['d', 'w', '>'].map((c) => (c === '>' ? rolled(p, b) : hear(p, p.map, b, c))).filter((v) => !!v))
    if (all.some((b) => hallSolved(p, b, k))) return true
  }
  // Rolling on and on is allowed too.
  let b = hallStart(p)
  return Array.from({ length: 60 }, (_, k) => { b = rolled(p, b); return hallSolved(p, b, k + 1) }).some(Boolean)
})
export const hallSound = (p: HallSetup) => (!p.prior || (p.prior.length === p.map.length && Math.abs(sum(p.prior) - 1) < 1e-9)) && Math.abs(sum(p.step ?? [0, 1, 0]) - 1) < 1e-9

/* Two bells, multiplied point by point. */
export interface BellsSetup {
  a: { m: number; s: number }
  b: { m: number; s: number }
  from: number
  to: number
  snap: number
  /** Names of settings: am, as, bm, bs. */
  sliders?: Range[]
  /** Where the line stands that reads off the heights. Without it: the finished product. */
  start?: number
  goal?: { text: string; top?: boolean; m?: Window; s?: Window; trust?: Window }
}
/** The product of two bells, brought back to area 1. Works with variances. */
export const product = (m1: number, v1: number, m2: number, v2: number) => ({ m: (v2 * m1 + v1 * m2) / (v1 + v2), v: (v1 * v2) / (v1 + v2), trust: v1 / (v1 + v2) })
export const bellsAt = (p: BellsSetup, set: Set) => {
  const a = { m: set.am ?? p.a.m, s: set.as ?? p.a.s }, b = { m: set.bm ?? p.b.m, s: set.bs ?? p.b.s }
  const c = product(a.m, a.s ** 2, b.m, b.s ** 2)
  return { a, b, c: { m: c.m, s: Math.sqrt(c.v) }, trust: c.trust }
}
export function bellsSolved(p: BellsSetup, set: Set, x?: number) {
  const g = p.goal
  if (!g) return false
  const { c, trust } = bellsAt(p, set)
  return (!g.top || (x !== undefined && Math.abs(x - c.m) <= p.snap / 2 + 1e-9)) && within(c.m, g.m) && within(c.s, g.s) && within(trust, g.trust)
}
export const bellsGoal = (p: BellsSetup): Verdict => judge(bellsSolved(p, starts(p.sliders), p.start), () => settings(p.sliders).some((set) => (p.goal?.top ? Array.from({ length: Math.round((p.to - p.from) / p.snap) + 1 }, (_, i) => p.from + i * p.snap) : [p.start]).some((x) => bellsSolved(p, set, x))))

/* One bell that moves and reads, one press at a time. */
export interface CycleSetup {
  x: number
  P: number
  /** What a step is meant to be, and its variance. */
  u: number
  Q: number
  R: number
  /** Where it really stands, and by how much each reading is off. */
  truth: number
  off: number[]
  goal?: { text: string; P?: Window; rolls?: Window; reads?: Window; presses?: Window }
}
export interface CycleState { x: number; P: number; truth: number; rolls: number; reads: number; last?: { kind: 'roll' | 'read'; x: number; P: number; z?: number; K?: number } }
export const cycleStart = (p: CycleSetup): CycleState => ({ x: p.x, P: p.P, truth: p.truth, rolls: 0, reads: 0 })
export function cycleStep(p: CycleSetup, s: CycleState, kind: 'roll' | 'read'): CycleState {
  const last = { kind, x: s.x, P: s.P }
  if (kind === 'roll') return { ...s, x: s.x + p.u, P: s.P + p.Q, truth: s.truth + p.u, rolls: s.rolls + 1, last }
  const z = s.truth + p.off[s.reads % p.off.length]
  const K = s.P / (s.P + p.R)
  return { ...s, x: s.x + K * (z - s.x), P: (1 - K) * s.P, reads: s.reads + 1, last: { ...last, z, K } }
}
export const cycleSolved = (p: CycleSetup, s: CycleState) => !!p.goal && within(s.P, p.goal.P) && within(s.rolls, p.goal.rolls) && within(s.reads, p.goal.reads) && within(s.rolls + s.reads, p.goal.presses)
export const cycleGoal = (p: CycleSetup): Verdict => judge(cycleSolved(p, cycleStart(p)), () => {
  let all = [cycleStart(p)]
  for (let k = 0; k < 10; k++) { all = all.flatMap((s) => (['roll', 'read'] as const).map((kind) => cycleStep(p, s, kind))); if (all.some((s) => cycleSolved(p, s))) return true }
  return false
})

/* Two numbers at once: where it is, and how fast. */
export interface StateSetup {
  x: Pair
  P: Cov
  dt: number
  /** The spread of a push nobody knows of, for one step, in units per second². */
  push: number
  /** The spread of a reading of the place. */
  r: number
  truth: Pair
  off: number[]
  /** stretch: a slider for the time that passes. steps: roll and read. */
  mode: 'stretch' | 'steps'
  sliders?: Range[]
  goal?: { text: string; place?: Window; speed?: Window; link?: Window; reads?: Window; presses?: Window }
}
export interface Placed { x: Pair; P: Cov; truth: Pair; rolls: number; reads: number; last?: { kind: 'roll' | 'read'; x: Pair; P: Cov; z?: number; K?: Pair } }
export const placedStart = (p: StateSetup): Placed => ({ x: p.x, P: p.P, truth: p.truth, rolls: 0, reads: 0 })
/** F x and F P Fᵀ + Q, with F = [1 dt; 0 1] and a push that lasts the whole step. */
export function ahead(x: Pair, [a, b, d]: Cov, dt: number, push: number): { x: Pair; P: Cov } {
  const q = push * push
  return { x: [x[0] + dt * x[1], x[1]], P: [a + 2 * dt * b + dt * dt * d + (q * dt ** 4) / 4, b + dt * d + (q * dt ** 3) / 2, d + q * dt * dt] }
}
/** A reading of the place alone corrects both numbers. */
export function corrected(x: Pair, [a, b, d]: Cov, z: number, r: number): { x: Pair; P: Cov; K: Pair } {
  const S = a + r * r, K: Pair = [a / S, b / S], y = z - x[0]
  return { x: [x[0] + K[0] * y, x[1] + K[1] * y], P: [(1 - K[0]) * a, (1 - K[0]) * b, d - K[1] * b], K }
}
export function placedStep(p: StateSetup, set: Set, s: Placed, kind: 'roll' | 'read'): Placed {
  const last = { kind, x: s.x, P: s.P }
  const dt = set.dt ?? p.dt
  if (kind === 'roll') return { ...s, ...ahead(s.x, s.P, dt, set.push ?? p.push), truth: [s.truth[0] + dt * s.truth[1], s.truth[1]], rolls: s.rolls + 1, last }
  const z = s.truth[0] + p.off[s.reads % p.off.length]
  const { x, P, K } = corrected(s.x, s.P, z, set.r ?? p.r)
  return { ...s, x, P, reads: s.reads + 1, last: { ...last, z, K } }
}
export const linkOf = ([a, b, d]: Cov) => b / Math.sqrt(a * d)
export function stateSolved(p: StateSetup, s: Placed) {
  const g = p.goal
  return !!g && within(Math.sqrt(s.P[0]), g.place) && within(Math.sqrt(s.P[2]), g.speed) && within(linkOf(s.P), g.link) && within(s.reads, g.reads) && within(s.rolls + s.reads, g.presses)
}
/** For stretch: the belief after the time on the slider. */
export const stretched = (p: StateSetup, set: Set): Placed => ({ ...placedStart(p), ...ahead(p.x, p.P, set.dt ?? p.dt, set.push ?? p.push) })
export const stateGoal = (p: StateSetup): Verdict => p.mode === 'stretch'
  ? judge(stateSolved(p, stretched(p, starts(p.sliders))), () => settings(p.sliders).some((set) => stateSolved(p, stretched(p, set))))
  : judge(stateSolved(p, placedStart(p)), () => {
    let all = [placedStart(p)]
    for (let k = 0; k < 10; k++) { all = all.flatMap((s) => (['roll', 'read'] as const).map((kind) => placedStep(p, {}, s, kind))); if (all.some((s) => stateSolved(p, s))) return true }
    return false
  })

/* Two clouds in the plane: each a belief about the same spot. */
export interface Blob { at: Pair; long: number; short: number; turn: number }
export interface CloudsSetup {
  a: Blob
  b: Blob
  /** Names of settings: aturn, bturn, along, ashort, blong, bshort, bx, by. */
  sliders?: Range[]
  goal?: { text: string; long?: Window; area?: Window; set?: Record<string, Window> }
}
export function covOf({ long, short, turn }: Pick<Blob, 'long' | 'short' | 'turn'>): Cov {
  const [c, s, l, k] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180), long ** 2, short ** 2]
  return [l * c * c + k * s * s, (l - k) * c * s, l * s * s + k * c * c]
}
/** The half axes (one spread) and the turn in degrees of the ellipse that belongs to a covariance. */
export function blobOf(at: Pair, [a, b, d]: Cov): Blob {
  const mid = (a + d) / 2, half = Math.hypot((a - d) / 2, b)
  return { at, long: Math.sqrt(mid + half), short: Math.sqrt(Math.max(0, mid - half)), turn: (Math.atan2(2 * b, a - d) * 90) / Math.PI }
}
const flip = ([a, b, d]: Cov): Cov => { const det = a * d - b * b; return [d / det, -b / det, a / det] }
const on = ([a, b, d]: Cov, [x, y]: Pair): Pair => [a * x + b * y, b * x + d * y]
/** Certainties (inverse covariances) add up, and the centres are weighted with them. */
export function meld(p: Blob, q: Blob) {
  const [A, B] = [flip(covOf(p)), flip(covOf(q))]
  const P = flip([A[0] + B[0], A[1] + B[1], A[2] + B[2]])
  const [u, v] = [on(A, p.at), on(B, q.at)]
  return { P, blob: blobOf(on(P, [u[0] + v[0], u[1] + v[1]]), P) }
}
export const cloudsAt = (p: CloudsSetup, set: Set) => {
  const one = (c: Blob, k: string): Blob => ({ at: [set[`${k}x`] ?? c.at[0], set[`${k}y`] ?? c.at[1]], long: set[`${k}long`] ?? c.long, short: set[`${k}short`] ?? c.short, turn: set[`${k}turn`] ?? c.turn })
  const [a, b] = [one(p.a, 'a'), one(p.b, 'b')]
  return { a, b, ...meld(a, b) }
}
export const areaOfBlob = (b: Blob) => Math.PI * b.long * b.short
export function cloudsSolved(p: CloudsSetup, set: Set) {
  const g = p.goal
  if (!g) return false
  const { blob } = cloudsAt(p, set)
  return within(blob.long, g.long) && within(areaOfBlob(blob), g.area) && Object.entries(g.set ?? {}).every(([k, w]) => within(set[k], w))
}
export const cloudsGoal = (p: CloudsSetup): Verdict => judge(cloudsSolved(p, starts(p.sliders)), () => settings(p.sliders).some((set) => cloudsSolved(p, set)))

/* A line that takes one point at a time, and forgets the points. */
export interface RefitSetup {
  pts: Pt[]
  /** The spread of a reading, and how unsure height and slope are at the start. */
  noise: number
  loose: [number, number]
  start: [number, number]
  x: Window
  y: Window
  goal: { text: string; n: number }
}
export interface Fitted { w: Pair; P: Cov; K: Pair; y: number; trust: number }
export function refitAll(p: Pick<RefitSetup, 'pts' | 'noise' | 'loose' | 'start'>, n = p.pts.length, shift = 0): Fitted[] {
  const out: Fitted[] = [{ w: p.start, P: [p.loose[0] ** 2, 0, p.loose[1] ** 2], K: [0, 0], y: 0, trust: 0 }]
  p.pts.slice(0, n).forEach(([x, raw], i) => {
    const { w, P } = out[i]
    const z = raw + (i === n - 1 ? shift : 0)
    const Ph: Pair = [P[0] + P[1] * x, P[1] + P[2] * x]
    const S = Ph[0] + Ph[1] * x + p.noise ** 2
    const K: Pair = [Ph[0] / S, Ph[1] / S], y = z - w[0] - w[1] * x
    out.push({ w: [w[0] + K[0] * y, w[1] + K[1] * y], P: [P[0] - K[0] * Ph[0], P[1] - K[0] * Ph[1], P[2] - K[1] * Ph[1]], K, y, trust: 1 - p.noise ** 2 / S })
  })
  return out
}
export const refitGoal = (p: RefitSetup): Verdict => judge(p.goal.n <= 0, () => p.goal.n <= p.pts.length)
