/* Where is the boat? A harbour, noisy moves, range readings and beliefs: the maths behind the pictures of robotics unit 11, first part. */
import type { Range } from './chance'
import { Phi } from './curves'
import { seeded } from './filters'
import { anySetting, bell, judge, settings, starts, within } from './longrun'
import type { Verdict } from './nearest'
import type { Random } from './numbers'
import type { Pt } from './plotModels'
import { comb } from './swarm'

type Set = Record<string, number>
type Window = [number, number]
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0)
const share = (l: number[]) => { const t = sum(l); return l.map((v) => v / t) }
const deg = Math.PI / 180
/** East, north, and the heading in radians, clockwise from north. */
export type Pose = [number, number, number]
export const wrap = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI))
export const poseOf = ([e, n, h]: Pose): Pose => [e, n, h * deg]
const held = (s: Set, want?: Record<string, Window>) => Object.entries(want ?? {}).every(([k, w]) => within(s[k], w))

/* Harbours, made of rectangles of land. */
export type Land = [number, number, number, number]
export const HARBOURS = {
  /** No two places look alike. The mouth is at the lower right. */
  basin: [[-30, 22, 30, 30], [-30, -30, -24, 22], [-24, -30, 30, -22], [24, -8, 30, 22], [-8, 6, -4, 22], [8, -22, 14, -12], [-24, -12, -16, -4]],
  /** Turn it by half a turn and it looks the same. */
  twin: [[-30, 22, 30, 30], [-30, -30, 30, -22], [-30, -22, -24, 22], [24, -22, 30, 22], [-12, 8, -7, 22], [7, -22, 12, -8]],
  /** The twin with a shed in one corner. */
  shed: [[-30, 22, 30, 30], [-30, -30, 30, -22], [-30, -22, -24, 22], [24, -22, 30, 22], [-12, 8, -7, 22], [7, -22, 12, -8], [12, 12, 24, 22]],
  /** A single straight quay, 4 m thick, with water behind it. */
  quay: [[-30, 8, 30, 12]],
  open: [],
} satisfies Record<string, Land[]>
export type HarbourName = keyof typeof HARBOURS
const landOf = (name: HarbourName): Land[] => HARBOURS[name]
export const ashore = (name: HarbourName, e: number, n: number) => landOf(name).some(([a, b, c, d]) => e > a && e < c && n > b && n < d)
/** How far a beam runs before it meets land, at most `max`. Angle clockwise from north. */
export function cast(name: HarbourName, e: number, n: number, angle: number, max: number) {
  const [u, v] = [Math.sin(angle), Math.cos(angle)]
  let best = max
  for (const [a, b, c, d] of landOf(name)) {
    let [lo, hi] = [0, best]
    for (const [p, q, s, t] of [[e, u, a, c], [n, v, b, d]]) {
      if (Math.abs(q) < 1e-12) { if (p < s || p > t) lo = Infinity; continue }
      const [x, y] = [(s - p) / q, (t - p) / q]
      lo = Math.max(lo, Math.min(x, y)); hi = Math.min(hi, Math.max(x, y))
    }
    if (lo <= hi) best = Math.min(best, lo)
  }
  return best
}
/** How far it is to the nearest land. */
export function toLand(name: HarbourName, e: number, n: number) {
  let best = Infinity
  for (const [a, b, c, d] of landOf(name)) best = Math.min(best, Math.hypot(Math.max(a - e, 0, e - c), Math.max(b - n, 0, n - d)))
  return best
}

/* Moves. */
/** Hold a speed and a turn rate (radians per second) for t seconds. */
export function sail([e, n, h]: Pose, v: number, w: number, t: number): Pose {
  if (Math.abs(w) < 1e-9) return [e + v * t * Math.sin(h), n + v * t * Math.cos(h), h + w * t]
  const r = v / w
  return [e + r * (Math.cos(h) - Math.cos(h + w * t)), n + r * (Math.sin(h + w * t) - Math.sin(h)), h + w * t]
}
/** Turn, go straight, turn again. */
export const hop = ([e, n, h]: Pose, a: number, way: number, b: number): Pose => [e + way * Math.sin(h + a), n + way * Math.cos(h + a), h + a + b]
/** The order (speed, turn rate, extra turn rate at the end) that would have led from one pose to another in t seconds. */
export function orderFor(from: Pose, to: Pose, t: number) {
  const [x, y] = [to[0] - from[0], to[1] - from[1]], [s, c] = [Math.sin(from[2]), Math.cos(from[2])]
  const [f, g] = [x * s + y * c, x * c - y * s]
  // On a circle the way out leaves at half the angle of the arc.
  const half = Math.atan2(g, f), turn = wrap(2 * half), long = Math.hypot(f, g)
  const back = Math.abs(half) > Math.PI / 2
  const arc = Math.abs(turn) < 1e-9 ? long : (long * (turn / 2)) / Math.sin(turn / 2)
  return { v: ((back ? -1 : 1) * Math.abs(arc)) / t, w: turn / t, g: wrap(to[2] - from[2] - turn) / t }
}
/** Turn, way and turn between two poses. */
export function hopFor(from: Pose, to: Pose) {
  const way = Math.hypot(to[0] - from[0], to[1] - from[1]), a = way < 1e-9 ? 0 : wrap(Math.atan2(to[0] - from[0], to[1] - from[1]) - from[2])
  return { a, way, b: wrap(to[2] - from[2] - a) }
}

