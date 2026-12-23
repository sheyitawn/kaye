/*
 * Loops, seen through frequency: transfer functions built from parts, Bode and Nyquist curves, margins,
 * poles, and the answer in time. The widgets of the unit on frequency and PID draw what is worked out here.
 */
import { anySetting, judge, settings, starts, within } from './longrun'
import type { Pt } from './plotModels'

/** A complex number: real part, imaginary part. */
export type C = [number, number]
const times = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const over = (a: C, b: C): C => { const q = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q] }
const turn = (r: number, angle: number): C => [r * Math.cos(angle), r * Math.sin(angle)]
export const size = (z: C) => Math.hypot(z[0], z[1])
const DEG = 180 / Math.PI

/** A transfer function: two polynomials, highest power first, and a delay in seconds. */
export interface Tf { num: number[]; den: number[]; delay: number }
/** A number, or the name of the slider it comes from. */
type N = number | string
/** A transfer function as a list of parts. */
export interface Recipe {
  k?: N
  /** So many times 1/s. */
  int?: number
  /** So many times s. */
  diff?: number
  /** 1/(Ts + 1) for each T. */
  lags?: N[]
  /** Ts + 1 for each T. */
  leads?: N[]
  /** ω²/(s² + 2ζωs + ω²) for each [ω, ζ]. */
  swings?: [N, N][]
  /** The same upside down: it holds back one rhythm. */
  dips?: [N, N][]
  /** 1 − Ts for each T: starts the wrong way. */
  wrong?: N[]
  /** 1/(Ts − 1) for each T: falls over by itself. */
  falls?: N[]
  /** kp, ki, kd, and the time constant of the filter on D. */
  pid?: [N, N, N, N?]
  delay?: N
}
type Vals = Record<string, number>

export const poly = (a: number[], b: number[]) => { const o = Array<number>(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] += x * y })); return o }
const sum = (a: number[], b: number[]) => { const n = Math.max(a.length, b.length); return Array.from({ length: n }, (_, i) => (a[i - n + a.length] ?? 0) + (b[i - n + b.length] ?? 0)) }
const trim = (p: number[]) => { let i = 0; while (i < p.length - 1 && p[i] === 0) i++; return p.slice(i) }
const horner = (p: number[], s: C) => p.reduce<C>((v, c) => { const q = times(v, s); return [q[0] + c, q[1]] }, [0, 0])

export function build(r: Recipe = {}, v: Vals = {}): Tf {
  const n = (x: N | undefined, or: number) => (x === undefined ? or : typeof x === 'number' ? x : v[x])
  let num = [n(r.k, 1)]
  let den = [1]
  for (let i = 0; i < (r.int ?? 0); i++) den = poly(den, [1, 0])
  for (let i = 0; i < (r.diff ?? 0); i++) num = poly(num, [1, 0])
  for (const T of r.lags ?? []) den = poly(den, [n(T, 0), 1])
  for (const T of r.leads ?? []) num = poly(num, [n(T, 0), 1])
  for (const T of r.wrong ?? []) num = poly(num, [-n(T, 0), 1])
  for (const T of r.falls ?? []) den = poly(den, [n(T, 0), -1])
  for (const [w, z] of r.swings ?? []) den = poly(den, [1 / n(w, 1) ** 2, (2 * n(z, 1)) / n(w, 1), 1])
  for (const [w, z] of r.dips ?? []) num = poly(num, [1 / n(w, 1) ** 2, (2 * n(z, 1)) / n(w, 1), 1])
  if (r.pid) {
    const [kp, ki, kd, f] = r.pid.map((x) => n(x, 0))
    const filter = [f ?? 0, 1]
    num = poly(num, trim(sum(poly(ki ? [kp, ki] : [kp], filter), ki ? [kd, 0, 0] : [kd, 0])))
    den = poly(den, ki ? poly(filter, [1, 0]) : filter)
  }
  return { num: trim(num), den: trim(den), delay: n(r.delay, 0) }
}
export const series = (a: Tf, b: Tf): Tf => ({ num: trim(poly(a.num, b.num)), den: trim(poly(a.den, b.den)), delay: a.delay + b.delay })

