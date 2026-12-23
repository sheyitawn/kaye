/* Directions, compasses and the boat's own filter: the maths behind the pictures of robotics unit 9, second part. */
import { fold, RAD } from './bends'
import type { Range } from './chance'
import { seeded } from './filters'
import { predict, update, type Gauss } from './kalman'
import { anySetting, bell, judge, starts, within } from './longrun'
import type { Matrix } from './matrix'
import type { Verdict } from './nearest'
import type { Pt } from './plotModels'

type Set = Record<string, number>
type Window = [number, number]
const rms = (l: number[]) => Math.sqrt(l.reduce((a, v) => a + v * v, 0) / Math.max(1, l.length))
/** Degrees: folded to −180..180, or to 0..360 as a compass writes it. */
export const short = (a: number) => fold(a * RAD) / RAD
export const rose = (a: number) => ((a % 360) + 360) % 360

/* Several readings of one direction. */
export interface DialSetup {
  /** Directions in degrees, clockwise from north. */
  start: number[]
  snap: number
  /** Weights, one for each. A slider called w0, w1, ... replaces one. */
  weights?: number[]
  sliders?: Range[]
  goal?: { text: string; mean?: Window; plain?: Window; length?: Window; apart?: Window }
}
export function dialAt(p: DialSetup, at: number[], set: Set = {}) {
  const w = at.map((_, i) => set[`w${i}`] ?? p.weights?.[i] ?? 1), sum = w.reduce((a, b) => a + b, 0)
  const n = at.reduce((a, d, i) => a + (w[i] * Math.cos(d * RAD)) / sum, 0), e = at.reduce((a, d, i) => a + (w[i] * Math.sin(d * RAD)) / sum, 0)
  const length = Math.hypot(n, e), mean = length < 1e-9 ? NaN : rose(Math.atan2(e, n) / RAD), plain = at.reduce((a, d, i) => a + (w[i] * rose(d)) / sum, 0)
  return { n, e, length, mean, plain, apart: Number.isNaN(mean) ? 0 : Math.abs(short(plain - mean)), w }
}
/** An angle in a window that may run across north, such as 355 to 365. */
const around = (a: number, w?: Window) => !w || (!Number.isNaN(a) && [a, a + 360, a - 360].some((v) => within(v, w)))
export function dialSolved(p: DialSetup, at: number[], set: Set = {}) {
  const g = p.goal
  if (!g) return false
  const d = dialAt(p, at, set)
  return around(d.mean, g.mean) && within(d.plain, g.plain) && within(d.length, g.length) && within(d.apart, g.apart)
}
export const dialGoal = (p: DialSetup): Verdict => judge(dialSolved(p, p.start, starts(p.sliders)), () => {
  if (p.sliders?.length && anySetting(p.sliders, (set) => dialSolved(p, p.start, set))) return true
  // Move one or two of them anywhere.
  const spots = Array.from({ length: Math.round(360 / Math.max(p.snap, 5)) }, (_, i) => i * Math.max(p.snap, 5)), s = starts(p.sliders)
  return p.start.some((_, i) => p.start.some((__, j) => spots.some((a) => spots.some((b) => dialSolved(p, p.start.map((v, k) => (k === i ? a : k === j ? b : v)), s)))))
})

/* A compass on a full turn. The iron on board adds a fixed pull (hard) and stretches the field (soft). */
export interface SwingSetup {
  /** The pull of the iron ahead (x) and to starboard (y), in percent of the Earth's pull; k: how many percent the ship's long side draws the field in; noise in percent. */
  set: Set
  /** Sliders fx, fy, fk: what you take off again. */
  sliders?: Range[]
  seed: number
  goal?: { text: string; worst?: Window; set?: Record<string, Window> }
}
export function swingAt(p: SwingSetup, set: Set = {}) {
  const s: Set = { x: 0, y: 0, k: 0, noise: 0, fx: 0, fy: 0, fk: 0, ...p.set, ...set }, dice = seeded(p.seed)
  const dots = Array.from({ length: 48 }, (_, i) => {
    const h = i * 7.5
    // The Earth pulls north. Seen from the boat: ahead if she points north, to port if she points east.
    const raw: Pt = [(1 + s.k / 100) * 100 * Math.cos(h * RAD) + s.x + s.noise * bell(dice), -100 * Math.sin(h * RAD) + s.y + s.noise * bell(dice)]
    const fixed: Pt = [(raw[0] - s.fx) / (1 + s.fk / 100), raw[1] - s.fy]
    return { h, raw, fixed, off: short(Math.atan2(-fixed[1], fixed[0]) / RAD - h), was: short(Math.atan2(-raw[1], raw[0]) / RAD - h) }
  })
  const far = dots.map((d) => Math.hypot(...d.fixed))
  return { dots, worst: Math.max(...dots.map((d) => Math.abs(d.off))), lean: dots.reduce((a, d) => a + d.off, 0) / dots.length, near: Math.min(...far), far: Math.max(...far) }
}
export function swingSolved(p: SwingSetup, set: Set) {
  const all: Set = { ...p.set, ...set }
  return !!p.goal && within(swingAt(p, set).worst, p.goal.worst) && Object.entries(p.goal.set ?? {}).every(([k, w]) => within(all[k], w))
}
export const swingGoal = (p: SwingSetup): Verdict => judge(swingSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => swingSolved(p, set)))