/* A cloud of places where the boat may be after an order that was not followed exactly. */
export interface WobbleSetup {
  /** order: speed and turn rate, held for a time. log: turn, way, turn, as read from the log. */
  kind: 'order' | 'log'
  r: number
  /** East, north, heading in degrees. */
  start: Pose
  /** order: [m/s, °/s, s]. log: [°, m, °]. One after the other. */
  legs: [number, number, number][]
  /**
   * n: guesses. v, w, t (or turn, way, last) replace the first leg.
   * order: a1 speed spread in % of the speed, a2 per °/s of turning (m/s), a3 turn-rate spread per m/s (°/s), a4 in % of the turn rate, a5 and a6 the same for the extra turn at the end.
   * log: a1 turn spread in % of the turn, a2 per metre of way (°), a3 way spread in % of the way, a4 per degree of turning (m).
   * check: 0 only the end is held against the map, 1 the whole way.
   */
  set: Set
  sliders?: Range[]
  seed: number
  map?: HarbourName
  /** A place to judge: the picture then says which order would have led there. East, north, heading in degrees. */
  probe?: Pose
  /** The place to judge stays where it is. */
  still?: boolean
  goal?: { text: string; along?: Window; across?: Window; turn?: Window; /** Guesses left, in percent. */ left?: Window; /** Guesses beyond the quay, in percent. */ beyond?: Window; /** The judged place: how many spreads off, all in all. */ odd?: Window; set?: Record<string, Window> }
}
const wobbleSet = (p: WobbleSetup, set: Set): Set => {
  const [a, b, c] = p.legs[0]
  return { n: 240, a1: 0, a2: 0, a3: 0, a4: 0, a5: 0, a6: 0, check: 0, ...(p.kind === 'order' ? { v: a, w: b, t: c } : { turn: a, way: b, last: c }), ...p.set, ...set }
}
/** The spreads that belong to one leg: speed (m/s), turn rate and last turn (°/s), or first turn (°), way (m), last turn (°). */
export function spreadsFor(kind: 'order' | 'log', s: Set, [a, b, c]: [number, number, number]): [number, number, number] {
  if (kind === 'order') return [Math.hypot((s.a1 / 100) * a, s.a2 * b), Math.hypot(s.a3 * a, (s.a4 / 100) * b), Math.hypot(s.a5 * a, (s.a6 / 100) * b)]
  return [Math.hypot((s.a1 / 100) * a, s.a2 * b), Math.hypot((s.a3 / 100) * b, s.a4 * (Math.abs(a) + Math.abs(c))), Math.hypot((s.a1 / 100) * c, s.a2 * b)]
}
const legsOf = (p: WobbleSetup, s: Set): [number, number, number][] => [p.kind === 'order' ? [s.v, s.w, s.t] : [s.turn, s.way, s.last], ...p.legs.slice(1)]
const go = (kind: 'order' | 'log', at: Pose, [a, b, c]: [number, number, number], [x, y, z]: [number, number, number] = [0, 0, 0]): Pose => {
  if (kind === 'log') return hop(at, (a + x) * deg, b + y, (c + z) * deg)
  const q = sail(at, a + x, (b + y) * deg, c)
  return [q[0], q[1], q[2] + z * c * deg]
}
export function wobbleAt(p: WobbleSetup, set: Set = {}) {
  const s = wobbleSet(p, set), dice = seeded(p.seed), legs = legsOf(p, s)
  const plan: Pose[] = [poseOf(p.start)]
  for (const l of legs) plan.push(go(p.kind, plan.at(-1)!, l))
  let pts = Array.from({ length: s.n }, () => plan[0])
  let all = s.n
  const clouds: Pose[][] = []
  for (const l of legs) {
    const [x, y, z] = spreadsFor(p.kind, s, l)
    pts = pts.flatMap((q) => {
      const err: [number, number, number] = [x * bell(dice), y * bell(dice), z * bell(dice)], end = go(p.kind, q, l, err)
      if (!p.map) return [end]
      if (ashore(p.map, end[0], end[1])) return []
      if (s.check && p.kind === 'order') for (let i = 1; i < 20; i++) { const m = sail(q, l[0] + err[0], (l[1] + err[1]) * deg, (l[2] * i) / 20); if (ashore(p.map, m[0], m[1])) return [] }
      if (s.check && p.kind === 'log') for (let i = 1; i < 20; i++) { const k = i / 20; if (ashore(p.map, q[0] + k * (end[0] - q[0]), q[1] + k * (end[1] - q[1]))) return [] }
      return [end]
    })
    clouds.push(pts)
  }
  all = Math.max(1, all)
  const end = plan.at(-1)!, n = Math.max(1, pts.length)
  const m = [0, 1].map((i) => sum(pts.map((q) => q[i])) / n), [si, co] = [Math.sin(end[2]), Math.cos(end[2])]
  const f = pts.map((q) => (q[0] - m[0]) * si + (q[1] - m[1]) * co), g = pts.map((q) => (q[0] - m[0]) * co - (q[1] - m[1]) * si), h = pts.map((q) => wrap(q[2] - end[2]) / deg)
  const sd = (l: number[]) => { const a = sum(l) / n; return Math.sqrt(sum(l.map((v) => (v - a) ** 2)) / n) }
  const top = p.map === 'quay' ? 12 : Infinity
  return { s, legs, plan, clouds, pts, mean: m as Pt, along: sd(f), across: sd(g), turn: sd(h), left: (100 * pts.length) / all, beyond: (100 * pts.filter((q) => q[1] >= top).length) / all }
}
/** The order that would have led to the judged place, and how many spreads each part of it is off. */
export function probeAt(p: WobbleSetup, set: Set, to: Pose) {
  const s = wobbleSet(p, set), leg = legsOf(p, s)[0], from = poseOf(p.start), sp = spreadsFor(p.kind, s, leg)
  const need: [number, number, number] = p.kind === 'order' ? (({ v, w, g }) => [v, w / deg, g / deg] as [number, number, number])(orderFor(from, to, leg[2])) : (({ a, way, b }) => [a / deg, way, b / deg] as [number, number, number])(hopFor(from, to))
  const off = p.kind === 'order' ? [need[0] - leg[0], need[1] - leg[1], need[2]] : [wrap((need[0] - leg[0]) * deg) / deg, need[1] - leg[1], wrap((need[2] - leg[2]) * deg) / deg]
  const z = off.map((v, i) => (sp[i] ? v / sp[i] : v === 0 ? 0 : Infinity))
  return { need, off, z, odd: Math.sqrt(sum(z.map((v) => v * v))) }
}
export function wobbleSolved(p: WobbleSetup, set: Set, to?: Pose) {
  const g = p.goal
  if (!g || (g.odd && !(to && within(probeAt(p, set, to).odd, g.odd)))) return false
  const w = wobbleAt(p, set)
  return within(w.along, g.along) && within(w.across, g.across) && within(w.turn, g.turn) && within(w.left, g.left) && within(w.beyond, g.beyond) && held(w.s, g.set)
}
export const wobbleGoal = (p: WobbleSetup): Verdict => judge(wobbleSolved(p, starts(p.sliders), p.probe && poseOf(p.probe)), () => anySetting(p.sliders, (set) => {
  if (!p.goal?.odd) return wobbleSolved(p, set)
  if (p.still) return wobbleSolved(p, set, poseOf(p.probe!))
  const end = wobbleAt(p, set).plan.at(-1)!
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) if (wobbleSolved(p, set, [Math.round(2 * end[0] + i) / 2, Math.round(2 * end[1] + j) / 2, (set.end ?? p.probe![2]) * deg])) return true
  return false
}))

