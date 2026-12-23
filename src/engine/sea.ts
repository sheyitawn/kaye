/*
 * Boats at sea: the maths behind the pictures of guidance and control.
 * Maps show east to the right and north up. Headings run clockwise from north: degrees in a
 * lesson's settings, radians in here. To starboard is positive.
 */
import type { Range } from './chance'
import { anySetting, bell, judge, starts, within } from './longrun'
import type { Pt } from './plotModels'
import { seeded } from './filters'

type Set = Record<string, number>
type Window = [number, number]
export const RAD = Math.PI / 180
/** An angle in radians, folded into −π to π. */
export const ssa = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI))
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** What to reach: numbers under the picture, and settings, that must lie in a range. */
export interface Quest { text: string; out?: Record<string, Window>; set?: Record<string, Window> }
export interface Read { out: string; label: string; unit?: string; digits?: number }
export interface Pic { set?: Set; sliders?: Range[]; read?: Read[]; goal?: Quest }
export const met = (g: Quest | undefined, out: Set, set: Set) => !!g && Object.entries(g.out ?? {}).every(([k, w]) => within(out[k] ?? NaN, w)) && Object.entries(g.set ?? {}).every(([k, w]) => within(set[k] ?? NaN, w))
export const seaSolved = <P extends Pic>(p: P, run: (p: P, set: Set) => { out: Set }, vals: Set) => { const set = { ...p.set, ...vals }; return met(p.goal, run(p, set).out, set) }
const goalOf = <P extends Pic>(p: P, run: (p: P, set: Set) => { out: Set }) => judge(seaSolved(p, run, starts(p.sliders)), () => anySetting(p.sliders, (v) => seaSolved(p, run, v)))

/* ---------- A boat on a map: a guidance law, a heading loop, a current ---------- */

/** law: 0 aim at the next waypoint, 1 line of sight, 2 with an integral, 3 learning the crab angle, 4 steering the course, 5 a circle round the boat. boat: 0 heading model with K and T, 1 the Otter with speeds relative to the water. */
export interface FollowSetup extends Pic {
  /** The map shows −r to r in both directions around `at`. */
  r: number
  at?: Pt
  pts: Pt[]
  /** East, north, heading. */
  from: [number, number, number]
}
export const FOLLOW = { T: 60, U: 1.5, law: 1, delta: 8, kappa: 0.4, gamma: 0.006, R: 4, along: 0, current: 0, toward: 90, w: 1, z: 1, K: 0.2, Tn: 1, most: 100, wind: 0, off: 0, wobble: 0, boat: 0, thrust: 100, skip: 0, rmax: 0, bound: 0, seed: 1 }
export interface Moment { t: number; e: number; n: number; h: number; y: number; leg: number; wish: number; u: number }
const DT = 0.05

