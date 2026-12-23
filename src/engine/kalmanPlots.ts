/* Live plots for the robotics unit on the Kalman filter. */
import type { PlotModel, Pt } from './plotModels'

const across = (a: number, b: number, f: (x: number) => number, n = 200) => Array.from({ length: n + 1 }, (_, i): Pt => { const x = a + ((b - a) * i) / n; return [x, f(x)] })

/** The error variance after a reading, for any gain you like, and what the short formula claims. */
const anygain: PlotModel = (input) => {
  const p = { P: 9, R: 4, K: 0.2, ...input }
  const real = (K: number) => (1 - K) ** 2 * p.P + K * K * p.R
  const best = p.P / (p.P + p.R)
  return { line: across(0, 1, real), dot: [p.K, real(p.K)], refs: [{ label: 'short formula', points: [[0, p.P], [1, 0]] }], out: { K: p.K, real: real(p.K), claim: (1 - p.K) * p.P, best, least: real(best), spread: Math.sqrt(real(p.K)), over: 100 * (Math.sqrt(real(p.K) / real(best)) - 1) } }
}

/** The variance before the next reading, as a function of the one before this reading. It walks to where the curve meets the diagonal. */
const cobweb: PlotModel = (input) => {
  const p = { Q: 1, R: 9, P0: 14, n: 1, to: 16, ...input }
  const next = (P: number) => (P * p.R) / (P + p.R) + p.Q
  const walk: Pt[] = [[p.P0, 0]]
  let P = p.P0
  for (let k = 0; k < p.n; k++) { const q = next(P); walk.push([P, q], [q, q]); P = q }
  const end = (p.Q + Math.sqrt(p.Q * p.Q + 4 * p.Q * p.R)) / 2
  return { line: across(0, p.to, next), refs: [{ label: 'the same again', points: [[0, 0], [p.to, p.to]] }, { label: '', points: walk }], dot: [P, P], out: { now: P, end, gain: P / (P + p.R), settled: end / (end + p.R), n: p.n, P0: p.P0, off: (100 * Math.abs(P - end)) / end } }
}

/** One reading of the place corrects place and speed. Each has a gain of its own, and each error variance its own valley. */
const twogains: PlotModel = (input) => {
  const p = { a: 9, b: 3, d: 2, R: 16, k1: 0.6, k2: 0.4, to: 0.7, ...input }
  const S = p.a + p.R
  const place = (k: number) => S * k * k - 2 * k * p.a + p.a, speed = (k: number) => S * k * k - 2 * k * p.b + p.d
  return { line: across(0, p.to, place), dot: [p.k1, place(p.k1)], second: across(0, p.to, speed), out: { place: place(p.k1), speed: speed(p.k2), sum: place(p.k1) + speed(p.k2), k1: p.k1, k2: p.k2, best1: p.a / S, best2: p.b / S } }
}

/** A filter with ANY fixed gain, long after the start: its true error variance. The lowest point is the Kalman filter’s gain. */
const fixedgain: PlotModel = (input) => {
  const p = { Q: 1, R: 9, K: 0.5, from: 0.03, ...input }
  const real = (K: number) => ((1 - K) ** 2 * p.Q + K * K * p.R) / (1 - (1 - K) ** 2)
  const before = (p.Q + Math.sqrt(p.Q * p.Q + 4 * p.Q * p.R)) / 2, best = before / (before + p.R)
  return { line: across(p.from, 1, real), dot: [p.K, real(p.K)], out: { K: p.K, real: real(p.K), spread: Math.sqrt(real(p.K)), best, least: real(best), over: 100 * (Math.sqrt(real(p.K) / real(best)) - 1) } }
}

/** How unsure the speed gets in one second, if the second is cut into n ticks: a fresh push in every tick, or noise that never pauses. */
const ticks: PlotModel = (input) => {
  const p = { a: 1, n: 1, T: 1, to: 20, ...input }
  const at = (n: number) => (p.a * p.T) / Math.sqrt(n)
  const same = p.a * Math.sqrt(p.T)
  return { line: Array.from({ length: p.to }, (_, i): Pt => [i + 1, at(i + 1)]), stems: true, dot: [p.n, at(p.n)], refs: [{ label: 'noise that never pauses', points: [[1, same], [p.to, same]] }], out: { n: p.n, push: at(p.n), steady: same, part: (100 * at(p.n)) / same } }
}

