/* What happens in the pictures of the robotics unit on state feedback, and when their puzzles are solved. */
import type { Range } from './chance'
import { seeded } from './filters'
import { anySetting, bell, judge, starts, within } from './longrun'
import { mul, type Matrix } from './matrix'
import type { Verdict } from './nearest'
import type { Pt } from './plotModels'
import { fromPoles, MACHINES, pair, place, plus, rank, reach, ticked, times, watch, wishGain, type MachineName, type Pole } from './steer'

type Set = Record<string, number>
type Window = [number, number]
type Goal<K extends string> = { text: string } & { [k in K]?: Window }

/* A boat on the map of place and speed. You choose its push, piece by piece. */
export interface DockSetup {
  /** Drag, per second. Without it the boat glides for ever. */
  drag?: number
  /** Seconds that each push lasts. */
  dt: number
  /** The pushes u0, u1 … in m/s², or T: how long the boat has. */
  sliders: Range[]
  start: Window
  x: Window
  y: Window
  target?: Window
  /** Seconds of gliding after the last push. */
  wait?: number
  /** Shade all that can be reached in T seconds with this largest push. */
  most?: number
  goal?: Goal<'x' | 'v' | 'rest' | 'T' | 'work'> & { inside?: boolean }
}
/** Place and speed after t seconds with a steady push. */
export function pushed([x, v]: Window, u: number, t: number, a = 0): Window {
  if (!a) return [x + v * t + (u * t * t) / 2, v + u * t]
  const e = Math.exp(-a * t), end = u / a
  return [x + end * t + ((v - end) * (1 - e)) / a, end + (v - end) * e]
}
export function dockAt(p: DockSetup, set: Set) {
  const us = p.sliders.filter((s) => /^u\d/.test(s.param)).map((s) => set[s.param])
  let at = p.start
  const path: { t: number; at: Window; u: number }[] = [{ t: 0, at, u: us[0] ?? 0 }]
  const go = (u: number, T: number) => {
    const from = at, t0 = path.at(-1)!.t, n = 24
    for (let i = 1; i <= n; i++) path.push({ t: t0 + (T * i) / n, at: pushed(from, u, (T * i) / n, p.drag), u })
    at = path.at(-1)!.at
  }
  const joints: Window[] = []
  us.forEach((u) => { go(u, p.dt); joints.push(at) })
  const end = at
  if (p.wait) go(0, p.wait)
  const T = set.T ?? us.length * p.dt
  const edge = p.most ? dockEdge(p.start, p.most, T, p.drag) : []
  return { path, joints, end, rest: Math.abs(path.at(-1)!.at[0] - (p.target?.[0] ?? 0)), T, edge, inside: !!p.target && holds(edge, p.target), work: us.reduce((s, u) => s + Math.abs(u) * p.dt, 0) }
}
/** The edge of everything that can be reached in T seconds: full push one way, then full push the other way. */
export function dockEdge(from: Window, most: number, T: number, a = 0): Window[] {
  const n = 40, side = (u: number) => Array.from({ length: n + 1 }, (_, i) => pushed(pushed(from, u, (T * i) / n, a), -u, T - (T * i) / n, a))
  return [...side(most), ...side(-most)]
}
/** Is the point inside the closed line? */
export function holds(edge: Window[], [x, y]: Window) {
  let odd = false
  edge.forEach(([x1, y1], i) => { const [x2, y2] = edge[(i + 1) % edge.length]; if (y1 > y !== y2 > y && x < x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)) odd = !odd })
  return odd
}
export function dockSolved(p: DockSetup, set: Set) {
  const g = p.goal
  if (!g) return false
  const d = dockAt(p, set)
  return within(d.end[0], g.x) && within(d.end[1], g.v) && within(d.rest, g.rest) && within(d.T, g.T) && within(d.work, g.work) && (!g.inside || d.inside)
}
export const dockGoal = (p: DockSetup): Verdict => judge(dockSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => dockSolved(p, set)))