/* A heading from a gyro that drifts, a compass that shakes, and perhaps two antennas. All in degrees and seconds. */
export interface HelmSetup {
  /** The course: steady, circle (rate), zigzag (rate, every `leg` seconds the other way), weave (size, period). */
  course: 'steady' | 'circle' | 'zigzag' | 'weave'
  /**
   * The truth: start, rate, leg, size, period, bias (of the gyro), creep (how much the bias walks in a minute), shake (of the gyro). The compass: noise, pull (an error between `from` and `to`), cevery (0: no compass).
   * Two antennas: anoise, aevery (0: none), out and back (no satellites between these seconds).
   * The filter: order (1: heading only, 2: bias as well), qg (doubt of the gyro's rate), qb (how much it lets the bias walk in a minute), r (the compass), ra (the antennas), b0 (doubt of the bias at the start), h0 (first guess is off by), wrap (1: takes the short way round), gate (0: none).
   */
  set: Set
  n: number
  dt: number
  seed: number
  sliders?: Range[]
  /** Errors count from this second on. */
  since?: number
  goal?: { text: string; error?: Window; worst?: Window; bias?: Window; sure?: Window; set?: Record<string, Window> }
}
export function helm(p: HelmSetup, set: Set = {}, seed = p.seed) {
  const s: Set = { start: 0, rate: 0, leg: 10, size: 20, period: 20, bias: 0, creep: 0, shake: 0.2, noise: 3, pull: 0, from: 0, to: 0, cevery: 1, anoise: 0.5, aevery: 0, out: 1e9, back: 1e9, order: 2, qg: 0.2, qb: 0.05, r: 3, ra: 0.5, b0: 1, h0: 0, wrap: 1, gate: 0, ...p.set, ...set }
  const dice = seeded(seed), { dt } = p
  const course = (t: number) => p.course === 'steady' ? s.start : p.course === 'circle' ? s.start + s.rate * t : p.course === 'weave' ? s.start + s.size * Math.sin((2 * Math.PI * t) / s.period) : s.start + s.rate * (t % (2 * s.leg) < s.leg ? t % (2 * s.leg) : 2 * s.leg - (t % (2 * s.leg)))
  const F: Matrix = [[1, -dt], [0, 1]], two = s.order >= 2
  let g: Gauss = { x: [[rose(s.start + s.h0)], [0]], P: [[Math.max(s.r, Math.abs(s.h0)) ** 2, 0], [0, two ? s.b0 ** 2 : 0]] }
  let bias = s.bias
  const t: number[] = [], truth: number[] = [], est: number[] = [], off: number[] = [], sd: number[] = [], b: number[] = [], sb: number[] = [], real: number[] = [], compass: (number | null)[] = [], twin: (number | null)[] = [], bare: number[] = [], out: boolean[] = []
  let alone = s.start + s.h0
  for (let k = 1; k <= p.n; k++) {
    const now = k * dt, was = course(now - dt), h = course(now)
    bias += s.creep * Math.sqrt(dt / 60) * bell(dice)
    const rate = (h - was) / dt + bias + s.shake * bell(dice)
    alone += rate * dt
    g = predict(g, F, [[(s.qg * dt) ** 2, 0], [0, two ? (s.qb * s.qb * dt) / 60 : 0]], [[rate * dt], [0]])
    g.x[0][0] = rose(g.x[0][0])
    const take = (z: number, r: number) => {
      const y = s.wrap ? short(z - g.x[0][0]) : z - g.x[0][0]
      if (s.gate && y * y > s.gate ** 2 * (g.P[0][0] + r * r)) return true
      g = update(g, [[1, 0]], [[r * r]], [[g.x[0][0] + y]])
      g.x[0][0] = rose(g.x[0][0])
      return false
    }
    // Draw both, used or not: another setting must not change the noise.
    const [c, a] = [bell(dice), bell(dice)]
    const cz = s.cevery && k % s.cevery === 0 ? rose(h + s.noise * c + (now > s.from && now <= s.to ? s.pull : 0)) : null
    const az = s.aevery && k % s.aevery === 0 && !(now > s.out && now <= s.back) ? rose(h + s.anoise * a) : null
    out.push(cz !== null && take(cz, s.r))
    if (az !== null) take(az, s.ra)
    t.push(now); truth.push(h); est.push(g.x[0][0]); off.push(short(g.x[0][0] - h)); sd.push(Math.sqrt(g.P[0][0])); b.push(g.x[1][0]); sb.push(Math.sqrt(Math.max(0, g.P[1][1]))); real.push(bias); compass.push(cz); twin.push(az); bare.push(short(alone - h))
  }
  const late = off.filter((_, i) => t[i] > (p.since ?? 0))
  return { t, truth, est, off, sd, b, sb, real, compass, twin, bare, out, error: rms(late), worst: Math.max(...late.map(Math.abs)), biasoff: Math.abs(b.at(-1)! - real.at(-1)!), inside: (100 * late.filter((v, i) => Math.abs(v) <= 2 * sd[i + off.length - late.length]).length) / late.length, thrown: out.filter(Boolean).length }
}
export function helmSolved(p: HelmSetup, set: Set, seed = p.seed) {
  const g = p.goal
  if (!g) return false
  const h = helm(p, set, seed), all: Set = { ...p.set, ...set }
  return within(h.error, g.error) && within(h.worst, g.worst) && within(h.biasoff, g.bias) && within(h.inside, g.sure) && Object.entries(g.set ?? {}).every(([k, w]) => within(all[k], w))
}
export const helmGoal = (p: HelmSetup): Verdict => judge(helmSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => helmSolved(p, set)))