/* Four reasons for a range reading. */
export interface CausesSetup {
  /** What the map says, and the largest reading of the sensor, in metres. */
  d: number
  max: number
  /** How the readings were really made: shares in percent (hit, short, max, rand), the spread of a hit and the mean way of an early echo, in metres. */
  truth: Set
  /** What the curve believes. The four shares may add up to anything; only their proportions count. */
  set: Set
  sliders?: Range[]
  n: number
  seed: number
  /** A button that lets the readings set the numbers, one round at a time. */
  round?: boolean
  goal?: { text: string; /** Bits per reading that a perfect fit would save. */ gap?: Window; rounds?: Window; set?: Record<string, Window> }
}
const KEYS = ['hit', 'short', 'max', 'rand'] as const
export type Cause = (typeof KEYS)[number]
export const CAUSES = KEYS
const SQ = Math.sqrt(2 * Math.PI)
/** The share and the density of each cause at a reading z below the largest one. */
export function causeAt(z: number, d: number, max: number, s: Set) {
  const [hit, short, top, rand] = share(KEYS.map((k) => Math.max(1e-6, s[k])))
  const area = Phi((max - d) / s.sd) - Phi(-d / s.sd)
  return { weights: [hit, short, top, rand], parts: z >= max ? [0, 0, top, 0] : [(hit * Math.exp(-0.5 * ((z - d) / s.sd) ** 2)) / (SQ * s.sd * area), z <= d ? (short * Math.exp(-z / s.len)) / s.len / (1 - Math.exp(-d / s.len)) : 0, 0, rand / max] }
}
export function causeLog(p: CausesSetup): number[] {
  const dice = seeded(p.seed), w = share(KEYS.map((k) => p.truth[k]))
  return Array.from({ length: p.n }, () => {
    let u = dice(), i = 0
    while (u >= w[i] && i < 3) u -= w[i++]
    if (i === 2) return p.max
    if (i === 3) return p.max * dice()
    for (;;) { const z = i === 0 ? p.d + p.truth.sd * bell(dice) : -p.truth.len * Math.log(1 - dice()); if (z > 0 && z < (i === 1 ? p.d : p.max)) return z }
  })
}
/** One round: share every reading out among the four causes, then set the numbers to what the shares say. */
export function causeRound(p: CausesSetup, log: number[], s: Set): Set {
  const r = log.map((z) => share(causeAt(z, p.d, p.max, s).parts)), all = KEYS.map((_, k) => sum(r.map((q) => q[k])))
  return { hit: (100 * all[0]) / log.length, short: (100 * all[1]) / log.length, max: (100 * all[2]) / log.length, rand: (100 * all[3]) / log.length, sd: Math.max(0.05, Math.sqrt(sum(log.map((z, i) => r[i][0] * (z - p.d) ** 2)) / Math.max(1e-9, all[0]))), len: Math.max(0.2, sum(log.map((z, i) => r[i][1] * z)) / Math.max(1e-9, all[1])) }
}
export const causeScore = (p: CausesSetup, log: number[], s: Set) => sum(log.map((z) => Math.log2(sum(causeAt(z, p.d, p.max, s).parts)))) / log.length
export function causeBest(p: CausesSetup, log: number[]) { let s = p.truth; for (let i = 0; i < 40; i++) s = causeRound(p, log, s); return s }
export const causesSet = (p: CausesSetup, set: Set): Set => ({ hit: 25, short: 25, max: 25, rand: 25, sd: 1, len: 5, ...p.set, ...set })
export function causesSolved(p: CausesSetup, s: Set, rounds: number, log = causeLog(p), best = causeScore(p, log, causeBest(p, log))) {
  const g = p.goal
  return !!g && within(best - causeScore(p, log, s), g.gap) && within(rounds, g.rounds) && held(s, g.set)
}
export function causesGoal(p: CausesSetup): Verdict {
  const log = causeLog(p), best = causeScore(p, log, causeBest(p, log)), s0 = causesSet(p, starts(p.sliders))
  return judge(causesSolved(p, s0, 0, log, best), () => {
    if (p.round) { let s = s0; for (let i = 1; i <= 60; i++) { s = causeRound(p, log, s); if (causesSolved(p, s, i, log, best)) return true } }
    if ((p.sliders?.length ?? 0) <= 2) return anySetting(p.sliders, (set) => causesSolved(p, causesSet(p, set), 0, log, best))
    // With many sliders: the best numbers, set as closely as the sliders allow.
    const b = causeBest(p, log), near = Object.fromEntries(p.sliders!.map((q) => [q.param, Math.max(q.min, Math.min(q.max, Math.round((b[q.param] - q.min) / q.step) * q.step + q.min))]))
    return causesSolved(p, causesSet(p, near), 0, log, best)
  })
}