/* Pushes in ticks: the last one lands where it is, the ones before have been carried on by the machine. */
export interface KicksSetup {
  F: Matrix
  G: Matrix
  /** u0, u1 …: the pushes, the first one first. */
  sliders: Range[]
  r: number
  target: Window
  names?: string[]
  goal?: { text: string; near: number; most?: number }
}
export function kicksAt(p: KicksSetup, set: Set) {
  const us = p.sliders.map((s) => set[s.param]), n = us.length
  const G = p.G.map((r) => [r[0]])
  let v = G
  const dirs: Window[] = []
  for (let i = 0; i < n; i++) { dirs.unshift([v[0][0], v[1][0]]); v = mul(p.F, v) }
  const tips = dirs.reduce<Window[]>((l, d, i) => { const q = l.at(-1)!; return [...l, [q[0] + us[i] * d[0], q[1] + us[i] * d[1]]] }, [[0, 0]])
  const end = tips.at(-1)!
  return { dirs, tips, end, miss: Math.hypot(end[0] - p.target[0], end[1] - p.target[1]), ways: rank(reach(p.F, G)), most: Math.max(...us.map(Math.abs)) }
}
export function kicksSolved(p: KicksSetup, set: Set) {
  const k = kicksAt(p, set)
  return !!p.goal && k.miss <= p.goal.near + 1e-9 && k.most <= (p.goal.most ?? 1e9) + 1e-9
}
export const kicksGoal = (p: KicksSetup): Verdict => judge(kicksSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => kicksSolved(p, set)))

/* Two loads on ropes under one trolley. Two jerks of the trolley, some time apart, and what the loads do afterwards. */
export interface LoadsSetup {
  /** Rope lengths l1 and l2 in m, first jerk k1 and second jerk k2 in m/s, pause in seconds. */
  set?: Set
  sliders: Range[]
  goal?: Goal<'one' | 'two' | 'speed'>
}
const LOADS = { l1: 2, l2: 2, k1: 0.5, k2: 0, pause: 1 }
const PULL = 9.8
export function loadsAt(p: LoadsSetup, vals: Set) {
  const s = { ...LOADS, ...p.set, ...vals }
  const jerks: Pt[] = [[0, s.k1], [s.pause, s.k2]]
  const deg = 180 / Math.PI
  /** The lean of a rope of length l at time t, in degrees: every jerk starts a swing of its own. */
  const lean = (l: number, t: number) => { const w = Math.sqrt(PULL / l); return -deg * jerks.reduce((a, [at, k]) => a + (t > at ? (k / (l * w)) * Math.sin(w * (t - at)) : 0), 0) }
  const left = (l: number) => { const w = Math.sqrt(PULL / l); return (deg / (l * w)) * Math.hypot(...[Math.cos, Math.sin].map((f) => jerks.reduce((a, [at, k]) => a + k * f(w * at), 0))) }
  const trolley = (t: number) => jerks.reduce((a, [at, k]) => a + k * Math.max(0, t - at), 0)
  return { ...s, lean, trolley, one: left(s.l1), two: left(s.l2), speed: s.k1 + s.k2 }
}
export function loadsSolved(p: LoadsSetup, set: Set) {
  const g = p.goal
  if (!g) return false
  const l = loadsAt(p, set)
  return within(l.one, g.one) && within(l.two, g.two) && within(l.speed, g.speed)
}
export const loadsGoal = (p: LoadsSetup): Verdict => judge(loadsSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => loadsSolved(p, set)))