/** Its value for e^(st). */
export function at(g: Tf, s: C): C {
  const v = over(horner(g.num, s), horner(g.den, s))
  return g.delay ? times(v, turn(Math.exp(-s[0] * g.delay), -s[1] * g.delay)) : v
}

/** All roots of a polynomial at once (Durand and Kerner's way). */
export function roots(p: number[]): C[] {
  const a = trim(p)
  const n = a.length - 1
  if (n < 1) return []
  const m = a.map((c) => c / a[0])
  const r = 1 + Math.max(...m.slice(1).map((c, i) => Math.abs(c) ** (1 / (i + 1))))
  let z = Array.from({ length: n }, (_, i) => turn(r, (2 * Math.PI * i) / n + 0.4))
  for (let k = 0; k < 400; k++) {
    let moved = 0
    z = z.map((x, i) => {
      let q: C = [1, 0]
      z.forEach((y, j) => { if (j !== i) q = times(q, [x[0] - y[0], x[1] - y[1]]) })
      const d = size(q) < 1e-300 ? ([1e-6, 1e-6] as C) : over(horner(m, x), q)
      moved = Math.max(moved, size(d))
      return [x[0] - d[0], x[1] - d[1]]
    })
    if (moved < 1e-13 * r) break
  }
  return z.map((x): C => [x[0], Math.abs(x[1]) < 1e-6 * r ? 0 : x[1]]).sort((x, y) => y[0] - x[0] || y[1] - x[1])
}
/** The closed loop's characteristic polynomial, for a loop without delay. */
export const closing = (l: Tf) => trim(sum(l.den, l.num))

/** How many poles of the closed loop lie on the right. Counts how often D + N·e^(−sτ) turns on the way up the imaginary axis, so it works with a delay too. */
export function unstable(l: Tf): number {
  const f = (w: number) => { const n = times(horner(l.num, [0, w]), turn(1, -w * l.delay)); const d = horner(l.den, [0, w]); return [n[0] + d[0], n[1] + d[1]] as C }
  const step = (a: number, fa: C, b: number, fb: C, deep: number): number => {
    const q = over(fb, fa)
    const by = Math.atan2(q[1], q[0])
    if (Math.abs(by) < 0.7 || deep > 40) return by
    const m = (a + b) / 2
    const fm = f(m)
    return step(a, fa, m, fm, deep + 1) + step(m, fm, b, fb, deep + 1)
  }
  let turned = 0
  let w = 0
  let last = f(0)
  if (size(last) < 1e-12) { w = 1e-7; last = f(w) }
  for (let i = 0; i <= 1200; i++) {
    const next = 10 ** (-4 + (i * 8) / 1200)
    const v = f(next)
    turned += step(w, last, next, v, 0)
    w = next
    last = v
  }
  return Math.round((l.den.length - 1) / 2 - turned / Math.PI) + 0
}

/** Points of a frequency response: ω, gain, phase in degrees without jumps, and the value itself. */
export interface Fr { w: number; g: number; p: number; z: C }
export function response(g: Tf, from: number, to: number, n = 400): Fr[] {
  const out: Fr[] = []
  let p = 0
  // Start far to the left, so that the phase counts from the right multiple of 360°.
  const early = Math.min(from, 1e-4)
  const pre = Math.max(0, Math.ceil(Math.log10(from / early) * 60))
  let before: C | null = null
  const visit = (w: number, keep: boolean) => {
    const z = at(g, [0, w])
    if (!before) { p = Math.atan2(z[1], z[0]) * DEG; if (p > 91) p -= 360 }
    else { const q = over(z, before); p += Math.atan2(q[1], q[0]) * DEG }
    before = z
    if (keep) out.push({ w, g: size(z), p, z })
  }
  for (let i = 0; i < pre; i++) visit(early * (from / early) ** (i / pre), false)
  for (let i = 0; i <= n; i++) visit(from * (to / from) ** (i / n), true)
  return out
}