/* The whole boat: satellites, compass and gyro in one filter. State: north, east, heading (radians), speed, gyro bias (radians per second). */
export interface VoyageSetup {
  /** Legs: [seconds, degrees per second]. The boat starts at (0, 0) and heads for `start` degrees. */
  legs: [number, number][]
  /**
   * The truth: start, speed, gnss (noise in m), compass (noise in degrees), cbias (error of the compass), gyro (noise in °/s), bias (of the gyro, °/s), arm (how far ahead of the boat's middle the antenna sits), late (seconds a fix is old when it comes), push (random changes of speed).
   * The filter: rg, rc, qg, qb, qv, armtold, latetold, order (1: no bias), wrap, usec (compass on or off), useg (gyro on or off: off means it guesses a straight course).
   */
  set: Set
  /** Seconds without satellites, from and to. */
  gap?: Window
  seed: number
  sliders?: Range[]
  since?: number
  goal?: { text: string; error?: Window; head?: Window; gap?: Window; worst?: Window; set?: Record<string, Window> }
}
export const VOYAGE = { start: 0, speed: 2, gnss: 1.5, compass: 3, cbias: 0, gyro: 0.3, bias: 0.5, arm: 0, late: 0, push: 0.03, rg: 1.5, rc: 3, qg: 0.3, qb: 0.05, qv: 0.05, armtold: 0, latetold: 0, order: 2, wrap: 1, usec: 1, useg: 1 }
export function voyage(p: VoyageSetup, set: Set = {}, seed = p.seed) {
  const s: Set = { ...VOYAGE, ...p.set, ...set }, dice = seeded(seed), dt = 0.5
  const rate = (t: number) => { let u = 0; for (const [d, w] of p.legs) { u += d; if (t < u) return w * RAD } return 0 }
  const long = p.legs.reduce((a, [d]) => a + d, 0), n = Math.round(long / dt)
  let [N, E, h, v] = [0, 0, s.start * RAD, s.speed]
  const past: [number, number, number][] = [[N, E, h]]
  let g: Gauss = { x: [[0], [0], [s.start * RAD], [s.speed], [0]], P: [[s.rg ** 2, 0, 0, 0, 0], [0, s.rg ** 2, 0, 0, 0], [0, 0, (3 * RAD) ** 2, 0, 0], [0, 0, 0, 0.25, 0], [0, 0, 0, 0, s.order >= 2 ? (1 * RAD) ** 2 : 0]] }
  const truth: Pt[] = [], est: Pt[] = [], fixes: Pt[] = [], off: number[] = [], head: number[] = [], t: number[] = [], sd: number[] = [], b: number[] = [], heads: number[] = [], inside: number[] = []
  const inGap = (now: number) => !!p.gap && now > p.gap[0] && now <= p.gap[1]
  for (let k = 1; k <= n; k++) {
    const now = k * dt, w = rate(now - dt)
    v += s.push * Math.sqrt(dt) * bell(dice)
    N += v * dt * Math.cos(h + (w * dt) / 2); E += v * dt * Math.sin(h + (w * dt) / 2); h += w * dt
    past.push([N, E, h])
    const read = s.useg ? w + s.bias * RAD + s.gyro * RAD * bell(dice) : (bell(dice), 0)
    // Predict: half of the turn already counts on the way.
    const [, , [H0], [V0], [B0]] = g.x, turn = (read - B0) * dt, m = H0 + turn / 2, c = Math.cos(m), q = Math.sin(m)
    const F: Matrix = [[1, 0, -V0 * dt * q, dt * c, (V0 * dt * dt * q) / 2], [0, 1, V0 * dt * c, dt * q, (-V0 * dt * dt * c) / 2], [0, 0, 1, 0, -dt], [0, 0, 0, 1, 0], [0, 0, 0, 0, 1]]
    const next = predict(g, F, [[1e-4, 0, 0, 0, 0], [0, 1e-4, 0, 0, 0], [0, 0, ((s.useg ? s.qg : 6) * RAD * dt) ** 2, 0, 0], [0, 0, 0, s.qv ** 2 * dt, 0], [0, 0, 0, 0, s.order >= 2 ? ((s.qb * RAD) ** 2 * dt) / 60 : 0]])
    g = { x: [[g.x[0][0] + V0 * dt * c], [g.x[1][0] + V0 * dt * q], [H0 + turn], [V0], [B0]], P: next.P }
    const [zc, zn, ze] = [bell(dice), bell(dice), bell(dice)]
    if (s.usec) { const z = (rose((h / RAD + s.compass * zc + s.cbias)) * RAD), mine = rose(g.x[2][0] / RAD) * RAD, y = s.wrap ? fold(z - mine) : z - mine; g = update(g, [[0, 0, 1, 0, 0]], [[(s.rc * RAD) ** 2]], [[g.x[2][0] + y]]) }
    if (k % 2 === 0 && !inGap(now)) {
      const [pn, pe, ph] = past[Math.max(0, k - Math.round(s.late / dt))]
      const zN = pn + s.arm * Math.cos(ph) + s.gnss * zn, zE = pe + s.arm * Math.sin(ph) + s.gnss * ze
      fixes.push([zE, zN])
      const [[a], [e], [H1], [V1]] = g.x, C = Math.cos(H1), Q = Math.sin(H1), l = s.armtold - V1 * s.latetold
      const want = [a + l * C, e + l * Q], M: Matrix = [[1, 0, -l * Q, -s.latetold * C, 0], [0, 1, l * C, -s.latetold * Q, 0]]
      const pre = M.map((row) => row.reduce((x, y, i) => x + y * g.x[i][0], 0))
      g = update(g, M, [[s.rg ** 2, 0], [0, s.rg ** 2]], [[pre[0] + zN - want[0]], [pre[1] + zE - want[1]]])
    }
    t.push(now); truth.push([E, N]); est.push([g.x[1][0], g.x[0][0]]); off.push(Math.hypot(g.x[0][0] - N, g.x[1][0] - E)); head.push(short((g.x[2][0] - h) / RAD)); heads.push(h / RAD); b.push(g.x[4][0] / RAD)
    const both = Math.sqrt(g.P[0][0] + g.P[1][1]); sd.push(both); inside.push(off.at(-1)! <= 2 * both ? 1 : 0)
  }
  const late = <T,>(l: T[]) => l.filter((_, i) => t[i] > (p.since ?? 0))
  const gap = p.gap ? off.filter((_, i) => inGap(t[i])) : []
  return { t, truth, est, fixes, off, head, heads, sd, b, error: rms(late(off)), headerr: rms(late(head)), worst: Math.max(...late(off)), gap: gap.length ? Math.max(...gap) : 0, bias: b.at(-1)! }
}
export function voyageSolved(p: VoyageSetup, set: Set, seed = p.seed) {
  const g = p.goal
  if (!g) return false
  const v = voyage(p, set, seed), all: Set = { ...VOYAGE, ...p.set, ...set }
  return within(v.error, g.error) && within(v.headerr, g.head) && within(v.gap, g.gap) && within(v.worst, g.worst) && Object.entries(g.set ?? {}).every(([k, w]) => within(all[k], w))
}
export const voyageGoal = (p: VoyageSetup): Verdict => judge(voyageSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => voyageSolved(p, set)))