/* You put down the poles, the gains follow, and the machine answers. */
export interface CrossesSetup {
  machine: MachineName
  /** The poles that can be dragged. One with an imaginary part stands for a pair. */
  start: Pole[]
  /** With an integral as one more state. */
  integral?: boolean
  /** A steady push that joins the order. */
  push?: number
  wish: number
  T: number
  /** What the motor can do: a line in the picture. With `clip` it really is the limit. */
  limit?: number
  clip?: boolean
  re: Window
  im: number
  snap?: number
  /** What a tenth of the wish is called, and the units. */
  units: [string, string]
  goal?: Goal<'rise' | 'over' | 'settle' | 'most' | 'end'>
}
export interface Answer { y: Pt[]; u: Pt[]; rise: number; over: number; settle: number; most: number; end: number; K: number[]; kf: number; ki: number }
/** A pair that sits on the axis keeps this much height, so that it still counts as two poles. */
export const FLAT = 1e-6
/** A step of the wish, with a state feedback for the given poles. */
export function crossesAt(p: CrossesSetup, poles: Pole[]): Answer {
  const { A, B, C } = MACHINES[p.machine]
  const wish = fromPoles(poles), n = A.length
  let K: number[], ki = 0, kf = 0
  if (p.integral) {
    const A2 = [...A.map((r) => [...r, 0]), [...C[0], 0]], B2 = [...B, [0]]
    const all = place(A2, B2, wish)
    K = all.slice(0, n); ki = all[n]; kf = 0
  } else { K = place(A, B, wish); kf = wishGain(A, B, C, [K]) }
  const steps = 600, h = p.T / steps
  const y: Pt[] = [], u: Pt[] = []
  if (!p.clip || !p.limit) {
    // Without a limit the whole loop is one linear machine, so each step can be exact.
    const all = p.integral ? [...K, ki] : K, big = p.integral ? [...A.map((r) => [...r, 0]), [...C[0], 0]] : A, b = p.integral ? [...B, [0]] : B
    const Ac = plus(big, mul(b, [all]), -1), steady = big.map((_, i) => [b[i][0] * (kf * p.wish + (p.push ?? 0)) - (p.integral && i === A.length ? p.wish : 0)])
    const { F, G } = ticked(Ac, steady, h)
    let x: Matrix = big.map(() => [0])
    for (let i = 0; i <= steps; i++) {
      y.push([i * h, mul(C, x.slice(0, A.length))[0][0]]); u.push([i * h, kf * p.wish - all.reduce((s, k, j) => s + k * x[j][0], 0)])
      x = plus(mul(F, x), G)
    }
    return { y, u, ...marks(y, p.wish), most: Math.max(...u.map((q) => Math.abs(q[1]))), K, kf, ki }
  }
  const { F, G } = ticked(A, B, h)
  let x: Matrix = A.map(() => [0]), z = 0
  for (let i = 0; i <= steps; i++) {
    const now = mul(C, x)[0][0]
    let order = -K.reduce((s, k, j) => s + k * x[j][0], 0) - ki * z + kf * p.wish
    if (p.clip && p.limit) order = Math.max(-p.limit, Math.min(p.limit, order))
    y.push([i * h, now]); u.push([i * h, order])
    z += (now - p.wish) * h
    x = plus(mul(F, x), times(G, order + (p.push ?? 0)))
  }
  return { y, u, ...marks(y, p.wish), most: Math.max(...u.map((q) => Math.abs(q[1]))), K, kf, ki }
}
/** Rise from 10% to 90%, overshoot in percent, the time after which it stays within 2%, and where it ends. */
export function marks(y: Pt[], wish: number) {
  const s = Math.sign(wish) || 1, w = Math.abs(wish), at = (f: number) => y.find((q) => q[1] * s >= f * w)?.[0] ?? Infinity
  const last = y.findLastIndex((q) => Math.abs(q[1] - wish) > 0.02 * w)
  return { rise: at(0.9) - at(0.1), over: Math.max(0, (Math.max(...y.map((q) => q[1] * s)) / w - 1) * 100), settle: last < y.length - 1 ? y[last + 1][0] : Infinity, end: y.at(-1)![1] }
}
export function crossesSolved(p: CrossesSetup, poles: Pole[]) {
  const g = p.goal
  if (!g) return false
  const a = crossesAt(p, poles)
  return within(a.rise, g.rise) && within(a.over, g.over) && within(a.settle, g.settle) && within(a.most, g.most) && within(a.end, g.end)
}
export const crossesGoal = (p: CrossesSetup): Verdict => judge(crossesSolved(p, p.start), () => {
  // One cross: every place on the grid. Two of them: coarse steps are enough.
  const snap = p.snap ?? 0.1, times = (v: number) => (p.start.length > 1 ? Math.max(1, Math.round(v / snap)) : 1)
  const step = snap * times((p.re[1] - p.re[0]) / 16), tall = snap * times(p.im / 10)
  const res = Array.from({ length: Math.floor(-p.re[0] / step) }, (_, i) => -step * (i + 1))
  const spots = (one: Pole) => res.flatMap((re) => (one[1] ? Array.from({ length: Math.floor(p.im / tall) + 1 }, (_, j): Pole => [re, Math.max(FLAT, j * tall)]) : [[re, 0] as Pole]))
  const all = p.start.map(spots)
  return all[0].some((a) => (all[1] ? all[1].some((b) => crossesSolved(p, [a, b])) : crossesSolved(p, [a])))
})