/** Where a value crosses a line between two points of a response, in ω. */
const cross = (a: Fr, b: Fr, f: (r: Fr) => number) => { const [x, y] = [f(a), f(b)]; return a.w * (b.w / a.w) ** (x / (x - y)) }
export interface Margins {
  /** Gain crossover (0 if the gain never passes 1) and the phase margin there, in degrees. */
  wc: number
  pm: number
  /** Phase crossover and the gain margin there. */
  wp: number
  gm: number
  /** Shortest distance to −1, and where. */
  sm: number
  ws: number
  /** How many seconds of extra delay the loop can take. */
  late: number
}
export function margins(l: Tf): Margins {
  const pts = response(l, 1e-3, 1e3, 3000)
  const m: Margins = { wc: 0, pm: Infinity, wp: 0, gm: Infinity, sm: Infinity, ws: 0, late: Infinity }
  for (let i = 0; i < pts.length; i++) {
    const near = Math.hypot(1 + pts[i].z[0], pts[i].z[1])
    if (near < m.sm) { m.sm = near; m.ws = pts[i].w }
    if (!i) continue
    const [a, b] = [pts[i - 1], pts[i]]
    if (a.g >= 1 !== b.g >= 1) {
      const w = cross(a, b, (r) => Math.log(r.g))
      const pm = 180 + a.p + ((b.p - a.p) * Math.log(w / a.w)) / Math.log(b.w / a.w)
      if (Math.abs(pm) < Math.abs(m.pm)) { m.pm = pm; m.wc = w }
      if (pm > 0) m.late = Math.min(m.late, pm / DEG / w)
    }
    const turns = (p: number) => Math.floor((p + 180) / 360)
    if (turns(a.p) !== turns(b.p)) {
      const line = 360 * Math.max(turns(a.p), turns(b.p)) - 180
      const w = cross(a, b, (r) => r.p - line)
      const gm = 1 / size(at(l, [0, w]))
      if (Math.abs(Math.log(gm)) < Math.abs(Math.log(m.gm))) { m.gm = gm; m.wp = w }
    }
  }
  return m
}

/** A system in steps of its state, for an input that is held during each step. */
function machine(g: Tf) {
  const n = g.den.length - 1
  const a = g.den.map((c) => c / g.den[0])
  const b = [...Array<number>(Math.max(0, n + 1 - g.num.length)).fill(0), ...g.num].map((c) => c / g.den[0])
  const direct = b[0]
  const c = b.slice(1).map((x, i) => x - direct * a[i + 1])
  let x = Array<number>(n).fill(0)
  const rate = (s: number[], u: number) => s.map((_, i) => (i < n - 1 ? s[i + 1] : u - s.reduce((t, v, j) => t + a[n - j] * v, 0)))
  const read = (u: number) => direct * u + x.reduce((t, v, j) => t + c[n - 1 - j] * v, 0)
  const go = (u: number, h: number) => {
    const move = (k: number[], by: number) => x.map((v, i) => v + by * k[i])
    const k1 = rate(x, u), k2 = rate(move(k1, h / 2), u), k3 = rate(move(k2, h / 2), u), k4 = rate(move(k3, h), u)
    x = x.map((v, i) => Math.max(-1e6, Math.min(1e6, v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))))
  }
  return { read, go }
}
/** The answer of a system to an input that starts at 0. */
export function answer(g: Tf, input: (t: number) => number, T: number, N = 1200): Pt[] {
  const m = machine({ ...g, delay: 0 })
  const h = T / N
  return Array.from({ length: N + 1 }, (_, i): Pt => {
    const u = i * h < g.delay - 1e-9 ? 0 : input(i * h - g.delay + h / 2)
    const y = m.read(u)
    m.go(u, h)
    return [i * h, y]
  })
}
/** The closed loop in time: the wish jumps to 1 at 0, a push of `load` joins the controller's order at `T/2`. */
export function inLoop(P: Tf, K: Tf, T: number, load = 0, wish = 1, N = 2400): Pt[] {
  const [p, k] = [machine({ ...P, delay: 0 }), machine({ ...K, delay: 0 })]
  const h = T / N
  const wait = Math.round((P.delay + K.delay) / h)
  const us: number[] = []
  return Array.from({ length: N + 1 }, (_, i): Pt => {
    const y = p.read(0)
    const e = wish - y
    const u = k.read(e)
    k.go(e, h)
    us.push(u)
    p.go((i >= wait ? us[i - wait] : 0) + (i >= N / 2 ? load : 0), h)
    return [i * h, Math.max(-1e4, Math.min(1e4, y))]
  })
}
/** Overshoot in percent, rise and settling time of an answer that should end at `goal`. */
export function shape(line: Pt[], goal = 1) {
  const top = Math.max(...line.map((p) => p[1] / goal))
  const first = (f: number) => line.find((p) => p[1] / goal >= f)?.[0] ?? NaN
  let settle = line[line.length - 1][0]
  for (let i = line.length - 1; i >= 0 && Math.abs(line[i][1] / goal - 1) <= 0.02; i--) settle = line[i][0]
  return { over: Math.max(0, (top - 1) * 100), rise: first(0.9) - first(0.1), settle, end: line[line.length - 1][1] }
}