/** The Otter in three freedoms, own short form with the published numbers: 80 kg with load, two propellers 0.395 m from the middle. x: speeds ahead, to starboard and turn rate through the water, and the two propeller speeds. */
export const OTTER = { m11: 85.5, m22: 162.5, m66: 41.4, kpos: 0.02216 / 2, kneg: 0.01289 / 2, nmax: 103.9, nmin: -101.7, arm: 0.395, lag: 0.1, Xuu: (24.4 * 9.81) / (6 * 0.5144) ** 2, Tu: 5, Tv: 0.5, Tr: 1 }
export function otterRates([u, v, r, n1, n2]: number[], [c1, c2]: Window, side = 0, turn = 0): number[] {
  const o = OTTER, push = (n: number) => (n > 0 ? o.kpos : o.kneg) * n * Math.abs(n), [a, b] = [push(n1), push(n2)]
  const X = a + b + o.m22 * v * r - (o.m11 / o.Tu) * Math.exp(-3 * Math.abs(u)) * u - o.Xuu * u * Math.abs(u)
  const Y = side - o.m11 * u * r - (o.m22 / o.Tv) * v
  const N = turn + o.arm * (a - b) - (o.m22 - o.m11) * u * v - (o.m66 / o.Tr) * (1 + 10 * Math.abs(r)) * r
  return [X / o.m11, Y / o.m22, N / o.m66, (c1 - n1) / o.lag, (c2 - n2) / o.lag]
}
/** A wished force ahead and turning moment, shared between two propellers and turned into their speeds. */
export function otterShare(X: number, N: number): Window {
  const o = OTTER, speed = (f: number) => clamp(f >= 0 ? Math.sqrt(f / o.kpos) : -Math.sqrt(-f / o.kneg), o.nmin, o.nmax)
  return [speed(X / 2 + N / (2 * o.arm)), speed(X / 2 - N / (2 * o.arm))]
}
const nearest = (pts: Pt[], e: number, n: number) => {
  let best = Infinity
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]], [dx, dy] = [b[0] - a[0], b[1] - a[1]], s = clamp(((e - a[0]) * dx + (n - a[1]) * dy) / (dx * dx + dy * dy), 0, 1)
    best = Math.min(best, Math.hypot(e - a[0] - s * dx, n - a[1] - s * dy))
  }
  return best
}
/** Along-track and cross-track place of (e, n) for a leg from a to b; its direction. */
export function legOf(a: Pt, b: Pt, e: number, n: number) {
  const pi = Math.atan2(b[0] - a[0], b[1] - a[1]), [de, dn] = [e - a[0], n - a[1]]
  return { pi, long: Math.hypot(b[0] - a[0], b[1] - a[1]), s: dn * Math.cos(pi) + de * Math.sin(pi), y: -dn * Math.sin(pi) + de * Math.cos(pi) }
}
export function followAt(p: Pick<FollowSetup, 'pts' | 'from'>, vals: Set) {
  const s = { ...FOLLOW, ...vals }, dice = seeded(s.seed), [cx, cy] = [s.current * Math.sin(s.toward * RAD), s.current * Math.cos(s.toward * RAD)]
  let [e, n, h] = [p.from[0], p.from[1], p.from[2] * RAD], r = 0, yint = 0, beta = 0, leg = 0, seen = 0, wish = h, rate = 0, done = Infinity, way = 0, eint = 0
  let x = [s.boat ? 1 : s.U, 0, 0, 0, 0]
  const film: Moment[] = [], steps = Math.round(s.T / DT), last = p.pts.length - 2
  for (let i = 0; i <= steps; i++) {
    const t = i * DT
    let g = legOf(p.pts[leg], p.pts[leg + 1], e, n)
    const range = () => Math.hypot(p.pts[leg + 1][0] - e, p.pts[leg + 1][1] - n)
    if (leg < last && (s.along ? g.long - g.s <= s.R : range() <= s.R)) { leg++; g = legOf(p.pts[leg], p.pts[leg + 1], e, n); yint = 0 }
    if (leg === last && (g.s >= g.long - 0.5 || range() <= 1)) done = t
    // Guidance: from the place to a wished heading.
    const root = Math.hypot(s.delta, g.y)
    let aim = g.pi
    if (s.law === 0) aim = Math.atan2(p.pts[leg + 1][0] - e, p.pts[leg + 1][1] - n)
    else if (s.law === 2) { const q = g.y + s.kappa * yint; aim -= Math.atan(q / s.delta); yint += (DT * s.delta * g.y) / (s.delta ** 2 + q * q) }
    else if (s.law === 3) { aim -= beta + Math.atan(g.y / s.delta); beta += (DT * s.gamma * s.delta * g.y) / root; if (s.bound) beta = clamp(beta, -s.bound * RAD, s.bound * RAD) }
    else if (s.law === 5) aim -= Math.abs(g.y) >= s.delta ? (Math.PI / 2) * Math.sign(g.y) : Math.asin(g.y / s.delta)
    else aim -= Math.atan(g.y / s.delta)
    if (s.law === 4) {
      // The receiver measures the speed over the ground with noise; the crab angle is course minus heading, smoothed.
      const [ve, vn] = [s.U * Math.sin(h) + cx + s.wobble * bell(dice), s.U * Math.cos(h) + cy + s.wobble * bell(dice)]
      seen += (DT / 1) * ssa(Math.atan2(ve, vn) - h - seen); aim -= seen
    }
    // A wish that turns no faster than rmax, if there is one.
    const before = wish
    wish = s.rmax ? wish + clamp(ssa(aim - wish), -s.rmax * RAD * DT, s.rmax * RAD * DT) : aim
    rate = s.rmax ? ssa(wish - before) / DT : 0
    const err = ssa(wish - h - s.off * RAD)
    if (i % 5 === 0) film.push({ t, e, n, h, y: g.y, leg, wish, u: 0 })
    if (done < Infinity) break
    const [oe, on] = [e, n]
    if (s.boat) {
      eint = clamp(eint + err * DT, -2, 2)
      const o = OTTER, N = o.m66 * (s.w ** 2 * err + (2 * s.z * s.w - 1 / o.Tr) * (rate - x[2]) + (s.w ** 3 / 10) * eint) + (o.m66 / o.Tr) * rate
      const c = otterShare(s.thrust, N), k1 = otterRates(x, c, 0, s.wind), k2 = otterRates(x.map((v, j) => v + (DT / 2) * k1[j]), c, 0, s.wind)
      x = x.map((v, j) => v + DT * k2[j]); r = x[2]
      e += DT * (x[0] * Math.sin(h) + x[1] * Math.cos(h) + cx); n += DT * (x[0] * Math.cos(h) - x[1] * Math.sin(h) + cy)
      film.at(-1)!.u = N
    } else {
      const u = clamp((s.Tn * (s.w ** 2 * err + (2 * s.z * s.w - 1 / s.Tn) * (rate - r)) + rate) / (s.K * RAD), -s.most, s.most)
      r += (DT * (s.K * RAD * (u + s.wind) - r)) / s.Tn
      e += DT * (s.U * Math.sin(h) + cx); n += DT * (s.U * Math.cos(h) + cy)
      film.at(-1)!.u = u
    }
    h += DT * r; way += Math.hypot(e - oe, n - on)
  }
  const end = film.slice(Math.floor(film.length * 0.8)), mean = (f: (m: Moment) => number) => end.reduce((a, m) => a + f(m), 0) / end.length
  const y0 = film[0].y, first = film.filter((m) => m.leg === 0), late = [...first].reverse().find((m) => Math.abs(m.y) > 1), tail = film.at(-1)!, back = film[Math.max(0, film.length - 9)]
  const course = Math.atan2(tail.e - back.e, tail.n - back.n)
  return {
    s, film, beta, out: {
      end: mean((m) => m.y), gap: Math.abs(mean((m) => m.y)), worst: Math.max(...film.filter((m) => m.t >= s.skip).map((m) => nearest(p.pts, m.e, m.n))),
      over: Math.max(0, ...first.map((m) => -Math.sign(y0 || 1) * m.y)), settle: late ? (late === first.at(-1) ? Infinity : late.t) : 0, time: done, done: done < Infinity ? 1 : 0, legs: film.at(-1)!.leg + 1,
      crab: ssa(course - tail.h) / RAD, heading: ((tail.h / RAD) % 360 + 360) % 360, way, beta: beta / RAD, speed: Math.hypot(tail.e - back.e, tail.n - back.n) / (tail.t - back.t || 1),
    },
  }
}
export const followGoal = (p: FollowSetup) => goalOf(p, followAt)