/* A robot on two wheels, with a parcel on a pole. It leans, it drives, and its motors have a limit. */
export interface StandSetup {
  /** quick, zq: the pair that keeps it upright. slow, zs: the pair that drives it. lean: where it starts, in degrees. wish in m. limit in N. */
  set?: Set
  sliders: Range[]
  T: number
  goal?: Goal<'force' | 'lean' | 'settle' | 'fell' | 'back'> & { set?: Record<string, Window> }
}
const STAND = { quick: 4, zq: 0.7, slow: 1, zs: 0.7, lean: 0, wish: 0, limit: 150 }
export function standAt(p: StandSetup, vals: Set) {
  const s = { ...STAND, ...p.set, ...vals }
  const { A, B, C } = MACHINES.robot
  const K = place(A, B, fromPoles([...pair(s.quick, s.zq), ...pair(s.slow, s.zs)])), kf = wishGain(A, B, C, [K])
  return { ...s, ...standRun(K, kf, s, p.T), K, kf }
}
/** The true robot, with sines and a motor limit: 10 kg of wheels, 5 kg on a pole of 1 m, g = 10. */
export function standRun(K: number[], kf: number, s: { lean: number; wish: number; limit: number }, T: number) {
  const [M, m, l, g] = [10, 5, 1, 10], steps = 1200, h = T / steps
  let x = [0, (s.lean * Math.PI) / 180, 0, 0], fell = NaN
  const order = (q: number[]) => Math.max(-s.limit, Math.min(s.limit, kf * s.wish - K.reduce((a, k, i) => a + k * q[i], 0)))
  const rate = (q: number[], F: number) => {
    const [, a, v, w] = q, c = Math.cos(a), si = Math.sin(a)
    // (M + m) q″ + m l c a″ − m l s w² = F and l a″ + c q″ = g s
    const acc = (F + m * l * si * w * w - m * g * si * c) / (M + m - m * c * c)
    return [v, w, acc, (g * si - c * acc) / l]
  }
  const run: { t: number; x: number; lean: number; F: number }[] = []
  for (let i = 0; i <= steps; i++) {
    const F = Number.isNaN(fell) ? order(x) : 0
    run.push({ t: i * h, x: x[0], lean: (x[1] * 180) / Math.PI, F })
    if (Number.isNaN(fell)) {
      if (Math.abs(x[1]) > Math.PI / 2) { fell = i * h; x = [x[0], (Math.sign(x[1]) * Math.PI) / 2, 0, 0]; continue }
      const at = (d: number[], k: number) => x.map((v, j) => v + k * d[j])
      const a = rate(x, F), b = rate(at(a, h / 2), F), c = rate(at(b, h / 2), F), d = rate(at(c, h), F)
      x = x.map((v, j) => v + (h / 6) * (a[j] + 2 * b[j] + 2 * c[j] + d[j]))
    }
  }
  const size = Math.max(0.05, Math.abs(s.wish) * 0.05), late = run.findLastIndex((q) => Math.abs(q.x - s.wish) > size || Math.abs(q.lean) > 1)
  return { run, fell: Number.isNaN(fell) ? 0 : 1, fellAt: fell, force: Math.max(...run.map((q) => Math.abs(q.F))), mostLean: Math.max(...run.map((q) => Math.abs(q.lean))), back: -Math.min(0, ...run.map((q) => q.x * (Math.sign(s.wish) || 1))), settle: late < run.length - 1 && Number.isNaN(fell) ? run[late + 1].t : Infinity }
}
export function standSolved(p: StandSetup, set: Set) {
  const g = p.goal
  if (!g) return false
  const r = standAt(p, set)
  return within(r.force, g.force) && within(r.mostLean, g.lean) && within(r.settle, g.settle) && within(r.fell, g.fell) && within(r.back, g.back) && Object.entries(g.set ?? {}).every(([k, w]) => within(set[k], w))
}
export const standGoal = (p: StandSetup): Verdict => judge(standSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => standSolved(p, set)))