/* A sweep of beams, laid on the map from wherever you think the boat is. */
export interface ScanSetup {
  map: HarbourName
  /** Where the sweep was really taken. East, north, heading in degrees. */
  truth: Pose
  start: Pose
  max: number
  /** beam: hold each reading against what the map predicts. field: ask how far each end point is from land. */
  mode: 'beam' | 'field'
  /** n: beams used. noise: their real spread in metres. told: the believed one. power: percent to which the score is softened. */
  set: Set
  sliders?: Range[]
  seed: number
  goal?: { text: string; off?: Window; turn?: Window; /** Mean miss of the end points in metres. */ miss?: Window; set?: Record<string, Window> }
}
export const scanSet = (p: ScanSetup, set: Set): Set => ({ n: 24, noise: 0.3, told: 1, power: 100, turn: p.start[2], ...p.set, ...set })
/** The angles (from the bow) and lengths of the sweep. */
export function sweepOf(map: HarbourName, at: Pose, n: number, max: number, noise: number, dice: Random) {
  return Array.from({ length: n }, (_, i) => { const a = (2 * Math.PI * i) / n, z = cast(map, at[0], at[1], at[2] + a, max); return { a, z: z >= max ? max : Math.max(0.1, Math.min(max, z + noise * bell(dice))) } })
}
/** The logarithm of how well a sweep fits a pose. */
export function sweepLog(map: HarbourName, q: Pose, rays: { a: number; z: number }[], max: number, told: number, mode: 'beam' | 'field') {
  let t = 0
  for (const { a, z } of rays) {
    if (mode === 'field') {
      if (z >= max) continue
      const g = toLand(map, q[0] + z * Math.sin(q[2] + a), q[1] + z * Math.cos(q[2] + a))
      t += Math.log(0.85 * Math.exp(-0.5 * (g / told) ** 2) / (SQ * told) + 0.15 / max)
    } else {
      const d = cast(map, q[0], q[1], q[2] + a, max)
      t += Math.log(z >= max ? (d >= max ? 0.9 : 0.05) : sum(causeAt(z, Math.min(d, max - 1e-6), max, { hit: d >= max ? 1 : 80, short: 8, max: 4, rand: 8, sd: told, len: 8 }).parts))
    }
  }
  return t
}
export function scanAt(p: ScanSetup, set: Set, at: Pt) {
  const s = scanSet(p, set), truth = poseOf(p.truth), q: Pose = [at[0], at[1], s.turn * deg]
  const rays = sweepOf(p.map, truth, s.n, p.max, s.noise, seeded(p.seed)).map((r) => {
    const h = q[2] + r.a, end: Pt = [q[0] + r.z * Math.sin(h), q[1] + r.z * Math.cos(h)]
    const d = cast(p.map, q[0], q[1], h, p.max), far = r.z >= p.max
    return { ...r, end, d, far, miss: p.mode === 'field' ? (far ? 0 : toLand(p.map, end[0], end[1])) : Math.abs(r.z - d) }
  })
  const used = p.mode === 'field' ? rays.filter((r) => !r.far) : rays
  const log = (s.power / 100) * sweepLog(p.map, q, rays, p.max, s.told, p.mode), best = (s.power / 100) * sweepLog(p.map, truth, rays, p.max, s.told, p.mode)
  return { s, q, rays, log, /** How many times likelier the true pose is, as a power of ten. */ behind: (best - log) / Math.LN10, off: Math.hypot(q[0] - truth[0], q[1] - truth[1]), turn: Math.abs(wrap(q[2] - truth[2])) / deg, miss: sum(used.map((r) => r.miss)) / Math.max(1, used.length), land: ashore(p.map, q[0], q[1]) }
}
export function scanSolved(p: ScanSetup, set: Set, at: Pt) {
  const g = p.goal
  if (!g) return false
  const s = scanAt(p, set, at)
  return within(s.off, g.off) && within(s.turn, g.turn) && within(s.miss, g.miss) && held(s.s, g.set)
}
export const scanGoal = (p: ScanSetup): Verdict => judge(scanSolved(p, starts(p.sliders), [p.start[0], p.start[1]]), () => {
  // Places near the truth, and near the start for puzzles that only ask for a small miss.
  const spots: Pt[] = [[Math.round(p.truth[0]), Math.round(p.truth[1])], [p.start[0], p.start[1]]]
  // In a harbour that looks the same after half a turn, the mirrored place is one too.
  for (const m of [p.truth, p.start, [-p.truth[0], -p.truth[1]]]) for (let e = -2; e <= 2; e++) for (let n = -2; n <= 2; n++) spots.push([Math.round(m[0]) + e, Math.round(m[1]) + n])
  return anySetting(p.sliders, (set) => spots.some((q) => scanSolved(p, set, q)))
})