export const CURVES = { P: 'the boat', C: 'controller', L: 'once round the loop', S: 'S: what’s left of a disturbance', T: 'T: how it follows', PS: 'PS: a push on the boat', CS: 'CS: noise to the motors' } as const
export type Curve = keyof typeof CURVES
/** One of the curves of a loop, at ω. */
export function value(which: Curve, p: C, c: C): C {
  const l = times(p, c)
  const one: C = [1 + l[0], l[1]]
  return which === 'P' ? p : which === 'C' ? c : which === 'L' ? l : over(which === 'S' ? [1, 0] : which === 'T' ? l : which === 'PS' ? p : c, one)
}

/** Names of the numbers a loop can be asked for. Worked out only when asked. */
export function numbers(P: Tf, K: Tf, T = 20) {
  const l = series(P, K)
  let m: Margins | undefined
  let tops: Record<'S' | 'T' | 'CS' | 'PS', number> | undefined
  let s: ReturnType<typeof shape> | undefined
  const mar = () => (m ??= margins(l))
  const top = () => {
    if (!tops) {
      const w = Array.from({ length: 1201 }, (_, i) => 10 ** (-3 + (i * 6) / 1200))
      const list = w.map((x) => [at(P, [0, x]), at(K, [0, x])] as const)
      tops = { S: 0, T: 0, CS: 0, PS: 0 }
      for (const k of ['S', 'T', 'CS', 'PS'] as const) tops[k] = Math.max(...list.map(([p, c]) => size(value(k, p, c))))
    }
    return tops
  }
  const band = () => {
    const low = size(value('T', at(P, [0, 1e-3]), at(K, [0, 1e-3])))
    for (let i = 0; i <= 3000; i++) { const w = 10 ** (-3 + (i * 6) / 3000); if (size(value('T', at(P, [0, w]), at(K, [0, w]))) < low * Math.SQRT1_2) return w }
    return Infinity
  }
  return (name: string): number => {
    if (name in { wc: 0, pm: 0, wp: 0, gm: 0, sm: 0, ws: 0, late: 0 }) return mar()[name as keyof Margins]
    if (name === 'lag') return mar().pm - 180
    if (name === 'right') return unstable(l)
    if (name === 'Ms') return top().S
    if (name === 'Mt') return top().T
    if (name === 'CS') return top().CS
    if (name === 'PS') return top().PS
    if (name === 'band') return band()
    s ??= shape(inLoop(P, K, T))
    return s[name as 'over' | 'rise' | 'settle' | 'end']
  }
}

