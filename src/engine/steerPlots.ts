/* Live plots for the robotics unit on state feedback and observers. */
import { seeded } from './filters'
import { bell } from './longrun'
import { mul, type Matrix } from './matrix'
import type { PlotModel, Pt } from './plotModels'
import { backwards, calmest, diag, fromPoles, lqr, MACHINES, pair, place, plus, poles, ticked, times, watch, wishGain } from './steer'
import { ease, marks } from './steerPics'

const flat = (label: string, a: number, b: number, y: number) => ({ label, points: [[a, y], [b, y]] as Pt[] })
const across = (a: number, b: number, f: (x: number) => number, n = 200) => Array.from({ length: n + 1 }, (_, i): Pt => { const x = a + ((b - a) * i) / n; return [x, f(x)] })
const clip = (v: number, most: number) => Math.max(-most, Math.min(most, v))
const { boat, heading, glider } = MACHINES

/** Moves a machine on in small steps. `order` sees the state and the time; `push` is what the world adds to the order. */
function walk(A: Matrix, B: Matrix, x0: number[], T: number, order: (x: number[], t: number, h: number) => number, push: (t: number) => number = () => 0, steps = 800) {
  const h = T / steps, { F, G } = ticked(A, B, h)
  let x = x0
  const run: { t: number; x: number[]; u: number }[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i * h, u = order(x, t, h)
    run.push({ t, x, u })
    x = F.map((r, k) => r.reduce((s, v, j) => s + v * x[j], 0) + G[k][0] * (u + push(t)))
  }
  return run
}
const col = (run: { t: number; x: number[] }[], i: number) => run.map((r): Pt => [r.t, r.x[i]])
const orders = (run: { t: number; u: number }[]) => run.map((r): Pt => [r.t, r.u])
const biggest = (l: Pt[]) => Math.max(...l.map((q) => Math.abs(q[1])))