/* A small piece of map, laid on the big one. */
export interface StampSetup {
  /** Rows from top to bottom: # land, . water, anything else unknown. */
  chart: string[]
  piece: string[]
  start: [number, number]
  /** Look at land only (the end points), or at water too. */
  land?: boolean
  goal?: { text: string; fit?: Window; clash?: Window; at?: [number, number] }
}
const cellOf = (rows: string[], x: number, y: number) => { const c = rows[y]?.[x]; return c === '#' ? 1 : c === '.' ? 0 : null }
export function stampAt(p: StampSetup, [x, y]: [number, number]) {
  const pairs = p.piece.flatMap((row, j) => [...row].map((_, i) => ({ i, j, a: cellOf(p.piece, i, j), b: cellOf(p.chart, x + i, y + j) }))).filter((c) => c.a !== null)
  const both = pairs.filter((c) => c.b !== null) as { i: number; j: number; a: number; b: number }[], n = Math.max(1, both.length)
  const m = (k: 'a' | 'b') => sum(both.map((c) => c[k])) / n, [ma, mb] = [m('a'), m('b')]
  const top = sum(both.map((c) => (c.a - ma) * (c.b - mb))), low = Math.sqrt(sum(both.map((c) => (c.a - ma) ** 2)) * sum(both.map((c) => (c.b - mb) ** 2)))
  const lands = pairs.filter((c) => c.a === 1)
  return { cells: pairs, fit: low < 1e-9 ? 0 : top / low, clash: both.filter((c) => c.a !== c.b).length, land: (100 * lands.filter((c) => c.b === 1).length) / Math.max(1, lands.length) }
}
export function stampSolved(p: StampSetup, at: [number, number]) {
  const g = p.goal, s = stampAt(p, at)
  return !!g && within(s.fit, g.fit) && within(s.clash, g.clash) && (!g.at || (g.at[0] === at[0] && g.at[1] === at[1]))
}
export const stampSpots = (p: StampSetup) => { const out: [number, number][] = []; for (let y = 0; y <= p.chart.length - p.piece.length; y++) for (let x = 0; x <= p.chart[0].length - p.piece[0].length; x++) out.push([x, y]); return out }
export const stampGoal = (p: StampSetup): Verdict => judge(stampSolved(p, p.start), () => stampSpots(p).some((q) => stampSolved(p, q)))

/* All poses from which one mark is seen just so, and a second mark that picks one of them. */
export interface RingSetup {
  r: number
  marks: { name: string; at: Pt }[]
  truth: Pose
  /** where: degrees around the first mark, clockwise from north. marks: how many are looked at. sr, sb: spreads of a distance (m) and a bearing (°), drawn as dots. */
  set: Set
  sliders?: Range[]
  seed: number
  goal?: { text: string; off?: Window; second?: Window; set?: Record<string, Window> }
}
export const seen = (q: Pose, m: Pt) => ({ d: Math.hypot(m[0] - q[0], m[1] - q[1]), b: wrap(Math.atan2(m[0] - q[0], m[1] - q[1]) - q[2]) })
export function ringAt(p: RingSetup, set: Set = {}) {
  const s: Set = { where: 0, marks: 1, sr: 0, sb: 0, n: 160, ...p.set, ...set }, truth = poseOf(p.truth), first = seen(truth, p.marks[0].at), m = p.marks[0].at
  const pose = (g: number, d = first.d, b = first.b): Pose => [m[0] + d * Math.sin(g), m[1] + d * Math.cos(g), wrap(g + Math.PI - b)]
  const at = pose(s.where * deg), dice = seeded(p.seed)
  const dots = s.sr || s.sb ? Array.from({ length: s.n }, () => pose(2 * Math.PI * dice(), first.d + s.sr * bell(dice), first.b + s.sb * deg * bell(dice))) : []
  const others = p.marks.slice(1, s.marks).map((k) => { const real = seen(truth, k.at), here = seen(at, k.at); return { ...k, real, here, off: Math.hypot(here.d - real.d, 0.2 * (wrap(here.b - real.b) / deg)) } })
  return { s, at, first, dots, others, off: Math.hypot(at[0] - truth[0], at[1] - truth[1]), second: others.length ? Math.abs(others[0].here.d - others[0].real.d) : Infinity }
}
export function ringSolved(p: RingSetup, set: Set) {
  const g = p.goal, q = ringAt(p, set)
  return !!g && within(q.off, g.off) && within(q.second, g.second) && held(q.s, g.set)
}
export const ringGoal = (p: RingSetup): Verdict => judge(ringSolved(p, starts(p.sliders)), () => settings(p.sliders).some((set) => ringSolved(p, set)))