interface Knob { param: string; min: number; max: number; step: number; value: number }
type Wanted = { text: string; out: Record<string, [number, number]> }
/** What a lesson says about a loop, for the pictures `bode` and `nyquist`. */
export interface LoopSetup {
  plant: Recipe
  ctrl?: Recipe
  sliders?: Knob[]
  /** Length of the answer in time, where there is one. */
  T?: number
  /** A second system, dashed: the curve has to be laid over it. */
  target?: Recipe
  goal?: Wanted
}
/** How far two systems lie apart: the largest factor between their gains, as a share, and the largest gap in phase. */
export function apart(a: Tf, b: Tf, w0: number, w1: number) {
  const [x, y] = [response(a, w0, w1, 80), response(b, w0, w1, 80)]
  return { gain: Math.max(...x.map((p, i) => Math.abs(Math.log(p.g / y[i].g)))), phase: Math.max(...x.map((p, i) => Math.abs(p.p - y[i].p))) }
}
export function loopReads(s: LoopSetup, vals: Vals, w: [number, number] = [-2, 2]) {
  const [P, K] = [build(s.plant, vals), build(s.ctrl, vals)]
  const read = numbers(P, K, s.T)
  let off: ReturnType<typeof apart> | undefined
  const all = { ...vals }
  return (name: string) => {
    if (name === 'offGain' || name === 'offPhase') { off ??= apart(series(P, K), build(s.target, all), 10 ** w[0], 10 ** w[1]); return name === 'offGain' ? off.gain * 100 : off.phase }
    if (name in vals) return vals[name]
    return read(name)
  }
}
export const loopSolved = (s: LoopSetup, vals: Vals) => { if (!s.goal) return false; const read = loopReads(s, vals); return Object.entries(s.goal.out).every(([k, r]) => within(read(k), r)) }
export const loopGoal = (s: LoopSetup) => judge(loopSolved(s, starts(s.sliders)), () => anySetting(s.sliders, (v) => loopSolved(s, v)))

/** Where the closed loop's poles are for each gain: one list of poles per gain, for a loop without delay. */
export interface LocusSetup { plant: Recipe; ctrl?: Recipe; gain: Knob; T?: number; goal?: { text: string; out: Record<string, [number, number]> } }
export const polesAt = (s: Pick<LocusSetup, 'plant' | 'ctrl' | 'gain'>, k: number) => roots(closing(series(build(s.plant, { [s.gain.param]: k }), build(s.ctrl, { [s.gain.param]: k }))))
/** The slowest pole's distance from the edge, and how well the swinging pairs are damped (1 when nothing swings). */
export const poleReads = (p: C[]) => ({ left: -Math.max(...p.map((z) => z[0])), damping: Math.min(1, ...p.filter((z) => z[1] !== 0).map((z) => -z[0] / size(z))), swing: Math.max(...p.map((z) => Math.abs(z[1]))) })
export const locusSolved = (s: LocusSetup, k: number) => !!s.goal && Object.entries(s.goal.out).every(([n, r]) => within(n === s.gain.param ? k : poleReads(polesAt(s, k))[n as 'left'], r))
export const locusGoal = (s: LocusSetup) => judge(locusSolved(s, s.gain.value), () => settings([s.gain]).some((v) => locusSolved(s, v[s.gain.param])))

/** Drag s over the plane: what does the system make of e^(st)? */
export interface ExpoSetup { g: Recipe; at: C; box: [number, number, number]; goal?: { text: string; size?: [number, number]; angle?: [number, number]; re?: [number, number]; im?: [number, number] } }
export const expoSolved = (s: ExpoSetup, z: C) => {
  if (!s.goal) return false
  const g = at(build(s.g), z)
  return (!s.goal.size || within(size(g), s.goal.size)) && (!s.goal.angle || within(Math.atan2(g[1], g[0]) * DEG, s.goal.angle)) && (!s.goal.re || within(z[0], s.goal.re)) && (!s.goal.im || within(z[1], s.goal.im))
}
/** Whole steps of 0.1 (or 0.05) over the box, as the finger can reach them. */
export const expoGoal = (s: ExpoSetup) => {
  const [a, b, top] = s.box
  const h = 0.05
  return judge(expoSolved(s, s.at), () => { for (let x = Math.round(a / h); x <= Math.round(b / h); x++) for (let y = 0; y <= Math.round(top / h); y++) if (expoSolved(s, [x * h, y * h])) return true; return false })
}