/** No readings for a while: how the spread of the place grows out of the doubt in place, in speed, and out of new pushes. */
const coast: PlotModel = (input) => {
  const p = { place: 1, speed: 0.1, link: 0, q: 0, t: 10, to: 60, ...input }
  const at = (t: number) => Math.sqrt(p.place ** 2 + 2 * p.link * p.place * p.speed * t + (p.speed * t) ** 2 + (p.q * p.q * t ** 3) / 3)
  return { line: across(0, p.to, at), dot: [p.t, at(p.t)], out: { t: p.t, spread: at(p.t), straight: Math.hypot(p.place, p.speed * p.t), pushes: Math.sqrt((p.q * p.q * p.t ** 3) / 3) } }
}

/** A place-and-speed filter that has settled: its two gains, its poles, and what is left of an error after a change of speed (kind 1) or a jump (kind 0). */
const tuned: PlotModel = (input) => {
  const p = { q: 0.1, r: 2, dt: 1, kind: 1, n: 40, ...input }
  let [a, b, d] = [p.r * p.r, 0, 100]
  const [q11, q12, q22] = [(p.q ** 2 * p.dt ** 4) / 4, (p.q ** 2 * p.dt ** 3) / 2, (p.q * p.dt) ** 2]
  let [g, h, A, D, B] = [0, 0, 0, 0, 0]
  for (let k = 0; k < 20000; k++) {
    A = a + 2 * p.dt * b + p.dt * p.dt * d + q11; B = b + p.dt * d + q12; D = d + q22
    const S = A + p.r * p.r, before = g
    g = A / S; h = (p.dt * B) / S
    ;[a, b, d] = [(1 - g) * A, (1 - g) * B, D - (B * B) / S]
    if (k > 50 && Math.abs(g - before) < 1e-13) break
  }
  const line: Pt[] = []
  let [e, v] = p.kind ? [0, p.dt] : [1, 0]
  let past = 0
  for (let k = 1; k <= p.n; k++) { const before = e + v; e = (1 - g) * before; v -= h * before; line.push([k * p.dt, e]); past = Math.max(past, -e) }
  const [sum, prod] = [2 - g - h, 1 - g], root = sum * sum - 4 * prod
  const size = root < 0 ? Math.sqrt(prod) : (Math.abs(sum) + Math.sqrt(root)) / 2
  const turn = root < 0 ? Math.acos(Math.max(-1, Math.min(1, sum / (2 * size)))) : 0
  const log = -Math.log(size)
  return { line, stems: true, out: { g, h, index: (p.q * p.dt * p.dt) / p.r, pole: size, damping: turn ? log / Math.hypot(log, turn) : 1, spread: Math.sqrt(a), speed: Math.sqrt(d), past, tau: p.dt / Math.max(1e-9, log) } }
}

/** One update with numbers of only `digits` digits: the variance the short formula leaves, and the long one. x: how many times surer the sensor is than you, as a number of zeros. */
const digits: PlotModel = (input) => {
  const p = { digits: 7, zeros: 4, to: 12, ...input }
  const cut = (v: number) => (v === 0 ? 0 : Number(v.toPrecision(Math.max(1, Math.round(p.digits)))))
  const run = (z: number) => {
    // The sensor has the variance 1, the belief 10^z.
    const P = 10 ** z, K = cut(P / cut(P + 1)), left = cut(1 - K)
    return { short: cut(left * P), long: cut(cut(cut(left * left) * P) + cut(K * K)), true: P / (P + 1) }
  }
  const now = run(p.zeros)
  return { line: across(0, p.to, (z) => run(z).short, 240), dot: [p.zeros, now.short], refs: [{ label: 'long formula', points: across(0, p.to, (z) => run(z).long, 120) }], out: { short: now.short, long: now.long, true: now.true, zeros: p.zeros } }
}

/** The average of N squared surprises (each in spreads): where it may lie by chance. */
const fair: PlotModel = (input) => {
  const p = { N: 20, m: 1, is: 1.5, to: 200, ...input }
  const room = (N: number) => 2 * Math.sqrt((2 * p.m) / N)
  const low = (N: number) => Math.max(0, p.m - room(N))
  return { line: across(4, p.to, (N) => p.m + room(N)), refs: [{ label: 'lower limit', points: across(4, p.to, low) }], dot: [p.N, p.is], out: { N: p.N, high: p.m + room(p.N), low: low(p.N), is: p.is, off: Math.abs(p.is - p.m) / Math.sqrt((2 * p.m) / p.N) } }
}

export const KALMAN_MODELS = { anygain, cobweb, fixedgain, twogains, ticks, coast, tuned, digits, fair }