/* A quay with gates that all look alike, and a belief in every cell along it. */
export interface GatesSetup {
  n: number
  gates: number[]
  /** Metres per cell. */
  cell: number
  /** Chance that the camera says "gate" in front of a gate, and in front of a plain wall. */
  see: [number, number]
  /** Chances that one drive ends a cell short, right, or a cell too far. */
  miss: [number, number, number]
  step: number
  at: number
  /** Where it's believed to be at the start. Nothing: anywhere. */
  prior?: number
  /** Looks (from 1) that go wrong. */
  wrong?: number[]
  /** Can go back as well. */
  back?: boolean
  /** Where the boat is carried to, by a button. */
  carry?: number
  goal?: { text: string; /** Belief in the true cell and its neighbours, in percent. */ near?: Window; presses?: Window; carried?: boolean; /** At least so many heaps of belief. */ heaps?: Window }
}
export interface GatesState { bel: number[]; at: number; n: number; looks: number; said?: boolean; carried?: boolean; edge?: boolean }
export const gatesStart = (p: GatesSetup): GatesState => ({ bel: share(Array.from({ length: p.n }, (_, i) => (p.prior === undefined ? 1 : Math.exp(-0.5 * ((i - p.prior) / 0.8) ** 2)))), at: p.at, n: 0, looks: 0 })
export function gatesLook(p: GatesSetup, s: GatesState): GatesState {
  const looks = s.looks + 1, said = p.gates.includes(s.at) !== !!p.wrong?.includes(looks)
  return { ...s, said, looks, n: s.n + 1, edge: false, bel: share(s.bel.map((b, i) => { const q = p.see[p.gates.includes(i) ? 0 : 1]; return b * (said ? q : 1 - q) })) }
}
export function gatesDrive(p: GatesSetup, s: GatesState, way = 1): GatesState {
  if (s.at + way * p.step > p.n - 1 || s.at + way * p.step < 0) return { ...s, edge: true }
  const bel = s.bel.map(() => 0)
  s.bel.forEach((b, i) => p.miss.forEach((q, k) => { bel[Math.max(0, Math.min(p.n - 1, i + way * (p.step + k - 1)))] += b * q }))
  return { ...s, bel, at: s.at + way * p.step, n: s.n + 1, said: undefined, edge: false }
}
export const gatesCarry = (p: GatesSetup, s: GatesState): GatesState => ({ ...s, at: p.carry!, carried: true, said: undefined, edge: false, n: s.n + 1 })
export const gatesNear = (s: GatesState) => 100 * sum(s.bel.slice(Math.max(0, s.at - 1), s.at + 2))
/** Heaps that hold a tenth of the belief or more, parted by cells with little. */
export function heaps(bel: number[], least = 0.1) {
  const low = Math.max(...bel) / 6
  let [n, t] = [0, 0]
  for (const b of [...bel, 0]) { if (b > low) t += b; else { if (t >= least) n++; t = 0 } }
  return n
}
export const gatesSolved = (p: GatesSetup, s: GatesState) => !!p.goal && s.n > 0 && within(gatesNear(s), p.goal.near) && within(s.n, p.goal.presses) && (!p.goal.carried || !!s.carried) && within(heaps(s.bel), p.goal.heaps)
/** Is there an order of at most twelve presses that does it? Searched with the state cut down to where the boat is and what was pressed. */
export const gatesGoal = (p: GatesSetup): Verdict => judge(gatesSolved(p, gatesStart(p)), () => {
  let list = [gatesStart(p)]
  for (let i = 0; i < 14; i++) {
    const next = list.flatMap((s) => [gatesLook(p, s), gatesDrive(p, s), ...(p.back ? [gatesDrive(p, s, -1)] : []), ...(p.carry !== undefined && !s.carried ? [gatesCarry(p, s)] : [])]).filter((s) => !s.edge)
    if (next.some((s) => gatesSolved(p, s))) return true
    // Keep the most promising ones.
    list = next.sort((a, b) => gatesNear(b) + (b.carried ? 200 : 0) - gatesNear(a) - (a.carried ? 200 : 0)).slice(0, 60)
  }
  return false
})