/** The same trip many times, each with its own current, start and compass error. `tough` scales the surprises. */
export interface FleetTrip { film: Moment[]; ok: boolean; worst: number }
export function manyTrips(p: FollowSetup, set: Set): { trips: FleetTrip[]; out: Set } {
  const s = { n: 40, tough: 1, wide: 3, dice: 5, ...p.set, ...set }, dice = seeded(s.dice), trips: FleetTrip[] = []
  for (let i = 0; i < s.n; i++) {
    const v = { ...FOLLOW, ...p.set, ...set }, side = v.current * (1 + 0.35 * s.tough * bell(dice)), toward = v.toward + 25 * s.tough * bell(dice), off = 2 * s.tough * bell(dice)
    const from: [number, number, number] = [p.from[0] + s.tough * bell(dice), p.from[1] + s.tough * bell(dice), p.from[2] + 10 * s.tough * bell(dice)]
    const q = followAt({ pts: p.pts, from }, { ...v, current: Math.max(0, side), toward, off })
    trips.push({ film: q.film, ok: q.out.done === 1 && q.out.worst <= s.wide, worst: q.out.worst })
  }
  const list = trips.map((t) => t.worst).sort((a, b) => a - b)
  return { trips, out: { ok: (100 * trips.filter((t) => t.ok).length) / s.n, mid: list[Math.floor(s.n / 2)], bad: list[Math.floor(s.n * 0.95)], worst: list.at(-1)! } }
}
export const tripsGoal = (p: FollowSetup) => goalOf(p, manyTrips)