/** The standard loop: which boxes does a signal pass on the direct way from one place to another? */
export const ROUTES = {
  r: { y: ['F', 'C', 'P'], u: ['F', 'C'], e: ['F'] },
  v: { y: ['P'], u: ['P', 'C'], e: ['P'] },
  w: { y: [], u: ['C'], e: [] },
} as const
/** On the way from v or w to e and u, the signal passes the minus sign once. */
export const minus = (from: keyof typeof ROUTES, to: 'y' | 'u' | 'e') => from !== 'r' && to !== 'y'
export type Box = 'F' | 'C' | 'P'
export interface RouteSetup { goal?: { text: string; from: 'r' | 'v' | 'w'; to: 'y' | 'u' | 'e' }; from?: 'r' | 'v' | 'w'; to?: 'y' | 'u' | 'e'; F?: string; C?: string; P?: string }
export const routeSolved = (s: RouteSetup, on: Box[]) => !!s.goal && [...on].sort().join() === [...ROUTES[s.goal.from][s.goal.to]].sort().join()

/** Shake an unknown system at chosen rhythms, note gain and phase, then lay a model over the notes. */
export interface SweepSetup { truth: Recipe; model?: Recipe; sliders?: Knob[]; w: [number, number]; goal?: { text: string; dots: number; off?: number } }
export const sweepOff = (s: SweepSetup, vals: Vals) => { const o = apart(build(s.truth), build(s.model, vals), 10 ** s.w[0], 10 ** s.w[1]); return Math.max(o.gain * 100, o.phase) }
export const sweepGoal = (s: SweepSetup) => (s.goal?.off === undefined ? 'open' : judge(sweepOff(s, starts(s.sliders)) <= s.goal.off, () => anySetting(s.sliders, (v) => sweepOff(s, v) <= s.goal!.off!)))

/** A push test: the answer to a push of `push`, and the straight line laid along its steepest place. */
export interface BumpSetup { plant: Recipe; push: number; T: number; line: [number, number]; goal?: { text: string; off: number } }
export function bumpFacts(s: BumpSetup) {
  const pts = answer(build(s.plant), () => 1, s.T, 4000)
  let steep = 0
  let i0 = 1
  for (let i = 1; i < pts.length; i++) { const m = (pts[i][1] - pts[i - 1][1]) / (pts[i][0] - pts[i - 1][0]); if (m > steep) { steep = m; i0 = i } }
  const t = pts[i0][0]
  const y = pts[i0][1]
  const wait = t - y / steep
  return { wait, a: steep * wait, steep, pts }
}
/** The line runs from (from, 0) and reaches the final height, or the top of the picture, at `to`. */
export const bumpSolved = (s: BumpSetup, line: [number, number], top: number) => {
  if (!s.goal) return false
  const f = bumpFacts(s)
  const steep = top / (line[1] - line[0])
  return Math.abs(line[0] - f.wait) <= s.goal.off * f.wait && Math.abs(steep / f.steep - 1) <= s.goal.off
}
export function bumpGoal(s: BumpSetup) {
  const top = bumpModel(s).K, snap = s.T / 200
  // The best line lies next to the true one, so only the handles' stops around it need a look.
  const f = bumpFacts(s), a = Math.round(f.wait / snap), b = Math.round((f.wait + top / f.steep) / snap)
  return judge(bumpSolved(s, s.line, top), () => [0, 1, -1].some((i) => [0, 1, -1].some((j) => bumpSolved(s, [(a + i) * snap, (b + j) * snap], top))))
}
/** Where the answer has done 63% of its way, and the first-order-plus-wait model it gives: gain, time constant. */
export function bumpModel(s: BumpSetup) {
  const f = bumpFacts(s)
  const K = f.pts[f.pts.length - 1][1]
  const t63 = f.pts.find((p) => p[1] >= 0.632 * K)![0]
  return { K, T: t63 - f.wait, wait: f.wait, a: f.a, t63 }
}
/** Two recipes for a PI controller from a push test: Ziegler and Nichols (1942), and a gentler one that also uses K and T. */
export function recipePI(rule: 'zn' | 'gentle', m: { K: number; T: number; wait: number; a: number }) {
  if (rule === 'zn') return { kp: 0.9 / m.a, ki: 0.9 / m.a / (3 * m.wait) }
  return { kp: (0.15 * m.wait + 0.35 * m.T) / (m.K * m.wait), ki: (0.46 * m.wait + 0.02 * m.T) / (m.K * m.wait ** 2) }
}