/* A boat, and the copy of it that runs in the computer and listens to the receiver. */
export interface GhostSetup {
  /**
   * w: how quick the copy's error dies out (a pair with damping 0.7, or all poles at −w if it also looks for the push). r: receiver noise in m. off, offv: how wrong the copy starts.
   * d: a steady push nobody told it about, in N. F: thrust in N. learn 1: the copy also looks for the push. steer: 0 the thrust is fixed, 1 it comes from the true state, 2 from the copy. wc: how quick the steering is.
   */
  set?: Set
  sliders: Range[]
  T: number
  seed: number
  /** Which curves: the place, the speed, the error of the copy, the push it believes in. */
  panels: ('place' | 'speed' | 'error' | 'push' | 'order')[]
  goal?: Goal<'settle' | 'shake' | 'miss' | 'found' | 'end' | 'w' | 'work'> & { set?: Record<string, Window> }
}
const GHOST = { w: 1, r: 0, off: 4, offv: 0, d: 0, F: 20, learn: 0, steer: 0, wc: 0.7, wish: 10 }
export function ghostAt(p: GhostSetup, vals: Set, seed = p.seed) {
  const s = { ...GHOST, ...p.set, ...vals }
  const { A, B, C } = MACHINES.boat, h = 0.05, n = Math.round(p.T / h), learn = s.learn > 0.5
  // The push as a third state that nobody changes.
  const A3 = learn ? [[0, 1, 0], [0, -0.5, 0.02], [0, 0, 0]] : A, B3 = learn ? [...B, [0]] : B, C3 = learn ? [[1, 0, 0]] : C
  const L = s.w > 0 ? watch(A3, C3, learn ? fromPoles([[-s.w, 0], [-s.w, 0], [-s.w, 0]]) : fromPoles(pair(s.w, 0.7))) : A3.map(() => 0)
  const K = place(A, B, fromPoles(pair(s.wc, 0.8))), kf = wishGain(A, B, C, [K])
  const real = ticked(A, B, h), copy = ticked(A3.map((r, i) => r.map((v, j) => v - L[i] * C3[0][j])), A3.map((_, i) => [B3[i][0], L[i]]), h)
  const rnd = seeded(seed)
  let x: Matrix = [[0], [0]], e: Matrix = [[s.off], [s.offv], [0]].slice(0, A3.length)
  const run: { t: number; p: number; v: number; ep: number; ev: number; ed: number; z: number; u: number }[] = []
  for (let i = 0; i <= n; i++) {
    const err = s.r * bell(rnd), z = x[0][0] + err
    const from = s.steer > 1.5 ? e : x
    const u = s.steer > 0.5 ? kf * s.wish - K[0] * from[0][0] - K[1] * from[1][0] - (learn ? e[2][0] : 0) : s.F
    run.push({ t: i * h, p: x[0][0], v: x[1][0], ep: e[0][0], ev: e[1][0], ed: e[2]?.[0] ?? 0, z, u })
    const was = x[0][0]
    x = plus(mul(real.F, x), times(real.G, u + s.d))
    // Between two ticks the copy hears the place halfway.
    e = plus(mul(copy.F, e), mul(copy.G, [[u], [(was + x[0][0]) / 2 + err]]))
  }
  const size = Math.max(Math.abs(s.off), 0.5) * 0.1, late = run.findLastIndex((q) => Math.abs(q.ep - q.p) > size)
  const tail = run.slice(Math.floor(run.length / 2)), rms = (f: (q: (typeof run)[0]) => number) => Math.sqrt(tail.reduce((a, q) => a + f(q) ** 2, 0) / tail.length)
  return {
    ...s, run, L, settle: late < run.length - 1 ? run[late + 1].t : Infinity,
    /** How much the speed estimate is off in the second half, in m/s. */
    shake: rms((q) => q.ev - q.v), miss: Math.abs(run.at(-1)!.ep - run.at(-1)!.p), found: tail.reduce((a, q) => a + q.ed, 0) / tail.length, end: run.at(-1)!.p,
    work: rms((q) => q.u - tail.reduce((a, o) => a + o.u, 0) / tail.length),
  }
}
export function ghostSolved(p: GhostSetup, set: Set, seed = p.seed) {
  const g = p.goal
  if (!g) return false
  const r = ghostAt(p, set, seed)
  return within(r.settle, g.settle) && within(r.shake, g.shake) && within(r.miss, g.miss) && within(r.found, g.found) && within(r.end, g.end) && within(r.w, g.w) && within(r.work, g.work) && Object.entries(g.set ?? {}).every(([k, w]) => within(set[k], w))
}
export const ghostGoal = (p: GhostSetup): Verdict => judge(ghostSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => ghostSolved(p, set)))