/* Several stories about where the boat is, each with its own bell and its own weight. */
export interface StoriesSetup {
  /** Lights along the quay, all alike, in metres. */
  lights: number[]
  length: number
  /** The stories at the start: place, spread, weight. */
  first: [number, number, number][]
  at: number
  /** Metres driven before each look, and what the sensor then says too much, in metres. */
  drives: number[]
  off: number[]
  /** k: how many looks. keep: stories kept. sd: spread of a drive. sr: of the distance to the light. gate: spreads, beyond which a match is dropped. */
  set: Set
  sliders?: Range[]
  goal?: { text: string; off?: Window; sure?: Window; set?: Record<string, Window> }
}
export interface Story { m: number; s: number; w: number }
export function storiesAt(p: StoriesSetup, set: Set = {}) {
  const s: Set = { k: 0, keep: 4, sd: 0.8, sr: 0.5, gate: 4, ...p.set, ...set }
  let list: Story[] = p.first.map(([m, sd, w]) => ({ m, s: sd, w })), at = p.at, lost = 0
  let saw: number | undefined
  for (let i = 0; i < Math.min(s.k, p.drives.length); i++) {
    at += p.drives[i]
    list = list.map((q) => ({ ...q, m: q.m + p.drives[i], s: Math.hypot(q.s, s.sd) }))
    const ahead = p.lights.filter((l) => l > at)
    if (!ahead.length) break
    // The distance to the next light ahead, whichever that is.
    saw = ahead[0] - at + p.off[i % p.off.length]
    const next = list.flatMap((q) => p.lights.flatMap((l): Story[] => {
      const v = q.s ** 2 + s.sr ** 2, e = l - q.m - saw!
      if (e * e > s.gate ** 2 * v) return []
      const k = q.s ** 2 / v
      return [{ m: q.m + k * e, s: Math.sqrt((1 - k) * q.s ** 2), w: (q.w * Math.exp((-0.5 * e * e) / v)) / Math.sqrt(v) }]
    })).sort((a, b) => b.w - a.w)
    if (!next.length) { lost++; continue }
    const best = next.slice(0, s.keep), t = sum(best.map((q) => q.w))
    list = best.map((q) => ({ ...q, w: q.w / t }))
  }
  const top = list.reduce((a, b) => (b.w > a.w ? b : a))
  return { s, list, at, saw, lost, top, off: Math.abs(top.m - at), sure: 100 * sum(list.filter((q) => Math.abs(q.m - at) < 3 * q.s + 0.5).map((q) => q.w)) }
}
export function storiesSolved(p: StoriesSetup, set: Set) {
  const g = p.goal, q = storiesAt(p, set)
  return !!g && within(q.off, g.off) && within(q.sure, g.sure) && held(q.s, g.set)
}
export const storiesGoal = (p: StoriesSetup): Verdict => judge(storiesSolved(p, starts(p.sliders)), () => settings(p.sliders).some((set) => storiesSolved(p, set)))