/* ---------- Where am I beside the line? ---------- */
export interface AimSetup extends Pic { r: number; from: Pt; to: Pt; /** Where the boat starts; drag it. */ boat: Pt; snap?: number; show: 'errors' | 'aim' | 'circle'; /** Little arrows all over the map: where the law would send her. */ field?: boolean }
export function aimAt(p: AimSetup, boat: Pt, vals: Set) {
  const s = { delta: 8, turn: 0, ...p.set, ...vals }, mid: Pt = [(p.from[0] + p.to[0]) / 2, (p.from[1] + p.to[1]) / 2], c = Math.cos(s.turn * RAD), q = Math.sin(s.turn * RAD)
  const turn = ([x, y]: Pt): Pt => [mid[0] + (x - mid[0]) * c + (y - mid[1]) * q, mid[1] - (x - mid[0]) * q + (y - mid[1]) * c], [a, b] = [turn(p.from), turn(p.to)]
  const law = (at: Pt) => { const g = legOf(a, b, at[0], at[1]), ahead = p.show === 'circle' ? Math.sqrt(Math.max(0, s.delta ** 2 - g.y ** 2)) : s.delta; return { ...g, ahead, chi: g.pi - (ahead > 0 ? Math.atan(g.y / ahead) : (Math.PI / 2) * Math.sign(g.y)) } }
  const g = law(boat), on = (d: number): Pt => [a[0] + d * Math.sin(g.pi), a[1] + d * Math.cos(g.pi)], rose = (v: number) => ((v / RAD) % 360 + 360) % 360
  return { a, b, law, foot: on(g.s), point: on(g.s + g.ahead), reach: Math.abs(g.y) <= s.delta, out: { s: g.s, y: g.y, far: Math.abs(g.y), pi: rose(g.pi), chi: rose(g.chi), bend: ssa(g.chi - g.pi) / RAD, e: boat[0], n: boat[1], delta: s.delta, ahead: g.ahead } }
}
const seats = (r: number, snap: number) => { const k = Math.floor(r / snap), l = Array.from({ length: 2 * k + 1 }, (_, i) => (i - k) * snap); return l.flatMap((x) => l.map((y): Pt => [x, y])) }
export const aimSolved = (p: AimSetup, boat: Pt, vals: Set) => met(p.goal, aimAt(p, boat, vals).out, { ...p.set, ...vals })
export const aimGoal = (p: AimSetup) => judge(aimSolved(p, p.boat, starts(p.sliders)), () => seats(p.r, p.snap ?? 1).some((b) => (p.sliders?.length ? anySetting(p.sliders, (v) => aimSolved(p, b, v)) : aimSolved(p, b, {}))))

/* ---------- Heading, current, course ---------- */
export interface DriftSetup extends Pic { /** The way she should go, in degrees. */ path?: number; /** Shades every course she can reach. */ reach?: boolean }
export function driftAt(p: DriftSetup, vals: Set) {
  const s = { head: 0, U: 1.5, current: 0.5, toward: 90, ...p.set, ...vals }, own: Pt = [s.U * Math.sin(s.head * RAD), s.U * Math.cos(s.head * RAD)], flow: Pt = [s.current * Math.sin(s.toward * RAD), s.current * Math.cos(s.toward * RAD)], sum: Pt = [own[0] + flow[0], own[1] + flow[1]]
  const course = Math.atan2(sum[0], sum[1]), miss = ssa(course - (p.path ?? 0) * RAD) / RAD
  return { own, flow, sum, out: { course: ((course / RAD) % 360 + 360) % 360, crab: ssa(course - s.head * RAD) / RAD, ground: Math.hypot(...sum), miss, off: Math.abs(miss), along: Math.hypot(...sum) * Math.cos(miss * RAD) } }
}
export const driftGoal = (p: DriftSetup) => goalOf(p, driftAt)