/* States as boxes between the order and the sensor. Each has a wire in and a wire out, or not. */
export interface PartsSetup {
  states: { name: string; pole: number; in: boolean; out: boolean; /** Wires that can't be changed. */ fixed?: ('in' | 'out')[] }[]
  goal?: { text: string; /** Names of the states that show from outside. */ shows?: string[]; reached?: string[]; seen?: string[] }
}
export type Wires = { in: boolean; out: boolean }[]
export const partOf = (w: Wires[0]) => (w.in ? (w.out ? 'reached and seen' : 'reached, not seen') : w.out ? 'seen, not reached' : 'neither')
export function partsSolved(p: PartsSetup, w: Wires) {
  const g = p.goal, same = (want: string[] | undefined, ok: (i: number) => boolean) => !want || p.states.every((s, i) => want.includes(s.name) === ok(i))
  return !!g && same(g.shows, (i) => w[i].in && w[i].out) && same(g.reached, (i) => w[i].in) && same(g.seen, (i) => w[i].out)
}
export const partsStart = (p: PartsSetup): Wires => p.states.map((s) => ({ in: s.in, out: s.out }))
export const partsGoal = (p: PartsSetup): Verdict => judge(partsSolved(p, partsStart(p)), () => {
  const free = p.states.flatMap((s, i) => (['in', 'out'] as const).filter((k) => !s.fixed?.includes(k)).map((k) => ({ i, k })))
  return Array.from({ length: 2 ** free.length }, (_, bits) => { const w = partsStart(p); free.forEach((f, b) => { w[f.i] = { ...w[f.i], [f.k]: !!((bits >> b) & 1) } }); return w }).some((w) => partsSolved(p, w))
})

/* A planned path, and the orders that can be read off it. */
export interface LaneSetup {
  /** side: a step to the side at steady speed. along: from rest to rest. */
  mode: 'side' | 'along'
  /** T: seconds. go: metres to the side, or along. v: speed. order: 3 or 5 (how smooth the plan is). */
  set?: Set
  sliders: Range[]
  /** The limit in degrees a second (side) or in newtons (along). */
  limit: number
  goal?: Goal<'most' | 'T' | 'jump' | 'go'>
}
const LANE = { T: 10, go: 10, v: 1, order: 3 }
/** A path from 0 to 1 that starts and ends at rest (3), and without a jump of the acceleration (5): value, slope, bend, all for s from 0 to 1. */
export const ease = (order: number, s: number): [number, number, number] =>
  order > 4 ? [s ** 3 * (10 - 15 * s + 6 * s * s), 30 * s * s * (1 - s) ** 2, 60 * s * (1 - s) * (1 - 2 * s)] : [s * s * (3 - 2 * s), 6 * s * (1 - s), 6 - 12 * s]
export function laneAt(p: LaneSetup, vals: Set) {
  const s = { ...LANE, ...p.set, ...vals }, n = 200, deg = 180 / Math.PI
  const run = Array.from({ length: n + 1 }, (_, i) => {
    const q = i / n, [a, b, c] = ease(s.order, q), t = q * s.T
    const place = s.go * a, speed = (s.go * b) / s.T, bend = (s.go * c) / s.T ** 2
    if (p.mode === 'along') return { t, x: place, y: 0, turn: 0, speed, order: 50 * bend + 25 * speed }
    // The boat points where it goes: heading from the two speeds, turn rate from their change.
    const turn = Math.atan2(speed, s.v)
    return { t, x: s.v * t, y: place, turn: turn * deg, speed: Math.hypot(speed, s.v), order: ((s.v * bend) / (s.v ** 2 + speed ** 2)) * deg }
  })
  return { ...s, run, most: Math.max(...run.map((r) => Math.abs(r.order))), jump: Math.abs(run[0].order), top: Math.max(...run.map((r) => (p.mode === 'along' ? r.speed : Math.abs(r.turn)))) }
}
export function laneSolved(p: LaneSetup, set: Set) {
  const g = p.goal
  if (!g) return false
  const r = laneAt(p, set)
  return within(r.most, g.most) && within(r.T, g.T) && within(r.jump, g.jump) && within(r.go, g.go)
}
export const laneGoal = (p: LaneSetup): Verdict => judge(laneSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => laneSolved(p, set)))
