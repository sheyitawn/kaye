/* Live plots for the robotics unit on nonlinear fusion. */
import { RAD } from './bends'
import { seeded } from './filters'
import { predict, update, type Gauss } from './kalman'
import { bell } from './longrun'
import type { PlotModel, Pt } from './plotModels'

const across = (a: number, b: number, f: (x: number) => number, n = 200) => Array.from({ length: n + 1 }, (_, i): Pt => { const x = a + ((b - a) * i) / n; return [x, f(x)] })

/** Two cameras and a first guess: the belief about the distance, its top, its average, and where the ruler lands after n rounds. */
const stereo: PlotModel = (input) => {
  const p = { m: 20, s: 4, c: 60, r: 0.4, z: 2.4, n: 1, from: 5, to: 45, ...input }
  const bill = (x: number) => (x - p.m) ** 2 / (2 * p.s ** 2) + (p.z - p.c / x) ** 2 / (2 * p.r ** 2)
  const xs = across(p.from, p.to, bill, 2000), low = Math.min(...xs.map((q) => q[1]))
  const raw = xs.map(([x, y]): Pt => [x, Math.exp(low - y)]), area = (raw.reduce((a, q) => a + q[1], 0) * (p.to - p.from)) / 2000
  const line = raw.map(([x, y]): Pt => [x, y / area])
  const mean = raw.reduce((a, q) => a + q[0] * q[1], 0) / raw.reduce((a, q) => a + q[1], 0), top = xs.reduce((b, q) => (q[1] < b[1] ? q : b))[0]
  const spread = Math.sqrt(raw.reduce((a, q) => a + (q[0] - mean) ** 2 * q[1], 0) / raw.reduce((a, q) => a + q[1], 0))
  let x = p.m, P = p.s ** 2
  for (let i = 0; i < p.n; i++) { const H = -p.c / x ** 2, S = H * H * p.s ** 2 + p.r ** 2, K = (p.s ** 2 * H) / S; const next = p.m + K * (p.z - p.c / x - H * (p.m - x)); P = (1 - K * H) * p.s ** 2; x = next }
  const at = (v: number) => Math.exp(low - bill(v)) / area
  return { line, dot: [x, at(x)], refs: [{ label: 'filter', points: across(p.from, p.to, (v) => Math.exp(-((v - x) ** 2) / (2 * P)) / Math.sqrt(2 * Math.PI * P)) }], out: { x, top, mean, spread, sd: Math.sqrt(P), miss: Math.abs(x - top), lean: mean - top, n: p.n } }
}
/** The bill of the same guess and reading, and the parabola the ruler puts in its place at the present spot. */
const valley: PlotModel = (input) => {
  const p = { m: 20, s: 4, c: 60, r: 0.4, z: 2.4, at: 20, from: 5, to: 45, ...input }
  const bill = (x: number) => (x - p.m) ** 2 / (2 * p.s ** 2) + (p.z - p.c / x) ** 2 / (2 * p.r ** 2)
  const flat = (x: number) => (x - p.m) ** 2 / (2 * p.s ** 2) + (p.z - p.c / p.at + (p.c / p.at ** 2) * (x - p.at)) ** 2 / (2 * p.r ** 2)
  const H = -p.c / p.at ** 2, K = (p.s ** 2 * H) / (H * H * p.s ** 2 + p.r ** 2), next = p.m + K * (p.z - p.c / p.at - H * (p.m - p.at))
  const low = across(p.from, p.to, bill, 1000).reduce((b, q) => (q[1] < b[1] ? q : b))
  return { line: across(p.from, p.to, bill), dot: [p.at, bill(p.at)], refs: [{ label: 'with the ruler', points: across(p.from, p.to, flat) }, { label: 'its lowest point', points: [[next, 0], [next, 3.6]] }], out: { at: p.at, next, step: Math.abs(next - p.at), low: low[0], bill: bill(p.at) } }
}
/** An inertial sensor alone: how far off the place is after t seconds, from a wrong level, an accelerometer bias and a gyro bias. */
const strap: PlotModel = (input) => {
  const p = { tilt: 0, acc: 0, gyro: 0, t: 30, to: 60, ...input }
  const g = 9.81, off = (t: number) => (Math.abs(p.acc) / 1000) * g * t * t / 2 + (g * p.tilt * RAD * t * t) / 2 + (g * (p.gyro / 3600) * RAD * t ** 3) / 6
  return { line: across(0, p.to, off), dot: [p.t, off(p.t)], out: { off: off(p.t), t: p.t, tiltpart: (g * p.tilt * RAD * p.t ** 2) / 2, accpart: ((p.acc / 1000) * g * p.t ** 2) / 2, gyropart: (g * (p.gyro / 3600) * RAD * p.t ** 3) / 6 } }
}
/** Two unknowns that push the reading: one keeps its direction, one goes with the bow. How much of the first can the second explain, if the boat turns by `turn` degrees at half-time? */
const prints: PlotModel = (input) => {
  const p = { turn: 0, half: 30, c: 0.4, ...input }
  // The place north of the start, minus what the log says. A current pushes north all the time. A log that reads too little pushes along the bow.
  const T = 2 * p.half, bow = (t: number): Pt => [Math.min(t, p.half) + Math.max(0, t - p.half) * Math.cos(p.turn * RAD), Math.max(0, t - p.half) * Math.sin(p.turn * RAD)]
  const ts = Array.from({ length: 61 }, (_, i) => (i * T) / 60)
  const aa = ts.reduce((a, t) => a + t * t, 0), ab = ts.reduce((a, t) => a + t * bow(t)[0], 0), bb = ts.reduce((a, t) => a + bow(t)[0] ** 2 + bow(t)[1] ** 2, 0)
  const k = (p.c * ab) / bb, left = Math.sqrt(Math.max(0, 1 - (ab * ab) / (aa * bb)))
  return { line: ts.map((t): Pt => [t, p.c * t]), second: ts.map((t): Pt => [t, k * bow(t)[0]]), out: { turn: p.turn, left: 100 * left, same: 100 * (1 - left), end: p.c * T, fit: k } }
}
/** What a reading costs, and what its pull is worth, if it is u spreads off: squares, Cauchy, Geman-McClure. */
const loud: PlotModel = (input) => {
  const p = { u: 2, kind: 1, to: 8, show: 0, ...input }
  const cost = [(u: number) => (u * u) / 2, (u: number) => Math.log(1 + u * u) / 2, (u: number) => (0.5 * u * u) / (1 + u * u)]
  const worth = [() => 1, (u: number) => 1 / (1 + u * u), (u: number) => 1 / (1 + u * u) ** 2]
  const f = p.show ? worth : cost, k = Math.round(p.kind)
  return { line: across(0, p.to, f[k]), dot: [p.u, f[k](p.u)], refs: k ? [{ label: 'squares', points: across(0, p.to, f[0]) }] : [], out: { u: p.u, cost: cost[k](p.u), worth: worth[k](p.u), pull: p.u * worth[k](p.u), square: cost[0](p.u), wide: 1 / Math.sqrt(worth[k](p.u)) } }
}
/** How many tries until a pick of n good ones is as good as certain. */
const tries: PlotModel = (input) => {
  const p = { n: 2, good: 60, sure: 99, ...input }
  const need = (g: number) => Math.log(1 - p.sure / 100) / Math.log(1 - (g / 100) ** p.n)
  return { line: across(20, 95, need), dot: [p.good, need(p.good)], out: { need: Math.ceil(need(p.good) - 1e-9), all: 100 * (p.good / 100) ** p.n, n: p.n, good: p.good, sure: p.sure } }
}
/** What a filter of each kind costs in one tick, for a state of n numbers: a whole grid, a swarm, and a bell. In thousands of small sums, as powers of ten. */
const bills: PlotModel = (input) => {
  const p = { n: 3, cells: 40, each: 6, ...input }
  const lg = Math.log10, grid = (n: number) => n * lg(p.cells) + lg(p.cells) , swarm = (n: number) => n * lg(p.each) + lg(20 * n), kal = (n: number) => lg(10 * n ** 3 + 20)
  const line = (f: (n: number) => number) => Array.from({ length: 12 }, (_, i): Pt => [i + 1, f(i + 1)])
  return { line: line(kal), dot: [p.n, swarm(p.n)], refs: [{ label: 'grid', points: line(grid) }, { label: 'swarm', points: line(swarm) }], out: { n: p.n, grid: grid(p.n), swarm: swarm(p.n), bell: kal(p.n), guesses: p.each ** p.n } }
}
/** Two antennas a distance apart: how far a sideways error of a few millimetres turns the heading. */
const twin: PlotModel = (input) => {
  const p = { mm: 5, apart: 1, to: 3, ...input }
  const at = (d: number) => Math.atan((p.mm * Math.SQRT2) / 1000 / d) / RAD
  return { line: across(0.15, p.to, at), dot: [p.apart, at(p.apart)], out: { deg: at(p.apart), apart: p.apart, aside: 1000 * Math.tan(at(p.apart) * RAD) } }
}
/** Proposal and target: guesses are drawn from one bell and weighed with the ratio of two. */
const ratio: PlotModel = (input) => {
  const p = { gm: 0, gs: 2, fm: 1.5, fs: 1, x: 0, from: -6, to: 8, ...input }
  const d = (x: number, m: number, s: number) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI))
  const w = (x: number) => d(x, p.fm, p.fs) / d(x, p.gm, p.gs)
  const grid = across(p.from - 20, p.to + 20, (x) => d(x, p.fm, p.fs) ** 2 / d(x, p.gm, p.gs), 4000)
  // Share of the guesses that still counts: 1 over the average squared weight.
  const eff = 1 / ((grid.reduce((a, q) => a + (Number.isFinite(q[1]) ? q[1] : 1e6), 0) * (p.to - p.from + 40)) / 4000)
  return { line: across(p.from, p.to, (x) => d(x, p.fm, p.fs)), dot: [p.x, d(p.x, p.fm, p.fs)], refs: [{ label: 'drawn from', points: across(p.from, p.to, (x) => d(x, p.gm, p.gs)) }], out: { x: p.x, w: w(p.x), f: d(p.x, p.fm, p.fs), g: d(p.x, p.gm, p.gs), eff: 100 * eff } }
}
/** The noise of a sensor, read from the last few surprises. The true noise jumps up after 80 ticks and back after 140. */
const trail: PlotModel = (input) => {
  const p = { last: 10, pred: 1, less: 1, seed: 7, to: 200, ...input }
  const dice = seeded(p.seed), real = (t: number) => (t > 80 && t <= 140 ? 3 : 1)
  const y = Array.from({ length: p.to + 1 }, (_, t) => bell(dice) * Math.hypot(p.pred, real(t)))
  const est = y.map((_, t) => { const w = y.slice(Math.max(0, t - p.last), t); return Math.sqrt(Math.max(0, w.reduce((a, v) => a + v * v, 0) / Math.max(1, w.length) - (p.less ? p.pred ** 2 : 0))) })
  const calm = est.slice(p.last + 1, 81), late = est.findIndex((v, t) => t > 80 && v >= 2)
  return { line: est.map((v, t): Pt => [t, v]).slice(5), refs: [{ label: 'true noise', points: [[0, 1], [80, 1], [80, 3], [140, 3], [140, 1], [p.to, 1]] }], out: { wobble: 100 * Math.sqrt(calm.reduce((a, v) => a + (v - 1) ** 2, 0) / calm.length), late: late < 0 ? p.to : late - 80, calm: calm.reduce((a, v) => a + v, 0) / calm.length } }
}
/** A box that feels acceleration, with satellites now and then. Only the error is followed: it doesn't matter where the boat goes. bias in thousandths of g, every: seconds between fixes, gap: seconds without any from the 60th on, learn: the bias is part of the filter, noise of a fix in metres. */
const aided: PlotModel = (input) => {
  const p = { bias: 2, every: 1, gap: 30, learn: 1, sat: 1.5, feel: 0.05, seed: 4, to: 120, ...input }
  const dice = seeded(p.seed), dt = 0.1, b = (p.bias / 1000) * 9.81, A = [[1, dt, dt * dt / 2], [0, 1, dt], [0, 0, 1]]
  const step = ([x, v]: number[], a: number) => [x + v * dt + (a * dt * dt) / 2, v + a * dt]
  let free = [0, 0], box = [0, 0], guess = 0, now: Gauss = { x: [[0], [0], [0]], P: [[4, 0, 0], [0, 0.04, 0], [0, 0, p.learn ? 0.0025 : 0]] }
  const Q = [[0, 0, 0], [0, (p.feel * dt) ** 2, 0], [0, 0, 0]], line: Pt[] = [], raw: Pt[] = []
  let [worst, late] = [0, 0]
  for (let i = 1; i <= p.to / dt; i++) {
    const t = i * dt, feels = b + p.feel * bell(dice), sat = p.sat * bell(dice)
    free = step(free, feels)
    box = step(box, feels - guess)
    now = predict(now, A, Q)
    if (i % Math.round(p.every / dt) === 0 && !(t > 60 && t < 60 + p.gap)) {
      // The box minus the fix is a reading of the box's own error. Then the error is taken off, and the filter starts from zero again.
      now = update({ x: [[0], [0], [0]], P: now.P }, [[1, 0, 0]], [[p.sat ** 2]], [[box[0] - sat]])
      box = [box[0] - now.x[0][0], box[1] - now.x[1][0]]
      guess += p.learn ? now.x[2][0] : 0
    }
    if (t >= 60 && t <= 60 + p.gap) worst = Math.max(worst, Math.abs(box[0]))
    if (t > 40 && t < 60) late = Math.max(late, Math.abs(box[0]))
    line.push([t, Math.abs(box[0])]); raw.push([t, Math.abs(free[0])])
  }
  return { line, refs: [{ label: 'box alone', points: raw }], out: { worst, late, guess: (guess / 9.81) * 1000, alone: raw.at(-1)![1], gap: p.gap } }
}
export const BEND_MODELS = { stereo, valley, strap, prints, loud, tries, bills, twin, ratio, trail, aided }