/* Hundreds of guesses in a harbour. */
export interface HarbourSetup {
  map: HarbourName
  truth: Pose
  max: number
  /**
   * n: guesses. told: believed spread of a beam, in metres. noise: the real one. beams. power: percent to which the score is softened.
   * wide: 0 anywhere, else the spread around the truth at the start, in metres. fresh: percent of random guesses in every round. auto 1: as many as the readings call for.
   * sharp: percent of guesses drawn from the reading itself, by trying places at random and keeping the best.
   */
  set: Set
  sliders?: Range[]
  seed: number
  /** Where a button carries the boat to. */
  carry?: Pose
  goal?: { text: string; /** Guesses within 3 m and 20° of the boat, in percent. */ near?: Window; rounds?: Window; carried?: boolean; heaps?: Window; set?: Record<string, Window> }
}
export interface HarbourState { pts: Pose[]; at: Pose; rounds: number; since: number; carried: boolean; slow: number; fast: number; fresh: number; rays: { a: number; z: number }[] }
export const harbourSet = (p: HarbourSetup, set: Set): Set => ({ n: 600, told: 1, noise: 0.3, beams: 12, power: 60, wide: 0, fresh: 0, auto: 0, sharp: 0, slow: 0.05, fast: 0.4, ...p.set, ...set })
export function somewhere(map: HarbourName, dice: Random): Pose { for (;;) { const [e, n] = [60 * dice() - 30, 60 * dice() - 30]; if (!ashore(map, e, n)) return [e, n, 2 * Math.PI * dice() - Math.PI] } }
export function harbourStart(p: HarbourSetup, set: Set = {}): HarbourState {
  const s = harbourSet(p, set), dice = seeded(p.seed), at = poseOf(p.truth)
  return { at, rounds: 0, since: 0, carried: false, slow: 0, fast: 0, fresh: 0, rays: [], pts: Array.from({ length: s.n }, (): Pose => (s.wide ? [at[0] + s.wide * bell(dice), at[1] + s.wide * bell(dice), at[2] + 0.1 * bell(dice)] : somewhere(p.map, dice))) }
}
/** What the boat does next: ahead if there is room, else turn right until there is. */
export function nextLeg(map: HarbourName, at: Pose): [number, number] {
  const free = (a: number) => cast(map, at[0], at[1], at[2] + a, 60)
  if (Math.min(free(0), free(0.25), free(-0.25)) > 7) return [0, 3]
  return [(free(Math.PI / 2) >= free(-Math.PI / 2) ? 40 : -40) * deg, Math.min(free(Math.PI / 4), free(-Math.PI / 4)) > 5 ? 1 : 0]
}
export function harbourRound(p: HarbourSetup, set: Set, q: HarbourState): HarbourState {
  const s = harbourSet(p, set), dice = seeded(p.seed * 131 + 17 * (q.rounds + 1)), [turn, way] = nextLeg(p.map, q.at)
  let at = hop(q.at, turn + 0.01 * bell(dice), way * (1 + 0.02 * bell(dice)), 0)
  if (ashore(p.map, at[0], at[1])) at = [q.at[0], q.at[1], at[2]]
  const rays = sweepOf(p.map, at, s.beams, p.max, s.noise, dice)
  const moved = q.pts.map((x) => hop(x, turn + (0.03 + 0.08 * Math.abs(turn)) * bell(dice), way * (1 + 0.08 * bell(dice)) + 0.1 * bell(dice), 0.03 * bell(dice)))
  // A guess on land can't be right. It gets the score of a sweep in which every beam misses, and a bit less.
  const none = (s.power / 100) * rays.length * Math.log(0.15 / p.max) - 5
  const log = moved.map((x) => (ashore(p.map, x[0], x[1]) || Math.abs(x[0]) > 30 || Math.abs(x[1]) > 30 ? none : (s.power / 100) * sweepLog(p.map, x, rays, p.max, s.told, 'field')))
  // The mean weight per beam, so that the two averages stay in a handy range.
  const top = Math.max(...log), hits = Math.max(1, rays.filter((r) => r.z < p.max).length)
  const w = log.map((v) => Math.exp(v - top)), mean = Math.exp((top + Math.log(sum(w) / w.length)) / hits)
  const slow = q.slow ? q.slow + s.slow * (mean - q.slow) : mean, fast = q.fast ? q.fast + s.fast * (mean - q.fast) : mean
  const fresh = s.auto ? Math.max(0, 1 - fast / slow) : s.fresh / 100
  const add = Math.round(fresh * s.n), sharp = Math.round((s.sharp / 100) * s.n)
  const best = Array.from({ length: sharp }, () => { let b = somewhere(p.map, dice), v = -Infinity; for (let i = 0; i < 12; i++) { const c = somewhere(p.map, dice), l = sweepLog(p.map, c, rays, p.max, 1, 'field'); if (l > v) { b = c; v = l } } return b })
  const rest = Math.max(0, s.n - add - sharp)
  const pts = [...Array.from({ length: Math.min(add, s.n) }, () => somewhere(p.map, dice)), ...best, ...(rest ? comb(w, rest, dice()).map((i) => moved[i]) : [])].slice(0, s.n)
  return { pts, at, rounds: q.rounds + 1, since: q.since + 1, carried: q.carried, slow, fast, fresh: 100 * fresh, rays }
}
export const harbourCarry = (p: HarbourSetup, q: HarbourState): HarbourState => ({ ...q, at: poseOf(p.carry!), carried: true, since: 0, rays: [] })
export const harbourNear = (q: HarbourState) => (100 * q.pts.filter((x) => Math.hypot(x[0] - q.at[0], x[1] - q.at[1]) < 3 && Math.abs(wrap(x[2] - q.at[2])) < 20 * deg).length) / q.pts.length
/** Clouds: squares of 6 m that hang together and hold at least a sixth of the guesses. */
export function clouds(pts: Pose[]) {
  const key = (e: number, n: number) => `${e},${n}`, count = new Map<string, number>()
  for (const [e, n] of pts) { const k = key(Math.floor(e / 6), Math.floor(n / 6)); count.set(k, (count.get(k) ?? 0) + 1) }
  const left = new Map([...count].filter(([, c]) => c > pts.length / 100)), out: number[] = []
  while (left.size) {
    const line = [[...left.keys()][0]]
    let t = 0
    while (line.length) { const k = line.pop()!, c = left.get(k); if (c === undefined) continue; left.delete(k); t += c; const [e, n] = k.split(',').map(Number); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) line.push(key(e + a, n + b)) }
    if (t >= pts.length / 6) out.push(t)
  }
  return out.length
}
export function harbourSolved(p: HarbourSetup, set: Set, q: HarbourState) {
  const g = p.goal
  if (!g || q.rounds === 0) return false
  return within(harbourNear(q), g.near) && within(g.carried ? q.since : q.rounds, g.rounds) && (!g.carried || (q.carried && q.since > 0)) && within(clouds(q.pts), g.heaps) && held(harbourSet(p, set), g.set)
}
export const harbourGoal = (p: HarbourSetup): Verdict => judge(harbourSolved(p, starts(p.sliders), harbourStart(p, starts(p.sliders))), () => anySetting(p.sliders, (set) => {
  let q = harbourStart(p, set)
  for (let i = 0; i < 25; i++) {
    if (i === 10 && p.goal?.carried) q = harbourCarry(p, q)
    q = harbourRound(p, set, q)
    if (harbourSolved(p, set, q)) return true
  }
  return false
}))