/** The boat with gains set by hand: order = kf·wish − k1·place − k2·speed. tie 1: kf goes with k1. `real`: thrust that arrives, in percent. d: a steady push in N. */
const byhand: PlotModel = (input) => {
  const p = { k1: 20, k2: 0, kf: 20, tie: 0, wish: 1, real: 100, d: 0, T: 12, ...input }
  if (p.tie) p.kf = p.k1
  const run = walk(boat.A, times(boat.B, p.real / 100), [0, 0], p.T, (x) => p.kf * p.wish - p.k1 * x[0] - p.k2 * x[1], () => p.d / (p.real / 100))
  const line = col(run, 0), m = marks(line, p.wish)
  const [a1, a2] = [0.5 + 0.02 * p.k2, 0.02 * p.k1], w0 = Math.sqrt(Math.max(0, a2))
  // Where it comes to rest, not where the chart happens to stop: a slow boat may still be passing the wish.
  const rest = p.k1 > 0 ? (p.kf * p.wish + (100 * p.d) / p.real) / p.k1 : line.at(-1)![1]
  return { line, second: orders(run), refs: [flat('wish', 0, p.T, p.wish)], out: { a1, a2, w0, z: w0 ? a1 / (2 * w0) : 9, over: m.over, settle: m.settle, end: line.at(-1)![1], off: Math.abs(rest - p.wish), most: biggest(orders(run)), k1: p.k1, k2: p.k2, kf: p.kf } }
}
/** Holding a speed with the gain k. The gain for the wish was worked out for a clean hull; the real drag is `drag` percent of that. */
const calib: PlotModel = (input) => {
  const p = { k: 0, drag: 100, wish: 1, T: 10, ...input }
  const kf = 25 + p.k, run = walk([[(-0.5 * p.drag) / 100]], [[0.02]], [0], p.T, (x) => kf * p.wish - p.k * x[0])
  const line = col(run, 0), end = (0.02 * kf * p.wish) / ((0.5 * p.drag) / 100 + 0.02 * p.k)
  return { line, second: orders(run), refs: [flat('wish', 0, p.T, p.wish)], out: { end, off: (Math.abs(end - p.wish) / p.wish) * 100, most: biggest(orders(run)), kf, k: p.k, drag: p.drag } }
}
/** Holding a place against a steady current: state feedback alone, and with an integral of the error. ki by a third pole at −a. */
const carry: PlotModel = (input) => {
  const p = { a: 0, d: 10, w: 1, z: 0.8, wish: 2, real: 100, T: 20, td: 8, ...input }
  const A = [[0, 1, 0], [0, -0.5, 0], [1, 0, 0]], B = [[0], [0.02], [0]]
  const pairOnly = place(boat.A, boat.B, fromPoles(pair(p.w, p.z)))
  const K = p.a > 0 ? place(A, B, fromPoles([...pair(p.w, p.z), [-p.a, 0]])) : [...pairOnly, 0]
  // The wish joins in through the gain on the place: only the pair decides how the step begins.
  const kf = p.a > 0 ? K[2] / p.a : K[0]
  const h = p.T / 800, { F, G } = ticked(A, times(B, p.real / 100), h)
  let x = [0, 0, 0]
  const line: Pt[] = [], second: Pt[] = []
  for (let i = 0; i <= 800; i++) {
    const t = i * h, u = kf * p.wish - K.reduce((s, k, j) => s + k * x[j], 0)
    line.push([t, x[0]]); second.push([t, u])
    x = F.map((r, k) => r.reduce((s, v, j) => s + v * x[j], 0) + G[k][0] * (u + (t >= p.td ? p.d / (p.real / 100) : 0)) - (k === 2 ? h * p.wish : 0))
  }
  const end = line.at(-1)![1], late = line.filter((q) => q[0] > p.td), back = late.findLastIndex((q) => Math.abs(q[1] - p.wish) > 0.05)
  return { line, second, refs: [flat('wish', 0, p.T, p.wish)], out: { a: p.a, ki: K[2], k1: K[0], k2: K[1], end, off: Math.abs(end - p.wish), over: marks(line.filter((q) => q[0] <= p.td), p.wish).over, worst: Math.max(...late.map((q) => Math.abs(q[1] - p.wish))), back: back < late.length - 1 ? late[back + 1][0] - p.td : Infinity } }
}
/** One number x′ = ax + bu, order −kx: what the error costs, what the push costs, and the sum, for each gain k. */
const cheap: PlotModel = (input) => {
  const p = { a: 0, b: 1, q: 1, r: 1, k: 2, to: 6, ...input }
  const speed = (k: number) => p.b * k - p.a, low = Math.max(0, p.a / p.b) + 1e-6
  const error = (k: number) => p.q / (2 * speed(k)), work = (k: number) => (p.r * k * k) / (2 * speed(k))
  const best = (p.a + Math.sqrt(p.a ** 2 + (p.b ** 2 * p.q) / p.r)) / p.b, sum = (k: number) => (speed(k) > 0 ? error(k) + work(k) : Infinity)
  const from = low + p.to / 100
  return { line: across(from, p.to, sum), dot: [p.k, sum(p.k)], refs: [{ label: 'error', points: across(from, p.to, error) }, { label: 'push', points: across(from, p.to, work) }], out: { k: p.k, sum: sum(p.k), error: error(p.k), work: work(p.k), best, least: sum(best), over: (sum(p.k) / sum(best) - 1) * 100, pole: -speed(p.k), S: best * p.r / p.b } }
}
/** The best gain of the same one-number machine when the job ends at T: worked out backwards from the end. */
const deadline: PlotModel = (input) => {
  const p = { a: 0, b: 1, q: 1, r: 1, qf: 0, T: 5, t: 0, ...input }
  const n = 1000, h = p.T / n
  let S = p.qf
  const line: Pt[] = [[p.T, (S * p.b) / p.r]]
  const back = (s: number) => 2 * p.a * s - (p.b * s) ** 2 / p.r + p.q
  for (let i = 1; i <= n; i++) { const a = back(S), b = back(S + (h / 2) * a), c = back(S + (h / 2) * b), d = back(S + h * c); S += (h / 6) * (a + 2 * b + 2 * c + d); line.unshift([p.T - i * h, (S * p.b) / p.r]) }
  const ever = (p.a + Math.sqrt(p.a ** 2 + (p.b ** 2 * p.q) / p.r)) / p.b
  const now = line[Math.min(n, Math.round(p.t / h))]
  return { line, dot: now, refs: [flat('for ever', 0, p.T, ever)], out: { now: now[1], first: line[0][1], last: line[n][1], ever, t: p.t, cost: S } }
}
/** The best gains of a machine from the largest place error, speed and push you would accept. which 0: boat, 1: heading (degrees). */
const prices: PlotModel = (input) => {
  const p = { which: 0, e: 1, v: 1, u: 50, wish: 2, T: 12, ...input }
  const { A, B, C } = p.which ? heading : boat
  const { K } = lqr(A, B, diag([1 / p.e ** 2, 1 / p.v ** 2]), [[1 / p.u ** 2]]), kf = wishGain(A, B, C, K)
  const run = walk(A, B, [0, 0], p.T, (x) => kf * p.wish - K[0][0] * x[0] - K[0][1] * x[1])
  const line = col(run, 0), m = marks(line, p.wish), [[re, im]] = poles(plus(A, mul(B, K), -1))
  return { line, second: orders(run), refs: [flat('wish', 0, p.T, p.wish)], out: { k1: K[0][0], k2: K[0][1], most: biggest(orders(run)), over: m.over, settle: m.settle, rise: m.rise, z: im ? -re / Math.hypot(re, im) : 1, w0: Math.hypot(re, im), top: biggest(col(run, 1)) } }
}
/** Every best gain is a point on one curve: how much error is left against how much push it takes. The price of the push is 10^rho. */
const frontier: PlotModel = (input) => {
  const p = { rho: 0, k1: 0, k2: 0, own: 0, ...input }
  const share = (K: number[]) => {
    // The two halves of the cost for a start one metre off: solved from the closed loop's own balance.
    const Ac = plus(glider.A, mul(glider.B, [K]), -1), left = (Q: Matrix) => { const [a, b] = [-Ac[1][0], -Ac[1][1]]; const s12 = Q[0][0] / (2 * a), s22 = (Q[1][1] + 2 * s12) / (2 * b); return b * s12 + a * s22 - Q[0][1] }
    return [left([[1, 0], [0, 0]]), left(mul(K.map((k) => [k]), [K]))]
  }
  const best = (lg: number): Pt => { const k = lqr(glider.A, glider.B, diag([1, 0]), [[10 ** lg]]).K[0], [e, w] = share(k); return [w, e] }
  const line = Array.from({ length: 61 }, (_, i) => best(3 - i * 0.1)).filter((q) => q[0] <= 3.05)
  const K = p.own ? [p.k1, p.k2] : lqr(glider.A, glider.B, diag([1, 0]), [[10 ** p.rho]]).K[0], [e, w] = share(K)
  // The least error for the same push, read off the curve.
  const at = line.findIndex((q) => q[0] >= w), least = at > 0 ? line[at - 1][1] + ((line[at][1] - line[at - 1][1]) * (w - line[at - 1][0])) / (line[at][0] - line[at - 1][0]) : line[0][1]
  return { line, dot: [w, e], out: { error: e, work: w, rho: p.rho, k1: K[0], k2: K[1], waste: Math.max(0, (e / least - 1) * 100) } }
}
/** What a sensor wrote down (dots), and what the model would have shown from the start you guess. sensor 0: place, 1: speed, 2: the gap to another boat that glides along. */
const guess: PlotModel = (input) => {
  const p = { sensor: 0, x: 0, v: 0, x2: 0, v2: 0, truex: 3, truev: -0.8, truex2: 0, truev2: 0, a: 0.25, noise: 0, T: 8, ...input }
  const place1 = (x: number, v: number, t: number) => x + (v / p.a) * (1 - Math.exp(-p.a * t)), speed1 = (v: number, t: number) => v * Math.exp(-p.a * t)
  const show = (x: number, v: number, x2: number, v2: number) => (t: number) => (p.sensor === 0 ? place1(x, v, t) : p.sensor === 1 ? speed1(v, t) : place1(x2, v2, t) - place1(x, v, t))
  const real = show(p.truex, p.truev, p.truex2, p.truev2), mine = show(p.x, p.v, p.x2, p.v2), rnd = seeded(11)
  const dots = Array.from({ length: 17 }, (_, i): Pt => { const t = (i / 16) * p.T; return [t, real(t) + p.noise * bell(rnd)] })
  const miss = Math.sqrt(dots.reduce((a, d) => a + (d[1] - mine(d[0])) ** 2, 0) / dots.length)
  return { line: across(0, p.T, mine), dots, out: { miss, x: p.x, v: p.v, x2: p.x2, v2: p.v2, wrongx: Math.abs(p.x - p.truex), wrongv: Math.abs(p.v - p.truev) } }
}
/** A boat with a motor of unknown strength: the log's speed (dots), and what the model says with the strength you guess (in % of the data sheet). */
const weak: PlotModel = (input) => {
  const p = { u: 0, g: 100, real: 70, v0: 1, noise: 0.015, T: 8, ...input }
  const speed = (g: number) => (t: number) => { const end = (0.02 * p.u * g) / 100 / 0.5; return end + (p.v0 - end) * Math.exp(-0.5 * t) }, rnd = seeded(4)
  const dots = Array.from({ length: 17 }, (_, i): Pt => { const t = (i / 16) * p.T; return [t, speed(p.real)(t) + p.noise * bell(rnd)] })
  const miss = Math.sqrt(dots.reduce((a, d) => a + (d[1] - speed(p.g)(d[0])) ** 2, 0) / dots.length)
  return { line: across(0, p.T, speed(p.g)), dots, out: { miss: miss * 100, det: p.u, u: p.u, g: p.g } }
}
/** The speed error that stays in an observer of the gliding boat, against how quick it is: pushes it doesn't know (sa) and receiver noise (r). */
const listen: PlotModel = (input) => {
  const p = { w: 1, sa: 0.1, r: 1, to: 2, top: Infinity, ...input }
  // With both poles set by w and damping 0.7: noise comes through as w³r², pushes stay as sa²/w. White noises of strength sa² and r².
  const z = Math.SQRT1_2
  const part = (w: number) => { const l1 = 2 * z * w, l2 = w * w; return { late: Math.sqrt((p.sa ** 2 * (l1 * l1 + l2)) / (2 * l1 * l2)), noise: Math.sqrt((p.r ** 2 * l2 * l2) / (2 * l1)) } }
  const all = (w: number) => Math.hypot(part(w).late, part(w).noise)
  const from = p.to / 40, line = across(from, p.to, all), low = across(from, p.to, all, 4000).reduce((b, q) => (q[1] < b[1] ? q : b))
  return { line, dot: [p.w, all(p.w)], refs: [{ label: 'late', points: across(from, p.to, (w) => part(w).late) }, { label: 'noise', points: across(from, p.to, (w) => part(w).noise).filter((q) => q[1] <= p.top) }], out: { w: p.w, all: all(p.w), late: part(p.w).late, noise: part(p.w).noise, best: low[0], least: low[1], over: (all(p.w) / low[1] - 1) * 100, l1: 2 * z * p.w, l2: p.w ** 2 } }
}
/** Heading held through an observer that thinks it knows the rudder. The real boat answers `gain` percent as strongly, and `late` seconds late. wo 0: true state. */
const promise: PlotModel = (input) => {
  const p = { wc: 1.5, wo: 6, gain: 100, late: 0, wish: 20, T: 12, ...input }
  const { A, B, C } = heading, K = place(A, B, fromPoles(pair(p.wc, 0.8))), h = 0.005, n = Math.round(p.T / h)
  const real = ticked(A, times(B, p.gain / 100), h), L = p.wo ? watch(A, C, fromPoles(pair(p.wo, 0.8))) : [0, 0]
  const copy = ticked(plus(A, L.map((l) => [l, 0]), -1), A.map((_, i) => [B[i][0], L[i]]), h)
  let x: Matrix = [[0], [0]], e: Matrix = [[0], [0]]
  const line: Pt[] = [], second: Pt[] = [], sent: number[] = [], wait = Math.round(p.late / h)
  for (let i = 0; i <= n; i++) {
    const s = p.wo ? e : x, u = K[0] * (p.wish - s[0][0]) - K[1] * s[1][0]
    if (i % 2 === 0) { line.push([i * h, x[0][0]]); second.push([i * h, u]) }
    sent.push(u)
    const y = x[0][0]
    x = plus(mul(real.F, x), times(real.G, i >= wait ? sent[i - wait] : 0))
    e = plus(mul(copy.F, e), mul(copy.G, [[u], [y]]))
    if (Math.abs(x[0][0]) > 1e4) x = times(x, 0.5)
  }
  const m = marks(line, p.wish), half = line.slice(Math.floor(line.length * 0.7)), swing = Math.max(...half.map((q) => q[1])) - Math.min(...half.map((q) => q[1]))
  return { line, second, refs: [flat('wish', 0, p.T, p.wish)], out: { over: m.over, settle: m.settle, swing, wo: p.wo, gain: p.gain, late: p.late, k1: K[0], k2: K[1] } }
}
/** The doubt of a filter over time, one number: x′ = ax + noise q, seen (c = 1) or not (c = 0) through noise r. */
const doubt: PlotModel = (input) => {
  const p = { a: 0, q: 0.2, r: 1, c: 1, P0: 4, T: 20, ...input }
  const n = 2000, h = p.T / n, rate = (P: number) => 2 * p.a * P + p.q ** 2 - (p.c * P) ** 2 / p.r ** 2
  let P = p.P0 ** 2
  const line: Pt[] = [[0, p.P0]]
  for (let i = 1; i <= n; i++) { const k = rate(P), k2 = rate(P + (h / 2) * k), k3 = rate(P + (h / 2) * k2), k4 = rate(P + h * k3); P = Math.max(0, Math.min(1e6, P + (h / 6) * (k + 2 * k2 + 2 * k3 + k4))); if (i % 10 === 0) line.push([i * h, Math.sqrt(P)]) }
  const keep = p.c ? (p.a + Math.sqrt(p.a ** 2 + (p.q / p.r) ** 2)) * p.r ** 2 : p.a < 0 ? p.q ** 2 / (-2 * p.a) : Infinity
  return { line, out: { end: line.at(-1)![1], keep: Math.sqrt(keep), L: p.c ? (p.c * P) / p.r ** 2 : 0, pole: p.a - (p.c * P * p.c) / p.r ** 2 } }
}
/** A drone that slides sideways by leaning: how well the observer knows place and lean, with a receiver alone or with a level as well. */
const twoeyes: PlotModel = (input) => {
  const p = { r1: 0.1, r2: 0, both: 0, qx: 0.1, qa: 0.1, T: 4, lean: 5, ...input }
  const g = 9.8, A = [[0, 0, 1, 0], [0, 0, 0, 1], [0, g, 0, 0], [0, 0, 0, 0]], C = p.both ? [[1, 0, 0, 0], [0, 1, 0, 0]] : [[1, 0, 0, 0]]
  const { L, P } = calmest(A, C, diag([0, 0, p.qx ** 2, p.qa ** 2]), p.both ? diag([p.r1 ** 2, p.r2 ** 2]) : [[p.r1 ** 2]])
  // The error on its own: starts with a wrong lean and dies out.
  const err = walk(plus(A, mul(L, C), -1), A.map(() => [0]), [0, p.lean, 0, 0], p.T, () => 0)
  const deg = 180 / Math.PI, line = col(err, 1), late = line.findLastIndex((q) => Math.abs(q[1]) > 0.1 * p.lean)
  return { line, out: { lean: Math.sqrt(P[1][1]) * deg, place: Math.sqrt(P[0][0]) * 100, speed: Math.sqrt(P[2][2]) * 100, settle: late < line.length - 1 ? line[late + 1][0] : Infinity, slide: Math.max(...col(err, 0).map((q) => Math.abs(q[1]))) / deg * 100 } }
}
/** From rest to rest, `go` metres in T seconds: the feedback chases a step (plan 0) or corrects a plan (plan 1). A push d comes at td, the hull drags `drag` percent of what the model says. */
const planned: PlotModel = (input) => {
  const p = { plan: 1, go: 10, Tp: 10, w: 1, d: 0, td: 5, drag: 100, T: 16, order: 5, ff: 1, ...input }
  const K = place(boat.A, boat.B, fromPoles(pair(p.w, 0.8))), A = [[0, 1], [0, (-0.5 * p.drag) / 100]]
  const want = (t: number) => { const [a, b, c] = ease(p.order, Math.min(1, t / p.Tp)); return t < p.Tp ? [p.go * a, (p.go * b) / p.Tp, (p.go * c) / p.Tp ** 2] : [p.go, 0, 0] }
  const run = walk(A, boat.B, [0, 0], p.T, (x, t) => { if (!p.plan) return K[0] * (p.go - x[0]) - K[1] * x[1]; const [xd, vd, ad] = want(t); return p.ff * (50 * ad + 25 * vd) + K[0] * (xd - x[0]) + K[1] * (vd - x[1]) }, (t) => (t >= p.td ? p.d : 0))
  const line = col(run, 0), plan = run.map((r): Pt => [r.t, want(r.t)[0]]), gap = line.map((q, i) => Math.abs(q[1] - plan[i][1]))
  return { line, second: orders(run), refs: p.plan ? [{ label: 'plan', points: plan }] : [flat('wish', 0, p.T, p.go)], out: { most: biggest(orders(run)), over: marks(line, p.go).over, gap: Math.max(...gap), end: line.at(-1)![1], back: Math.max(...run.map((r) => Math.abs(r.u - 50 * want(r.t)[2] - 25 * want(r.t)[1]))) } }
}
/** Swell pushes the boat to and fro. The observer carries a swell of its own (rhythm P seconds) and the order takes it off. learn 0: it doesn't. */
const swell: PlotModel = (input) => {
  const p = { learn: 1, P: 6, real: 6, push: 20, w: 1, wo: 1.5, T: 60, ...input }
  const s = (2 * Math.PI) / p.P, A = p.learn ? [[0, 1, 0, 0], [0, -0.5, 0.02, 0], [0, 0, 0, s], [0, 0, -s, 0]] : boat.A, B = p.learn ? [[0], [0.02], [0], [0]] : boat.B, C = p.learn ? [[1, 0, 0, 0]] : boat.C
  const L = watch(A, C, fromPoles(p.learn ? [...pair(p.wo, 0.7), ...pair(p.wo, 0.7)] : pair(p.wo, 0.7))), K = place(boat.A, boat.B, fromPoles(pair(p.w, 0.8)))
  const h = 0.05, n = Math.round(p.T / h), real = ticked(boat.A, boat.B, h), copy = ticked(plus(A, L.map((l) => A.map((_, j) => (j ? 0 : l))), -1), A.map((_, i) => [B[i][0], L[i]]), h)
  let x: Matrix = [[0], [0]], e: Matrix = A.map(() => [0])
  const line: Pt[] = [], second: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const t = i * h, u = -K[0] * e[0][0] - K[1] * e[1][0] - (p.learn ? e[2][0] : 0)
    line.push([t, x[0][0]]); second.push([t, u])
    const y = x[0][0]
    x = plus(mul(real.F, x), times(real.G, u + p.push * Math.sin((2 * Math.PI * (t + h / 2)) / p.real)))
    e = plus(mul(copy.F, e), mul(copy.G, [[u], [(y + x[0][0]) / 2]]))
  }
  const tail = line.slice(Math.floor(line.length * 0.7))
  return { line, second, out: { stays: Math.max(...tail.map((q) => Math.abs(q[1]))) * 100, order: Math.max(...second.slice(Math.floor(n * 0.7)).map((q) => Math.abs(q[1]))), P: p.P } }
}
/** Back to a line `off` metres away: rudder gains chosen at the speed v0, kept (plan 0) or shifted with the speed (plan 1). The boat's answer to the rudder grows with its speed. */
const speeds: PlotModel = (input) => {
  const p = { v: 1, v0: 1, plan: 1, w: 0.5, off: 5, least: 0.2, T: 40, limit: 35, len: 2, lag: 0.4, ...input }
  const at = p.plan ? Math.max(p.least, p.v) : p.v0
  // y′ = v·heading, heading′ = v/len·rudder, and the rudder follows its order a moment late.
  const k1 = (p.w ** 2 * p.len) / at ** 2, k2 = (1.6 * p.w * p.len) / at, deg = 180 / Math.PI
  const run = walk([[0, p.v, 0], [0, 0, p.v / p.len], [0, 0, -1 / p.lag]], [[0], [0], [1 / p.lag]], [p.off, 0, 0], p.T, (x) => clip(-k1 * x[0] - k2 * x[1], p.limit / deg))
  const line = col(run, 0), m = marks(line.map((q): Pt => [q[0], p.off - q[1]]), p.off)
  const a1 = (k2 * p.v) / p.len, a2 = (k1 * p.v ** 2) / p.len
  return { line, second: run.map((r): Pt => [r.t, r.u * deg]), refs: [flat('line', 0, p.T, 0)], out: { k1: k1 * deg, k2, over: m.over, settle: m.settle, w: Math.sqrt(a2), z: a1 / (2 * Math.sqrt(a2)), most: biggest(run.map((r): Pt => [r.t, r.u * deg])), v: p.v } }
}
/** The heading controller as a computer runs it: it looks every h seconds, and its order goes out `late` seconds later. exact 0: Euler steps in the copy, 1: exact ones. */
const looptime: PlotModel = (input) => {
  const p = { h: 0.1, late: 0, wc: 1.5, wo: 4, exact: 0, wish: 20, T: 10, noise: 0, ...input }
  const { A, B, C } = heading, K = place(A, B, fromPoles(pair(p.wc, 0.8))), L = watch(A, C, fromPoles(pair(p.wo, 0.8)))
  const Ao = plus(A, L.map((l) => [l, 0]), -1), Bo = A.map((_, i) => [B[i][0], L[i]])
  const copy = p.exact ? ticked(Ao, Bo, p.h) : { F: plus([[1, 0], [0, 1]], Ao, p.h), G: times(Bo, p.h) }
  const dt = 0.005, real = ticked(A, B, dt), every = Math.max(1, Math.round(p.h / dt)), wait = Math.round(p.late / dt), rnd = seeded(5)
  let x: Matrix = [[0], [0]], e: Matrix = [[0], [0]], u = 0
  const line: Pt[] = [], second: Pt[] = [], out: number[] = []
  for (let i = 0; i <= p.T / dt; i++) {
    if (i % every === 0) { const y = x[0][0] + p.noise * bell(rnd); u = K[0] * (p.wish - e[0][0]) - K[1] * e[1][0]; e = plus(mul(copy.F, e), mul(copy.G, [[u], [y]])); if (Math.abs(e[0][0]) > 1e5) e = times(e, 1e-1) }
    out.push(u)
    if (i % 4 === 0) { line.push([i * dt, x[0][0]]); second.push([i * dt, u]) }
    x = plus(mul(real.F, x), times(real.G, i >= wait ? out[i - wait] : 0))
    if (Math.abs(x[0][0]) > 1e5) x = times(x, 0.1)
  }
  const m = marks(line, p.wish)
  return { line, second, refs: [flat('wish', 0, p.T, p.wish)], out: { over: m.over, settle: m.settle, h: p.h, rate: 1 / p.h, fastest: Math.max(...poles(copy.F).map((q) => Math.hypot(...q))) } }
}
/** A gust pushes the boat off its place. The feedback waits for the error; the wind meter lets the order go out at once. trust: how much of the measured push is taken off, in percent. */
const ahead: PlotModel = (input) => {
  const p = { trust: 0, late: 0, w: 1, d: 20, T: 14, td: 2, off: 100, ...input }
  const K = place(boat.A, boat.B, fromPoles(pair(p.w, 0.8)))
  // The gust builds up and dies down again; the meter reads `off` percent of it.
  const gust = (t: number) => (t < p.td || t > p.td + 6 ? 0 : p.d * Math.sin((Math.PI * (t - p.td)) / 6) ** 2)
  const run = walk(boat.A, boat.B, [0, 0], p.T, (x, t) => -K[0] * x[0] - K[1] * x[1] - (p.trust / 100) * (p.off / 100) * gust(t - p.late), gust, 1400)
  const line = col(run, 0).map((q): Pt => [q[0], q[1] * 100])
  return { line, second: orders(run), out: { worst: biggest(line), trust: p.trust, late: p.late, most: biggest(orders(run)) } }
}
/** A machine that first goes the wrong way: (1 − as)/(s + 1)². The order that makes it follow a model of speed w: exact 1 with the same detour in the model, 0 with an approximate inverse. */
const undo: PlotModel = (input) => {
  const p = { w: 1, a: 1, exact: 1, T: 12, ...input }
  // Order = w²(s+1)²/(s²+1.4ws+w²), and once more divided by (1 + as) for the approximate inverse. The place then is w²(1−as)/(…).
  const n = 3000, h = p.T / n, z = 0.7
  let q = [0, 0, 0]
  const line: Pt[] = [], second: Pt[] = []
  const rate = (x: number[]) => { const v = p.exact ? 1 : x[2]; return [x[1], v - 2 * z * p.w * x[1] - p.w ** 2 * x[0], p.exact || !p.a ? 0 : (1 - x[2]) / p.a] }
  for (let i = 0; i <= n; i++) {
    const [, b, c] = [q[0], q[1], rate(q)[1]], W = p.w ** 2
    if (i % 10 === 0) { line.push([i * h, W * (q[0] - p.a * b)]); second.push([i * h, W * (c + 2 * b + q[0])]) }
    const k1 = rate(q), k2 = rate(q.map((v, j) => v + (h / 2) * k1[j])), k3 = rate(q.map((v, j) => v + (h / 2) * k2[j])), k4 = rate(q.map((v, j) => v + h * k3[j]))
    q = q.map((v, j) => v + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]))
  }
  const m = marks(line, 1)
  return { line, second, refs: [flat('wish', 0, p.T, 1)], out: { under: -Math.min(0, ...line.map((r) => r[1])) * 100, most: biggest(second), first: second[0][1], rise: line.find((r) => r[1] >= 0.9)?.[0] ?? Infinity, settle: m.settle, w: p.w } }
}
/** The whole boat: filter, best gain, plan, wind meter, motor limit, noise. Out and back to a buoy while the wind blows. */
const mission: PlotModel = (input) => {
  const p = { e: 0.5, u: 40, r: 1, sa: 0.1, plan: 1, learn: 1, d: 12, limit: 60, go: 15, Tp: 15, T: 40, seed: 3, real: 100, ...input }
  const { K } = lqr(boat.A, boat.B, diag([1 / p.e ** 2, 0]), [[1 / p.u ** 2]])
  const A3 = p.learn ? [[0, 1, 0], [0, -0.5, 0.02], [0, 0, 0]] : boat.A, B3 = p.learn ? [...boat.B, [0]] : boat.B, C3 = p.learn ? [[1, 0, 0]] : boat.C
  // A receiver with spread r ten times a second is white noise of strength r²·0.1.
  const { L } = calmest(A3, C3, diag(p.learn ? [0, p.sa ** 2, 4] : [0, p.sa ** 2]), [[p.r ** 2 * 0.1]])
  const h = 0.1, rnd = seeded(p.seed), real = ticked(boat.A, times(boat.B, p.real / 100), h), copy = ticked(plus(A3, mul(L, C3), -1), A3.map((_, i) => [B3[i][0], L[i][0]]), h)
  const want = (t: number) => { const [a, b, c] = ease(5, Math.min(1, t / p.Tp)); return p.plan ? (t < p.Tp ? [p.go * a, (p.go * b) / p.Tp, (p.go * c) / p.Tp ** 2] : [p.go, 0, 0]) : [p.go, 0, 0] }
  let x: Matrix = [[0], [0]], e: Matrix = A3.map(() => [0])
  const line: Pt[] = [], second: Pt[] = [], plan: Pt[] = []
  for (let i = 0; i <= Math.round(p.T / h); i++) {
    const t = i * h, [xd, vd, ad] = want(t), was = x[0][0], err = p.r * bell(rnd)
    const u = clip(50 * ad + 25 * vd + K[0][0] * (xd - e[0][0]) + K[0][1] * (vd - e[1][0]) - (p.learn ? e[2][0] : 0), p.limit)
    line.push([t, x[0][0]]); second.push([t, u]); plan.push([t, xd])
    x = plus(mul(real.F, x), times(real.G, u + (t >= p.Tp + 5 ? p.d : 0) / (p.real / 100)))
    e = plus(mul(copy.F, e), mul(copy.G, [[u], [(was + x[0][0]) / 2 + err]]))
  }
  const tail = line.filter((q) => q[0] > p.T - 10), off = tail.reduce((a, q) => a + q[1] - p.go, 0) / tail.length
  const jumps = second.slice(1).map((q, i) => Math.abs(q[1] - second[i][1]))
  return { line, second, refs: [{ label: p.plan ? 'plan' : 'wish', points: plan }], out: { off: Math.abs(off) * 100, worst: Math.max(...line.filter((q) => q[0] > p.Tp).map((q) => Math.abs(q[1] - p.go))) * 100, most: biggest(second), jitter: jumps.slice(100).reduce((a, v) => a + v, 0) / (jumps.length - 100), full: (second.filter((q) => Math.abs(q[1]) >= p.limit - 1e-6).length / second.length) * 100, k1: K[0][0], k2: K[0][1] } }
}
/** The best gains tick by tick for the boat over n ticks of h seconds: the gain on the place, from the first tick to the last. */
const countdown: PlotModel = (input) => {
  const p = { n: 40, h: 0.25, e: 1, u: 50, last: 1, ...input }
  const { F, G } = ticked(boat.A, boat.B, p.h), Q = diag([1 / p.e ** 2, 0]), { gains } = backwards(F, G, Q, [[1 / p.u ** 2]], p.n, times(Q, p.last))
  const dots = gains.map((K, i): Pt => [i, K[0][0]])
  return { line: dots, dots, out: { first: gains[0][0][0], first2: gains[0][0][1], final: gains.at(-1)![0][0] } }
}

export const STEER_MODELS = { byhand, calib, carry, cheap, deadline, prices, frontier, guess, weak, listen, promise, doubt, twoeyes, planned, swell, speeds, looptime, ahead, undo, mission, countdown } as const