/* ---------- The shortest curve between two poses ---------- */
export const TYPES = ['LSL', 'RSR', 'LSR', 'RSL', 'RLR', 'LRL'] as const
export interface CurvesSetup extends Pic { r: number; from: [number, number, number]; to: [number, number, number]; /** What can be moved. */ snap?: number }
/** All six Dubins paths, with lengths. Angles: compass radians. */
export function dubins([x0, y0, h0]: number[], [x1, y1, h1]: number[], R: number) {
  // In units of R, start at the origin facing along x; mathematical angles.
  const [a0, a1] = [Math.PI / 2 - h0, Math.PI / 2 - h1], [dx, dy] = [(x1 - x0) / R, (y1 - y0) / R], D = Math.hypot(dx, dy), th = Math.atan2(dy, dx), mod = (v: number) => { const w = ((v % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); return w > 2 * Math.PI - 1e-9 ? 0 : w }
  const [a, b] = [mod(a0 - th), mod(a1 - th)], [sa, sb, ca, cb, cab] = [Math.sin(a), Math.sin(b), Math.cos(a), Math.cos(b), Math.cos(a - b)]
  const find: Record<(typeof TYPES)[number], () => number[] | null> = {
    LSL: () => { const q = 2 + D * D - 2 * cab + 2 * D * (sa - sb); if (q < 0) return null; const t = Math.atan2(cb - ca, D + sa - sb); return [mod(t - a), Math.sqrt(q), mod(b - t)] },
    RSR: () => { const q = 2 + D * D - 2 * cab + 2 * D * (sb - sa); if (q < 0) return null; const t = Math.atan2(ca - cb, D - sa + sb); return [mod(a - t), Math.sqrt(q), mod(t - b)] },
    LSR: () => { const q = -2 + D * D + 2 * cab + 2 * D * (sa + sb); if (q < 0) return null; const l = Math.sqrt(q), t = Math.atan2(-ca - cb, D + sa + sb) - Math.atan2(-2, l); return [mod(t - a), l, mod(t - b)] },
    RSL: () => { const q = -2 + D * D + 2 * cab - 2 * D * (sa + sb); if (q < 0) return null; const l = Math.sqrt(q), t = Math.atan2(ca + cb, D - sa - sb) - Math.atan2(2, l); return [mod(a - t), l, mod(b - t)] },
    RLR: () => { const q = (6 - D * D + 2 * cab + 2 * D * (sa - sb)) / 8; if (Math.abs(q) > 1) return null; const l = mod(2 * Math.PI - Math.acos(q)), t = mod(a - Math.atan2(ca - cb, D - sa + sb) + l / 2); return [t, l, mod(a - b - t + l)] },
    LRL: () => { const q = (6 - D * D + 2 * cab + 2 * D * (sb - sa)) / 8; if (Math.abs(q) > 1) return null; const l = mod(2 * Math.PI - Math.acos(q)), t = mod(-a + Math.atan2(cb - ca, D + sa - sb) + l / 2); return [t, l, mod(mod(b) - a - t + l)] },
  }
  return TYPES.map((type) => {
    const parts = find[type]()
    if (!parts) return { type, long: Infinity, parts: [0, 0, 0], pts: [] as Pt[] }
    const pts: Pt[] = [[x0, y0]]
    let [x, y, q] = [x0, y0, a0]
    ;[...type].forEach((c, i) => {
      const n = Math.max(1, Math.ceil(parts[i] / 0.1)), d = parts[i] / n
      for (let k = 0; k < n; k++) {
        const turn = c === 'L' ? d : c === 'R' ? -d : 0
        if (turn) { const mid = q + turn / 2, chord = 2 * R * Math.sin(Math.abs(turn) / 2); x += chord * Math.cos(mid); y += chord * Math.sin(mid) } else { x += d * R * Math.cos(q); y += d * R * Math.sin(q) }
        q += turn; pts.push([x, y])
      }
    })
    return { type, long: R * (parts[0] + parts[1] + parts[2]), parts, pts }
  })
}
export function curvesAt(p: CurvesSetup, vals: Set) {
  const s = { R: 5, pick: -1, h1: p.to[2], ...p.set, ...vals } as Set, all = dubins([p.from[0], p.from[1], p.from[2] * RAD], [p.to[0], p.to[1], s.h1 * RAD], s.R)
  const best = all.reduce((m, c) => (c.long < m.long - 1e-9 ? c : m)), shown = s.pick >= 0 ? all[s.pick] : best
  return { all, best, shown, out: { long: shown.long, best: best.long, more: shown.long - best.long, type: TYPES.indexOf(best.type), straight: Math.hypot(p.to[0] - p.from[0], p.to[1] - p.from[1]) } }
}
export const curvesGoal = (p: CurvesSetup) => goalOf(p, curvesAt)

/* ---------- Meeting something that drifts ---------- */
export interface ChaseSetup extends Pic { r: number; boat: Pt; target: Pt }
export function chaseAt(p: ChaseSetup, vals: Set) {
  // The target drifts with the current and is blown on by the wind on top. law: 0 aim at it, 1 keep its bearing constant.
  const s = { T: 60, U: 1.5, law: 0, wind: 0.8, blow: 90, current: 0, toward: 0, near: 0.6, ...p.set, ...vals }, flow = [s.current * Math.sin(s.toward * RAD), s.current * Math.cos(s.toward * RAD)], own = [s.wind * Math.sin(s.blow * RAD), s.wind * Math.cos(s.blow * RAD)]
  let [e, n, x, y] = [...p.boat, ...p.target], way = 0, h = 0
  const film: { t: number; boat: Pt; target: Pt; h: number }[] = []
  let time = Infinity
  for (let i = 0; i <= s.T / DT; i++) {
    const [dx, dy] = [x - e, y - n], d = Math.hypot(dx, dy), los = Math.atan2(dx, dy)
    // Across the line of sight she has to go as fast as the target does.
    const across = own[0] * Math.cos(los) - own[1] * Math.sin(los), lead = s.law ? Math.asin(clamp(across / s.U, -1, 1)) : 0
    h = los + lead
    if (i % 5 === 0) film.push({ t: i * DT, boat: [e, n], target: [x, y], h })
    if (d <= s.near) { time = i * DT; film.push({ t: time, boat: [e, n], target: [x, y], h }); break }
    e += DT * (s.U * Math.sin(h) + flow[0]); n += DT * (s.U * Math.cos(h) + flow[1]); way += DT * s.U
    x += DT * (own[0] + flow[0]); y += DT * (own[1] + flow[1])
  }
  const bend = film.length > 2 ? Math.abs(ssa(film.at(-2)!.h - film[0].h)) / RAD : 0
  return { film, out: { time, way, bend, left: Math.hypot(x - e, y - n), caught: time < Infinity ? 1 : 0 } }
}
export const chaseGoal = (p: ChaseSetup) => goalOf(p, chaseAt)

/* ---------- Waves from above ---------- */
export interface CrestsSetup extends Pic { r: number }
export const G = 9.81
export function crestsAt(p: CrestsSetup, vals: Set) {
  // Period and direction (toward) of the waves; speed and heading of the boat. Deep water.
  const s = { period: 4, dir: 180, U: 1.5, head: 0, ...p.set, ...vals }, w = (2 * Math.PI) / s.period, k = (w * w) / G, beta = (s.head - s.dir) * RAD, we = w - k * s.U * Math.cos(beta)
  const angle = Math.abs(ssa(beta)) / RAD
  return { s, w, k, we, out: { long: (2 * Math.PI) / k, phase: w / k, meet: Math.abs(we) > 1e-6 ? (2 * Math.PI) / Math.abs(we) : Infinity, we: Math.abs(we), w, angle, passes: we < 0 ? 1 : 0 } }
}
export const crestsGoal = (p: CrestsSetup) => goalOf(p, crestsAt)
