/* Live plots for the robotics unit on the rules of the road. Metres, seconds, degrees. */
import { bell } from './longrun'
import type { PlotModel, Pt } from './plotModels'
import { seeded } from './filters'

const RAD = Math.PI / 180
const flat = (label: string, a: number, b: number, y: number, more: { near?: number; below?: boolean } = {}) => ({ label, points: [[a, y], ...(more.near === undefined ? [] : [[more.near, y]]), [b, y]] as Pt[], ...more })
const across = (a: number, b: number, f: (x: number) => number, n = 200) => Array.from({ length: n + 1 }, (_, i): Pt => { const x = a + ((b - a) * i) / n; return [x, f(x)] })

/** How far she runs until she stands: thinking first, then drag alone or drag and motors astern. */
const halting: PlotModel = (input) => {
  const p = { m: 55, d: 25, F: 36, think: 1, v: 1.5, top: 3, ...input }, k = p.m / p.d
  const stop = (F: number) => (v: number) => p.think * v + (F > 0 ? k * (v - (F / p.d) * Math.log(1 + (p.d * v) / F)) : k * v), f = stop(p.F)
  return { line: across(0, p.top, f), refs: [{ label: 'only letting go', points: across(0, p.top, stop(0)) }], dot: [p.v, f(p.v)], out: { stop: f(p.v), coast: stop(0)(p.v), think: p.think * p.v, v: p.v } }
}
/** How many pixels wide something is in the picture, by distance. */
const pixels: PlotModel = (input) => {
  const p = { w: 5, f: 960, need: 10, r: 200, V: 9.5, ...input }, px = (r: number) => (p.w * p.f) / r, far = (p.w * p.f) / p.need
  return { line: across(20, 600, px), refs: [flat('what the detector needs', 20, 600, p.need)], dot: [p.r, px(p.r)], out: { px: px(p.r), far, secs: far / p.V, r: p.r } }
}
/** How far away you must notice her, to get out of her way in time. */
const seeing: PlotModel = (input) => {
  const p = { U: 1.5, D: 30, think: 5, turn: 3, V: 8, cam: 240, ...input }, secs = p.think + p.turn + p.D / p.U, need = (V: number) => (V + p.U) * secs
  return { line: across(0, 15, need), refs: [flat('how far the camera sees', 0, 15, p.cam)], dot: [p.V, need(p.V)], out: { need: need(p.V), secs, spare: p.cam - need(p.V), most: p.cam / secs - p.U } }
}
/** How far her bearing has turned after t seconds, if she'll pass at D metres. They near each other at V, T seconds before the closest point. */
const steady: PlotModel = (input) => {
  const p = { D: 30, V: 9, T: 60, t: 30, ...input }, turn = (D: number) => (t: number) => (Math.atan2(D, p.V * (p.T - t)) - Math.atan2(D, p.V * p.T)) / RAD, f = turn(p.D)
  return { line: across(0, p.T, f), dot: [p.t, f(p.t)], out: { turned: f(p.t), left: p.V * (p.T - p.t), rate: (p.D * p.V) / ((p.V * (p.T - p.t)) ** 2 + p.D ** 2) / RAD, D: p.D, t: p.t } }
}
const gone = (left: number, turn: number, p: { U: number; V: number; hc: number; slow: number }) => {
  // Both would meet in `left` seconds; she keeps on, you change at once.
  const [e, n] = [-p.V * Math.sin(p.hc * RAD) * left, p.U * left - p.V * Math.cos(p.hc * RAD) * left], u = p.U * p.slow, x = p.V * Math.sin(p.hc * RAD) - u * Math.sin(turn * RAD), y = p.V * Math.cos(p.hc * RAD) - u * Math.cos(turn * RAD), t = Math.max(0, -(e * x + n * y) / (x * x + y * y || 1))
  return Math.hypot(e + x * t, n + y * t)
}
/** On a collision course: how far you pass if you turn by so much, so many seconds before. */
const turnaway: PlotModel = (input) => {
  const p = { U: 1.5, V: 5, hc: 270, slow: 1, left: 40, turn: 10, safe: 30, ...input }, f = (left: number) => (a: number) => gone(left, a, p)
  return { line: across(0, 120, f(p.left)), refs: [flat('safe', 0, 120, p.safe)], dot: [p.turn, f(p.left)(p.turn)], out: { d: f(p.left)(p.turn), turn: p.turn, left: p.left, per: f(p.left)(p.turn) / p.left } }
}
/** The same, but you only change your speed. */
const slowaway: PlotModel = (input) => {
  const p = { U: 1.5, V: 5, hc: 270, left: 40, part: 100, safe: 30, ...input }, f = (left: number) => (s: number) => gone(left, 0, { ...p, slow: s / 100 })
  return { line: across(0, 100, f(p.left)), refs: [flat('safe', 0, 100, p.safe)], dot: [p.part, f(p.left)(p.part)], out: { d: f(p.left)(p.part), part: p.part, turn: gone(p.left, 60, { ...p, slow: 1 }) } }
}
/** Your course as another vessel measures it. A turn in one go, or in many small parts. When does she notice? */
const notice: PlotModel = (input) => {
  const p = { turn: 30, parts: 1, gap: 8, noise: 5, sure: 15, T: 80, seed: 4, ...input }, dice = seeded(p.seed), start = 10, real = (t: number) => (t < start ? 0 : (p.turn / p.parts) * Math.min(p.parts, Math.floor((t - start) / p.gap) + 1)), dots = Array.from({ length: p.T + 1 }, (_, t): Pt => [t, real(t) + p.noise * bell(dice)])
  // She believes it once the mean of her last five readings is off by `sure`.
  const at = dots.find((_, i) => i >= 5 && dots.slice(i - 4, i + 1).reduce((s, d) => s + d[1], 0) / 5 >= p.sure)?.[0]
  return { line: across(0, p.T, real, 800), refs: [flat('she believes it from here', 0, p.T, p.sure, { near: 27, below: false })], dots, dot: at === undefined ? undefined : [at, p.sure], out: { sees: at === undefined ? 999 : at - start, step: p.turn / p.parts } }
}
/** Straight across a lane in a current that runs along it: minutes in the lane, by how far the nose points into the current. */
const lanecross: PlotModel = (input) => {
  const p = { W: 900, U: 1.5, Vc: 0.5, h: 0, ...input }, f = (h: number) => p.W / (p.U * Math.cos(h * RAD)) / 60, side = p.Vc - p.U * Math.sin(p.h * RAD), T = f(p.h)
  return { line: across(-60, 60, f), dot: [p.h, T], out: { min: T, drift: side * T * 60, track: (Math.atan2(side, p.U * Math.cos(p.h * RAD))) / RAD, more: T - f(0) } }
}
/** How close will she pass, if you don't know her course exactly? `D`: best guess, `sig`: course error in degrees, `left`: seconds to go. */
const hazy: PlotModel = (input) => {
  const p = { D: 45, V: 8, left: 60, sig: 5, safe: 30, ...input }, s = Math.max(1e-6, p.V * p.left * p.sig * RAD), pdf = (x: number) => Math.exp(-(((x - p.D) / s) ** 2) / 2) / (s * Math.sqrt(2 * Math.PI)), Phi = (z: number) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), q = 0.3989422804 * Math.exp((-z * z) / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - q : q }, high = pdf(p.D)
  const risk = Phi((p.safe - p.D) / s) - Phi((-p.safe - p.D) / s)
  return { line: across(-200, 200, (x) => (100 * pdf(x))), refs: [{ label: 'too close up to here', points: [[p.safe, 0], [p.safe, 100 * high]] }, { label: 'and on the other side', points: [[-p.safe, 0], [-p.safe, 100 * high]] }], out: { risk: 100 * risk, sd: s, D: p.D } }
}
/** The closest distance as the filter reports it each second, and a rule that switches on below one line and off above another. */
const flipflop: PlotModel = (input) => {
  const p = { on: 30, gap: 0, noise: 4, T: 60, D: 31, seed: 6, ...input }, dice = seeded(p.seed), off = p.on + p.gap, line = Array.from({ length: p.T + 1 }, (_, t): Pt => [t, p.D + p.noise * bell(dice)])
  let state = false, flips = 0
  const act: Pt[] = []
  for (const [t, d] of line) { const next: boolean = state ? d < off : d < p.on; if (next !== state) flips++; state = next; act.push([t, state ? 1 : 0]) }
  return { line, refs: [flat(p.gap ? 'on' : 'on and off', 0, p.T, p.on, { near: 6, below: true }), ...(p.gap ? [flat('off', 0, p.T, off, { near: 6 })] : [])], second: act, out: { flips, gap: p.gap } }
}
/** So many tests without a single failure: how bad may it still be? */
const clean: PlotModel = (input) => {
  const p = { n: 50, ...input }, f = (n: number) => 100 * (1 - 0.05 ** (1 / n))
  return { line: across(5, 1000, f, 400), dot: [p.n, f(p.n)], out: { worst: f(p.n), one: 100 / f(p.n), rule: 300 / p.n, n: p.n } }
}
export const ROAD_MODELS = { halting, pixels, seeing, steady, turnaway, slowaway, notice, lanecross, hazy, flipflop, clean } as const
