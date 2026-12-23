/* Live plots for the robotics unit on guidance and control at sea. Steering orders in %, angles in degrees. */
import { bell } from './longrun'
import type { PlotModel, Pt } from './plotModels'
import { seeded } from './filters'

const G = 9.81
const RAD = Math.PI / 180
const flat = (label: string, a: number, b: number, y: number) => ({ label, points: [[a, y], [b, y]] as Pt[] })
const across = (a: number, b: number, f: (x: number) => number, n = 200) => Array.from({ length: n + 1 }, (_, i): Pt => { const x = a + ((b - a) * i) / n; return [x, f(x)] })
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const rms = (l: number[]) => Math.sqrt(l.reduce((s, v) => s + v * v, 0) / (l.length || 1))
const thin = <A>(l: A[], n = 300) => { const k = Math.max(1, Math.floor(l.length / n)); return l.filter((_, i) => i % k === 0 || i === l.length - 1) }

/** A steady push on a boat at rest: her own mass, and the water she takes along. */
const shove: PlotModel = (input) => {
  const p = { F: 30, m: 50, wet: 5, d: 25, T: 10, ...input }, run = (M: number) => (t: number) => (p.F / p.d) * (1 - Math.exp((-p.d * t) / M))
  return { line: across(0, p.T, run(p.m + p.wet)), refs: [{ label: 'without the water', points: across(0, p.T, run(p.m)) }], out: { top: p.F / p.d, start: p.F / (p.m + p.wet), slow: (p.m + p.wet) / p.d, one: run(p.m + p.wet)(1), extra: (100 * p.wet) / p.m } }
}
/** Drag with a straight and a square part. */
const holds: PlotModel = (input) => {
  const p = { d1: 4, d2: 16, F: 30, v: 2.5, ...input }, drag = (v: number) => p.d1 * v + p.d2 * v * v, top = p.d2 ? (-p.d1 + Math.sqrt(p.d1 ** 2 + 4 * p.d2 * p.F)) / (2 * p.d2) : p.F / p.d1
  return { line: across(0, p.v, drag), refs: [{ label: 'straight part', points: across(0, p.v, (v) => p.d1 * v) }, flat('thrust', 0, p.v, p.F)], dot: [top, p.F], out: { top, square: (100 * p.d2 * top * top) / p.F, F: p.F, power: p.F * top } }
}
/** A model of a ship in a tank: size and speed by Froude, and what that does to Reynolds. In millions. */
const tub: PlotModel = (input) => {
  const p = { L: 40, U: 6, scale: 100, ...input }, re = (k: number) => (((p.U / Math.sqrt(k)) * p.L) / k), k = p.scale
  return { line: across(5, 120, re), refs: [flat('turbulent from about here', 5, 120, 0.5)], dot: [k, re(k)], out: { long: p.L / k, speed: p.U / Math.sqrt(k), re: re(k), froude: p.U / Math.sqrt(G * p.L), force: k ** 3, time: Math.sqrt(k) } }
}
const turning = (K: number, T: number, u: number, off: number) => (t: number) => { const on = Math.min(t, off), r = K * u * (1 - Math.exp(-on / T)); return t <= off ? r : r * Math.exp(-(t - off) / T) }
const turned = (K: number, T: number, u: number, off: number) => (t: number) => { const on = Math.min(t, off), at = K * u * (on - T * (1 - Math.exp(-on / T))); return t <= off ? at : at + turning(K, T, u, off)(off) * T * (1 - Math.exp(-(t - off) / T)) }
/** Turn rate (what 0) or heading (what 1) after an order u, taken back at `off`. With `log`, a log of the real boat (Kt, Tt) as dots. */
const helmstep: PlotModel = (input) => {
  const p = { K: 0.2, T: 1, u: 50, off: 1e6, end: 10, what: 0, log: 0, Kt: 0.2, Tt: 1, noise: 0.4, every: 0.5, seed: 3, ...input }
  const [mine, other] = p.what ? [turned, turning] : [turning, turned], f = mine(p.K, p.T, p.u, p.off), g = other(p.K, p.T, p.u, p.off), dice = seeded(p.seed), real = mine(p.Kt, p.Tt, p.u, p.off)
  const dots = p.log ? Array.from({ length: Math.floor(p.end / p.every) + 1 }, (_, i): Pt => [i * p.every, real(i * p.every) + p.noise * bell(dice)]) : undefined
  return { line: across(0, p.end, f), second: across(0, p.end, g), refs: p.log ? [] : p.what ? [{ label: '', points: [[p.T, 0], [p.end, p.K * p.u * (p.end - p.T)]] }] : [flat('', 0, p.end, p.K * p.u)], dots, out: { rate: p.K * p.u, late: p.K * p.u * p.T, end: f(p.end), other: g(p.end), miss: dots ? rms(dots.map(([t, v]) => v - f(t))) : 0, K: p.K, T: p.T } }
}
/** Turn rate after a rudder order: two lags and a lead, against the one-lag model with T = T1 + T2 − T3. */
const twolag: PlotModel = (input) => {
  const p = { K: 0.18, T1: 60, T2: 6, T3: 15, u: 5, end: 200, ...input }, T = p.T1 + p.T2 - p.T3, k = p.K * p.u, d = p.T1 - p.T2
  const full = (t: number) => k * (1 - ((p.T1 - p.T3) / d) * Math.exp(-t / p.T1) + ((p.T2 - p.T3) / d) * Math.exp(-t / p.T2)), one = (t: number) => k * (1 - Math.exp(-t / T)), line = across(0, p.end, full)
  return { line, refs: [{ label: 'one lag', points: across(0, p.end, one) }], out: { T, gap: (100 * Math.max(...line.map(([t, r]) => Math.abs(r - one(t))))) / Math.abs(k), end: full(p.end), rate: k } }
}
/** The zigzag test: order over, wait for the heading, order back. In degrees of heading and % of order. */
const zigzag: PlotModel = (input) => {
  const p = { K: 0.2, T: 1, u: 50, turn: 20, end: 30, log: 0, Kt: 0.2, Tt: 1, noise: 0.5, seed: 4, ...input }, dt = 0.01
  const run = (K: number, T: number) => {
    let [h, r, u, area] = [0, 0, p.u, 0]
    const line: Pt[] = [], orders: Pt[] = [], peaks: { t: number; h: number; area: number }[] = [], flips: { t: number; h: number }[] = []
    for (let i = 0; i <= p.end / dt; i++) {
      const t = i * dt
      if (i % 5 === 0) { line.push([t, h]); orders.push([t, u]) }
      if (u > 0 ? h >= p.turn : h <= -p.turn) { flips.push({ t, h }); u = -u }
      const before = r
      r += (dt * (K * u - r)) / T; h += dt * r; area += dt * u
      if (before * r < 0) peaks.push({ t, h, area })
    }
    return { line, orders, peaks, flips }
  }
  const a = run(p.K, p.T), dice = seeded(p.seed), real = p.log ? run(p.Kt, p.Tt) : null, dots = real?.line.filter((_, i) => i % 12 === 0).map(([t, h]): Pt => [t, h + p.noise * bell(dice)])
  const [one, two] = a.peaks
  return { line: a.line, second: a.orders, refs: [flat('', 0, p.end, p.turn), flat('', 0, p.end, -p.turn)], dots, out: { over: one ? Math.abs(one.h) - p.turn : Infinity, reach: a.flips[0]?.t ?? Infinity, peak1: one?.h ?? NaN, peak2: two?.h ?? NaN, t1: one?.t ?? NaN, t2: two?.t ?? NaN, area: two ? two.area - one.area : NaN, period: a.peaks[2] ? a.peaks[2].t - one.t : Infinity, miss: dots ? rms(dots.map(([t, h]) => h - a.line[Math.round(t / dt / 5)][1])) : 0 } }
}
/** Let go of the rudder in a turn to starboard and in one to port: T·r' + n1·r + n3·r³ = K·bias. */
const letgo: PlotModel = (input) => {
  const p = { T: 5, n1: 1, n3: 0.05, bias: 0, K: 0.2, from: 6, end: 40, ...input }, dt = 0.01
  const run = (r: number) => { const pts: Pt[] = []; for (let i = 0; i <= p.end / dt; i++) { if (i % 20 === 0) pts.push([i * dt, r]); r += (dt * (p.K * p.bias - p.n1 * r - p.n3 * r ** 3)) / p.T } return pts }
  const [a, b] = [run(p.from), run(-p.from)], [x, y] = [a.at(-1)![1], b.at(-1)![1]]
  return { line: a, refs: [{ label: 'from the other side', points: b }], out: { right: x, left: y, apart: x - y, middle: (x + y) / 2 } }
}
/** Steady turn rate for each order, with what a spiral test would measure as dots: it jumps where the curve folds back. */
const spiral: PlotModel = (input) => {
  const p = { n1: 1, n3: 0.05, K: 0.2, bias: 0, most: 60, by: 5, ...input }, u = (r: number) => (p.n1 * r + p.n3 * r ** 3) / p.K - p.bias
  const settle = (r: number, order: number) => { for (let i = 0; i < 400; i++) r += 0.05 * (p.K * (order + p.bias) - p.n1 * r - p.n3 * r ** 3) / Math.max(1, 0.3 * p.n3 * r * r); return r }
  const n = Math.round((2 * p.most) / p.by), dots: Pt[] = []
  let r = settle(20, p.most)
  for (let i = 0; i <= n; i++) { const o = p.most - i * p.by; r = settle(r, o); dots.push([o, r]) }
  for (let i = 0; i <= n; i++) { const o = -p.most + i * p.by; r = settle(r + 1e-3, o); dots.push([o, r]) }
  const fold = p.n1 < 0 ? Math.sqrt(-p.n1 / (3 * p.n3)) : 0, wide = p.n1 < 0 ? (2 * Math.abs(p.n1 * fold + p.n3 * fold ** 3)) / p.K : 0
  return { line: across(-14, 14, u, 280).map(([x, y]): Pt => [y, x]).filter((q) => Math.abs(q[0]) <= p.most), dots, out: { wide, rest: p.n1 < 0 ? Math.sqrt(-p.n1 / p.n3) : 0, middle: -p.bias } }
}
/** A wished heading that the boat can follow: third order, with limits on turn rate and its change. */
function wishes(turn: number, w: number, z: number, rmax: number, amax: number, dt: number, n: number) {
  let [h, r, a] = [0, 0, 0]
  return Array.from({ length: n + 1 }, () => {
    const now = [h, r, a], jerk = w ** 3 * (turn - h) - (2 * z + 1) * w * w * r - (2 * z + 1) * w * a
    a = clamp(a + dt * jerk, -amax, amax)
    // At the largest turn rate nothing speeds up any more.
    const next = clamp(r + dt * a, -rmax, rmax)
    a = (next - r) / dt; r = next; h += dt * r
    return now
  })
}
const asks: PlotModel = (input) => {
  const p = { turn: 60, w: 1, z: 1, rmax: 10, amax: 50, end: 30, ...input }, dt = 0.01, l = wishes(p.turn, p.w, p.z, p.rmax, p.amax, dt, Math.round(p.end / dt)), at = (i: number) => l.map((v, k): Pt => [k * dt, v[i]])
  const late = l.findLastIndex((v) => Math.abs(v[0] - p.turn) > 1)
  return { line: thin(at(0)), second: thin(at(1)), refs: [flat('', 0, p.end, p.turn)], out: { time: late === l.length - 1 ? Infinity : (late + 1) * dt, fast: Math.max(...l.map((v) => Math.abs(v[1]))), hard: Math.max(...l.map((v) => Math.abs(v[2]))), over: Math.max(0, Math.max(...l.map((v) => v[0])) - p.turn) } }
}
/** The heading loop at sea. Gains from w and z on the boat's K and T. most: largest order, %. quick: how fast the order may change, % per s (0: at once). ref: 1 follows a smooth wish. ff: share of feedforward. wind: a steady push, in % of order, from tw on; told: share of it that's measured and cancelled. real: how much stronger or weaker the boat really steers. */
const wheelhouse: PlotModel = (input) => {
  const p = { K: 0.2, T: 1, w: 1, z: 1, ki: 0, aw: 1, turn: 60, most: 100, quick: 0, ref: 0, wr: 1, rmax: 10, amax: 50, ff: 0, wind: 0, tw: 0, told: 0, real: 1, end: 30, ...input }, dt = 0.01, n = Math.round(p.end / dt)
  const wish = p.ref ? wishes(p.turn, p.wr, 1, p.rmax, p.amax, dt, n) : Array.from({ length: n + 1 }, () => [p.turn, 0, 0])
  let [h, r, u, sum] = [0, 0, 0, 0]
  const hs: number[] = [], us: number[] = []
  for (let i = 0; i <= n; i++) {
    const t = i * dt, [hd, rd, ad] = wish[i], e = hd - h, blow = t >= p.tw ? p.wind : 0
    const order = (p.T * (p.w ** 2 * e + (2 * p.z * p.w - 1 / p.T) * ((p.ref ? rd : 0) - r)) + p.ff * (p.T * ad + rd)) / p.K + sum - p.told * blow
    const cut = clamp(order, -p.most, p.most), next = p.quick ? u + clamp(cut - u, -p.quick * dt, p.quick * dt) : cut
    // While the order is at its limit, the integral waits.
    if (!p.aw || Math.abs(next - order) < 1e-9) sum += dt * p.ki * e
    u = next; hs.push(h); us.push(u)
    r += (dt * (p.K * p.real * (u + blow) - r)) / p.T; h += dt * r
  }
  const late = hs.findLastIndex((v) => Math.abs(v - p.turn) > 1), gap = hs.map((v, i) => v - wish[i][0])
  return { line: thin(hs.map((v, i): Pt => [i * dt, v])), second: thin(us.map((v, i): Pt => [i * dt, v])), refs: [p.ref ? { label: '', points: thin(wish.map((v, i): Pt => [i * dt, v[0]])) } : flat('', 0, p.end, p.turn)], out: { over: Math.max(0, Math.max(...hs) - p.turn), pct: (100 * Math.max(0, Math.max(...hs) - p.turn)) / (p.turn || 1), settle: late === n ? Infinity : (late + 1) * dt, most: Math.max(...us.map(Math.abs)), error: p.turn - hs[n], apart: Math.max(...gap.map(Math.abs)), work: rms(us), late: Math.max(...gap.slice(Math.round(p.tw / dt)).map(Math.abs)) } }
}
/** Heel in a turn, outwards positive. The rudder pushes inwards at once, the turn outwards, but later. */
const heelturn: PlotModel = (input) => {
  const p = { rudder: 20, off: 1e6, lag: 8, roll: 8, damp: 0.12, inward: 0.12, outward: 0.4, end: 80, ...input }, dt = 0.02, w = (2 * Math.PI) / p.roll, line: Pt[] = []
  let [a, b, r] = [0, 0, 0]
  for (let i = 0; i <= p.end / dt; i++) { const t = i * dt, d = t < p.off ? p.rudder : 0; if (i % 10 === 0) line.push([t, a]); r += (dt * (d - r)) / p.lag; b += dt * (w * w * (p.outward * r - p.inward * d - a) - 2 * p.damp * w * b); a += dt * b }
  const y = line.map((q) => q[1])
  return { line, refs: [flat('', 0, p.end, 0)], out: { inwards: -Math.min(...y), outwards: Math.max(...y), steady: (p.outward - p.inward) * p.rudder } }
}
/** How steadily a boat holds a line, over the lookahead distance: the damping of her slowest swing. w, z: the heading loop. */
const lookout: PlotModel = (input) => {
  const p = { U: 1.5, w: 1, z: 1, delta: 5, most: 20, ...input }
  const damp = (D: number) => {
    // s³ + 2ζω s² + ω² s + ω²U/Δ: one real root by bisection, the rest is a pair.
    const c = (s: number) => s ** 3 + 2 * p.z * p.w * s * s + p.w ** 2 * s + (p.w ** 2 * p.U) / D
    let [a, b] = [-10 * p.w - (10 * p.U) / D, 0]
    for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (c(m) > 0) b = m; else a = m }
    const s1 = 2 * p.z * p.w + a, s0 = p.w ** 2 + a * s1
    return s0 <= 0 ? 1 : Math.min(1, s1 / (2 * Math.sqrt(s0)))
  }
  return { line: across(0.2, p.most, damp), refs: [flat('', 0, p.most, 0)], dot: [p.delta, damp(p.delta)], out: { damp: damp(p.delta), edge: p.U / (2 * p.z * p.w), slow: p.delta / p.U, delta: p.delta } }
}
/** Rounding a corner without leaving the line on the far side: where to begin the turn. */
const corner: PlotModel = (input) => {
  const p = { U: 1.5, rate: 15, turn: 90, ...input }, rho = p.U / (p.rate * RAD), d = (a: number) => rho * Math.tan((a * RAD) / 2)
  return { line: across(0, 150, d), dot: [p.turn, d(p.turn)], out: { rho, early: d(p.turn), cut: rho * (1 / Math.cos((p.turn * RAD) / 2) - 1) } }
}
/** A propeller in open water: thrust and torque numbers over the advance number, and what they mean at D, n and speed. */
const screw: PlotModel = (input) => {
  const p = { D: 0.2, n: 20, U: 1.5, a: 0.45, b: 0.42, c: 0.055, d: 0.04, rho: 1025, ...input }, kt = (J: number) => p.a - p.b * J, kq = (J: number) => p.c - p.d * J, eta = (J: number) => (J * kt(J)) / (2 * Math.PI * kq(J)), top = p.a / p.b, J = p.U / (p.n * p.D)
  const T = p.rho * p.n ** 2 * p.D ** 4 * kt(J), Q = p.rho * p.n ** 2 * p.D ** 5 * kq(J)
  return { line: across(0, top, eta), refs: [{ label: 'thrust', points: across(0, top, kt) }, { label: 'torque ×10', points: across(0, top, (x) => 10 * kq(x)) }], dot: [Math.min(top, J), J > top ? 0 : eta(J)], out: { J, T, Q, eta: J > top ? 0 : 100 * eta(J), power: 2 * Math.PI * p.n * Q, useful: T * p.U, n: p.n } }
}
/** What a motor gives for an order: thrust goes with the square of the speed, and astern is weaker. fix: the order is worked out backwards first. */
const revs: PlotModel = (input) => {
  const p = { max: 30, back: 0.6, dead: 0, fix: 0, wish: 50, ...input }
  const give = (u: number) => { const n = Math.abs(u) <= p.dead ? 0 : (Math.abs(u) - p.dead) / (100 - p.dead); return u >= 0 ? p.max * n * n : -p.max * p.back * n * n }
  const back = (f: number) => { const q = Math.min(1, Math.abs(f) / (f >= 0 ? 1 : p.back)), n = Math.sqrt(q); return n === 0 ? 0 : Math.sign(f) * (p.dead + (100 - p.dead) * n) }
  const run = (w: number) => (p.fix ? give(back(w / 100)) : give(w))
  return { line: across(-100, 100, run, 400), refs: [{ label: 'what you’d like', points: [[-100, -p.max], [100, p.max]] }], dot: [p.wish, run(p.wish)], out: { got: run(p.wish), like: (p.max * p.wish) / 100, order: p.fix ? back(p.wish / 100) : p.wish, wish: p.wish } }
}
/** Wind on a small boat, over the direction it comes from (0 ahead, 90 from starboard). Force to the side, and force ahead. */
const gale: PlotModel = (input) => {
  const p = { V: 8, from: 60, AF: 0.3, AL: 0.7, L: 2, cx: 0.7, cy: 0.8, cn: 0.1, rho: 1.17, ...input }, q = 0.5 * p.rho * p.V ** 2, X = (g: number) => -q * p.cx * Math.cos(g * RAD) * p.AF, Y = (g: number) => -q * p.cy * Math.sin(g * RAD) * p.AL, N = (g: number) => -q * p.cn * Math.sin(2 * g * RAD) * p.AL * p.L
  return { line: across(0, 180, Y), refs: [{ label: 'ahead', points: across(0, 180, X) }, { label: 'turning, N m', points: across(0, 180, N) }], dot: [p.from, Y(p.from)], out: { q, X: X(p.from), Y: Y(p.from), N: N(p.from), side: Math.abs(Y(p.from)), hold: -N(p.from), steer: (-100 * N(p.from)) / 12, from: p.from } }
}
/** Waves as a sum of sines. what 0: the spectrum (JONSWAP; gamma 1 is a fully grown sea). what 1: the water going up and down at one spot. */
const swells: PlotModel = (input) => {
  const p = { Hs: 0.5, Tp: 4, gamma: 1, what: 0, lines: 60, seed: 2, end: 60, ...input }, w0 = (2 * Math.PI) / p.Tp, top = 4 * w0
  const raw = (w: number) => (w <= 0 ? 0 : w ** -5 * Math.exp(-1.25 * (w0 / w) ** 4) * p.gamma ** Math.exp(-((w - w0) ** 2) / (2 * (w <= w0 ? 0.07 : 0.09) ** 2 * w0 ** 2)))
  const dw = top / 400, m0 = Array.from({ length: 400 }, (_, i) => raw((i + 0.5) * dw) * dw).reduce((a, b) => a + b, 0), scale = p.Hs ** 2 / 16 / m0, S = (w: number) => scale * raw(w)
  const dice = seeded(p.seed), step = (3.2 * w0) / p.lines, parts = Array.from({ length: p.lines }, (_, i) => { const w = 0.4 * w0 + (i + (p.what === 2 ? 0.5 : dice())) * step; return { w, a: Math.sqrt(2 * S(w) * step), e: 2 * Math.PI * dice() } })
  const z = (t: number) => parts.reduce((s, q) => s + q.a * Math.cos(q.w * t + q.e), 0), run = across(0, p.end, z, 600)
  // Single waves, from one upward crossing to the next.
  const heights: number[] = []
  let [hi, lo, on] = [0, 0, false]
  run.forEach(([, y], i) => { if (i && run[i - 1][1] < 0 && y >= 0) { if (on) heights.push(hi - lo); on = true; hi = lo = 0 } hi = Math.max(hi, y); lo = Math.min(lo, y) })
  const sorted = [...heights].sort((a, b) => b - a), third = sorted.slice(0, Math.max(1, Math.round(sorted.length / 3)))
  return { line: p.what ? run : across(0.01, top, S, 300), out: { Hs: p.Hs, count: heights.length, highest: sorted[0] ?? 0, third: third.reduce((a, b) => a + b, 0) / third.length, mean: heights.length ? p.end / heights.length : Infinity, again: (2 * Math.PI) / step, peak: S(w0), Tz: 0.71 * p.Tp } }
}
/** How often waves reach a moving boat, over the angle to them: 0 they run with her, 180 against her. own: the boat's own roll period. */
const meets: PlotModel = (input) => {
  const p = { Tw: 3, U: 1.5, angle: 180, own: 2, top: 12, ...input }, w = (2 * Math.PI) / p.Tw, f = (a: number) => Math.min(99, (2 * Math.PI) / Math.abs(w - ((w * w * p.U) / G) * Math.cos(a * RAD)))
  return { line: across(0, 180, f, 360), refs: [flat('her own roll', 0, 180, p.own)], dot: [p.angle, f(p.angle)], out: { meet: f(p.angle), near: Math.abs(f(p.angle) - p.own), waves: G / w, angle: p.angle, U: p.U } }
}
/** The heading loop when waves swing the boat about. sort: 0 no filter, 1 low-pass, 2 notch, 3 an observer with a wave in its model. Tf: time of the low-pass. Te: how often she meets a wave. */
const sieve: PlotModel = (input) => {
  const p = { K: 0.2, T: 1, w: 0.8, z: 1, sort: 0, Tf: 1, Te: 2.5, guess: 2.5, amp: 4, turn: 30, wc: 1.6, end: 40, seed: 6, ...input }, dt = 0.01, n = Math.round(p.end / dt), wn = (2 * Math.PI) / p.guess, we = (2 * Math.PI) / p.Te
  const run = (amp: number) => {
    const dice = seeded(p.seed), sway = [0.85, 0.95, 1, 1.05, 1.15].map((k, i) => ({ w: we * k, a: amp * [0.25, 0.5, 0.7, 0.5, 0.25][i], e: 2 * Math.PI * dice() }))
    let [h, r, u, f1, f2, x, wv, hh, rh, old] = [0, 0, 0, 0, 0, 0, 0, 0, 0, NaN]
    const hs: number[] = [], us: number[] = []
    for (let i = 0; i <= n; i++) {
      const t = i * dt, y = h + sway.reduce((s, q) => s + q.a * Math.sin(q.w * t + q.e), 0)
      let [see, rate] = [y, 0]
      if (p.sort === 1) { f1 += (dt * (y - f1)) / p.Tf; see = f1 }
      if (p.sort === 2) { const q = y - (2 * wn * f1 + wn * wn * f2); see = q + 0.2 * wn * f1 + wn * wn * f2; f2 += dt * f1; f1 += dt * q }
      if (p.sort === 3) {
        const e = y - (hh + wv), l = 0.1
        see = hh; rate = rh
        x += dt * (wv - ((2 * (1 - l) * p.wc) / wn) * e); wv += dt * (-wn * wn * x - 2 * l * wn * wv + 2 * wn * (1 - l) * e)
        hh += dt * (rh + p.wc * e); rh += dt * ((p.K * u - rh) / p.T + 0.3 * p.wc ** 2 * e)
      } else { rate = Number.isNaN(old) ? 0 : (see - old) / dt; old = see }
      // The D part of a plain loop also has a small filter of its own, as in unit 6.
      u = clamp((p.T * (p.w ** 2 * (p.turn - see) - (2 * p.z * p.w - 1 / p.T) * rate)) / p.K, -100, 100)
      hs.push(h); us.push(u)
      r += (dt * (p.K * u - r)) / p.T; h += dt * r
    }
    return { hs, us }
  }
  const a = run(p.amp), calm = run(0), late = a.hs.slice(Math.round(n / 2))
  return { line: thin(a.hs.map((v, i): Pt => [i * dt, v]), 400), second: thin(a.us.map((v, i): Pt => [i * dt, v]), 400), refs: [flat('', 0, p.end, p.turn)], out: { shake: rms(a.us.map((v, i) => v - calm.us[i])), over: Math.max(0, Math.max(...calm.hs) - p.turn), swing: rms(late.map((v) => v - p.turn)), sort: p.sort } }
}
/** Two antennas as a compass: the same few millimetres of doubt, over a longer or shorter mast. */
const twomasts: PlotModel = (input) => {
  const p = { mm: 5, L: 0.5, most: 3, ...input }, f = (l: number) => Math.atan(p.mm / 1000 / l) / RAD
  return { line: across(0.1, p.most, f), dot: [p.L, f(p.L)], out: { err: f(p.L), side: 1000 * Math.tan(f(p.L) * RAD), L: p.L } }
}
/** No satellites: how the doubt about the place grows. cur: unknown current, m/s. bias: gyro bias left over, °/s, if there's no compass. log: error of the speed, %. */
const blackout: PlotModel = (input) => {
  const p = { U: 1.5, cur: 0.2, bias: 0.05, log: 3, compass: 0, room: 15, end: 180, ...input }, flow = (t: number) => p.cur * t, turn = (t: number) => (p.compass ? 0 : (p.U * p.bias * RAD * t * t) / 2), log = (t: number) => (p.U * t * p.log) / 100, all = (t: number) => Math.hypot(flow(t), turn(t), log(t)), line = across(0, p.end, all, 720), first = line.find((q) => q[1] > p.room)
  return { line, refs: [{ label: 'current', points: across(0, p.end, flow), near: 130, below: true }, { label: 'gyro', points: across(0, p.end, turn), near: 118 }, flat('room', 0, p.end, p.room)], out: { until: first ? first[0] : Infinity, minute: all(60), two: all(120), end: all(p.end) } }
}
/** Switched on in a stream: speed over the ground, once with the drag from the speed through the water, and once (wrongly) from the speed over the ground. F: push ahead, c: the stream along her way. */
const adrift: PlotModel = (input) => {
  const p = { F: 0, c: 0.5, m: 55, d: 25, end: 15, ...input }, T = p.m / p.d, right = (t: number) => p.F / p.d + p.c + (-p.c - p.F / p.d) * Math.exp(-t / T), wrong = (t: number) => (p.F / p.d) * (1 - Math.exp(-t / T))
  return { line: across(0, p.end, right), refs: [{ label: 'drag from the ground speed (wrong)', points: across(0, p.end, wrong) }], out: { ground: right(p.end), water: right(p.end) - p.c, wrong: wrong(p.end), gap: Math.abs(right(p.end) - wrong(p.end)) } }
}
export const SEA_MODELS = { shove, holds, tub, helmstep, twolag, zigzag, letgo, spiral, asks, wheelhouse, heelturn, lookout, corner, screw, revs, gale, swells, meets, sieve, twomasts, blackout, adrift } as const
