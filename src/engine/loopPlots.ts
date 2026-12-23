/* Live plots for the unit on frequency and PID. */
import type { PlotModel, Pt } from './plotModels'

const DEG = 180 / Math.PI
/** Repeatable noise between -1 and 1. */
const rough = (k: number) => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return 2 * (s - Math.floor(s)) - 1 }
const flat = (label: string, a: number, b: number, y: number) => ({ label, points: [[a, y], [b, y]] as Pt[] })

/**
 * A full PID around a machine K·e^(−delay·s) / (s^int (T1 s+1)(T2 s+1)(T3 s+1)).
 *
 * The wish goes from 0 to r at `tr`; a push d joins the order at `td`. The controller looks every `h` seconds
 * (0: all the time), and its order arrives `calc` seconds later. D reads the measurement (gam 1: the error),
 * through a filter with time constant `Tf`. P sees beta times the wish. The order is held within umin and umax;
 * `kaw` is how fast the integral is pulled back when it is (0: it winds up).
 * `hand` seconds long somebody steers by hand with the order `uhand`; `track` 1: the integral follows meanwhile.
 */
export const pid: PlotModel = (input) => {
  const p = { K: 1, T1: 0, T2: 0, T3: 0, int: 0, delay: 0, kp: 1, ki: 0, kd: 0, Tf: 0, beta: 1, gam: 0, r: 1, tr: 0, d: 0, td: 0, umax: 1e9, umin: NaN, kaw: 0, noise: 0, h: 0, calc: 0, hand: 0, uhand: 0, track: 1, T: 20, ...input }
  const umin = Number.isNaN(p.umin) ? -p.umax : p.umin
  const N = 4000
  const dt = p.T / N
  const lags = [p.T1, p.T2, p.T3].filter((T) => T > 0)
  const x = Array<number>(lags.length + p.int).fill(0)
  const every = Math.max(1, Math.round(p.h / dt))
  const wait = Math.round((p.delay + p.calc) / dt)
  const orders: number[] = []
  const line: Pt[] = []
  const second: Pt[] = []
  let [I, D, before, u, want] = [0, 0, 0, 0, 0]
  let jerk = 0
  for (let i = 0; i <= N; i++) {
    const t = i * dt
    const y = x.length ? x[x.length - 1] : 0
    const r = t >= p.tr ? p.r : 0
    if (i % every === 0) {
      const step = every * dt
      // Fresh noise at each look, but at most fifty times a second: a sensor has its own pace.
      const seen = y + p.noise * rough(Math.floor(t / Math.max(step, 0.02) + 1e-6))
      const slopeOf = p.gam * r - seen
      if (i) D = (p.Tf * D + p.kd * (slopeOf - before)) / (p.Tf + step)
      before = slopeOf
      const byHand = t < p.hand
      want = p.kp * (p.beta * r - seen) + I + D
      const now = Math.max(umin, Math.min(p.umax, byHand ? p.uhand : want))
      if (i) jerk = Math.max(jerk, Math.abs(now - u))
      u = now
      if (byHand) I = p.track ? p.uhand - (p.kp * (p.beta * r - seen) + D) : I + p.ki * (r - seen) * step
      else I += p.ki * (r - seen) * step + p.kaw * (u - want) * step
    }
    orders.push(u)
    if (i % 10 === 0) { line.push([t, y]); second.push([t, u]) }
    let push = p.K * ((i >= wait ? orders[i - wait] : 0) + (t >= p.td ? p.d : 0))
    lags.forEach((T, k) => { const was = x[k]; x[k] = was + (push - was) * (1 - Math.exp(-dt / T)); push = (was + x[k]) / 2 })
    for (let k = lags.length; k < x.length; k++) { const was = x[k]; x[k] = Math.max(-1e4, Math.min(1e4, was + push * dt)); push = (was + x[k]) / 2 }
  }
  const tail = line.slice(-Math.floor(line.length / 5)).map((q) => q[1])
  const settled = tail.reduce((s, v) => s + v, 0) / tail.length
  const top = Math.max(...line.map((q) => q[1]))
  const after = line.filter((q) => q[0] >= p.tr)
  const first = (f: number) => after.find((q) => q[1] >= f * p.r)?.[0] ?? NaN
  let settle = p.T
  for (let i = line.length - 1; i >= 0 && Math.abs(line[i][1] - p.r) <= 0.05 * Math.abs(p.r); i--) settle = line[i][0]
  const late = second.slice(-80).map((q) => q[1])
  const pushed = line.filter((q) => q[0] >= p.td)
  return {
    line,
    second,
    refs: [{ label: 'target', points: p.tr ? [[p.tr, p.r], [p.T, p.r]] : [[0, p.r], [p.T, p.r]] }],
    out: {
      settled, error: p.r - settled, top, over: p.r ? Math.max(0, (top / p.r - 1) * 100) : 0, swing: Math.max(...tail) - Math.min(...tail), rise: first(0.9) - first(0.1),
      settle: settle - p.tr, reach: first(0.95) - p.tr, dip: p.r - Math.min(...pushed.map((q) => q[1])), most: Math.max(...second.map((q) => q[1])), start: second.find((q) => q[0] >= p.tr)![1],
      shake: Math.max(...late) - Math.min(...late), jerk, end: second[second.length - 1][1],
    },
  }
}

/** One sine sent once round the loop K/(s^int (T1 s+1)(T2 s+1)) with a delay, minus sign and all. `back` 1 draws what comes back. */
export const trip: PlotModel = (input) => {
  const p = { K: 1, int: 1, T1: 1, T2: 0, delay: 0, w: 1, back: 0, T: 16, ...input }
  const gain = p.K / (p.w ** p.int * Math.hypot(1, p.w * p.T1) * Math.hypot(1, p.w * p.T2))
  const lag = DEG * ((p.int * Math.PI) / 2 + Math.atan(p.w * p.T1) + Math.atan(p.w * p.T2) + p.w * p.delay)
  const wave = (t: number) => (p.back ? gain * Math.sin(p.w * t - lag / DEG + Math.PI) : Math.sin(p.w * t))
  const sent = Array.from({ length: 161 }, (_, i): Pt => [(i / 160) * p.T, Math.sin((p.w * i * p.T) / 160)])
  return { line: Array.from({ length: 321 }, (_, i): Pt => [(i / 320) * p.T, wave((i / 320) * p.T)]), refs: p.back ? [{ label: '', points: sent }] : [], out: { gain, lag, off: Math.abs(lag - 180), period: (2 * Math.PI) / p.w } }
}

/** On-off control of K·e^(−delay·s)/(s^int (T1 s+1)(T2 s+1)): full one way, full the other. The dead band is `band` wide on both sides. */
export const relay: PlotModel = (input) => {
  const p = { K: 1, int: 1, T1: 1, T2: 0, delay: 0, size: 1, band: 0, T: 40, ...input }
  const N = 8000
  const dt = p.T / N
  const lags = [p.T1, p.T2].filter((T) => T > 0)
  const x = Array<number>(lags.length + p.int).fill(0)
  const wait = Math.round(p.delay / dt)
  const orders: number[] = []
  const [line, second, ups]: [Pt[], Pt[], number[]] = [[], [], []]
  let u = p.size
  for (let i = 0; i <= N; i++) {
    const y = x[x.length - 1]
    if (y > p.band) u = -p.size
    else if (y < -p.band) { if (u < 0) ups.push(i * dt); u = p.size }
    orders.push(u)
    if (i % 10 === 0) { line.push([i * dt, y]); second.push([i * dt, u]) }
    let push = p.K * (i >= wait ? orders[i - wait] : 0)
    lags.forEach((T, k) => { const was = x[k]; x[k] = was + (push - was) * (1 - Math.exp(-dt / T)); push = (was + x[k]) / 2 })
    for (let k = lags.length; k < x.length; k++) { const was = x[k]; x[k] = was + push * dt; push = (was + x[k]) / 2 }
  }
  const late = line.filter((q) => q[0] > p.T / 2).map((q) => q[1])
  const swing = (Math.max(...late) - Math.min(...late)) / 2
  const last = ups.slice(-4)
  const period = last.length > 1 ? (last[last.length - 1] - last[0]) / (last.length - 1) : NaN
  return { line, second, out: { swing, period, kc: (4 * p.size) / (Math.PI * swing) } }
}

/**
 * The waterbed: hold disturbances down to `low` up to w1, and they grow to M between w1 and the end of
 * what the motors can do, wa. `fall`: how fast it falls over by itself (0: it doesn't).
 */
export const waterbed: PlotModel = (input) => {
  const p = { low: 0.2, w1: 1, wa: 10, fall: 0, max: 14, ...input }
  const M = Math.exp((Math.PI * p.fall - p.w1 * Math.log(p.low)) / (p.wa - p.w1))
  const line: Pt[] = [[0, p.low], [p.w1, p.low], [p.w1, M], [p.wa, M], [p.wa, 1], [p.max, 1]]
  return { line, refs: [flat('no control', 0, p.max, 1)], out: { M, pm: 2 * DEG * Math.asin(Math.min(1, 1 / (2 * M))), left: p.low * 100, to: p.w1 } }
}

/** A push with one jump to a wish, seen by a machine that first goes the wrong way: (1 − as)/(Ts + 1)². */
export const wrongway: PlotModel = (input) => {
  const p = { a: 1, T: 1, to: 10, ...input }
  const f = (t: number) => { const e = Math.exp(-t / p.T); return 1 - e - (t / p.T) * e - (p.a * t * e) / p.T ** 2 }
  const line = Array.from({ length: 301 }, (_, i): Pt => [(i / 300) * p.to, f((i / 300) * p.to)])
  return { line, refs: [flat('target', 0, p.to, 1)], out: { under: -Math.min(0, ...line.map((q) => q[1])) * 100, reach: line.find((q) => q[1] >= 0.9)?.[0] ?? NaN } }
}

/** A loop in a loop. The inner one holds the turn rate or speed (1/(T s + 1) sped up by ki), the outer one the position. `inner` 0: only one loop, on the position. */
export const nested: PlotModel = (input) => {
  const p = { m: 60, c: 30, inner: 1, kv: 240, kx: 0.5, r: 5, gust: 0, tg: 15, vmax: 1.2, fmax: 1e9, T: 30, ...input }
  const N = 6000
  const dt = p.T / N
  let [x, v] = [0, 0]
  const [line, second]: [Pt[], Pt[]] = [[], []]
  for (let i = 0; i <= N; i++) {
    const t = i * dt
    const wish = Math.max(-p.vmax, Math.min(p.vmax, p.kx * (p.r - x)))
    const F = Math.max(-p.fmax, Math.min(p.fmax, p.inner ? p.kv * (wish - v) + p.c * wish : p.kv * p.kx * (p.r - x)))
    if (i % 15 === 0) { line.push([t, x]); second.push([t, v]) }
    v += (dt * (F - p.c * v + (t >= p.tg ? p.gust : 0))) / p.m
    x += dt * v
  }
  const top = Math.max(...line.map((q) => q[1]))
  const fast = Math.max(...second.map((q) => q[1]))
  const before = line.filter((q) => q[0] < p.tg)
  return { line, second, refs: [flat('target', 0, p.T, p.r)], out: { over: Math.max(0, Math.max(...before.map((q) => q[1])) - p.r), top, fast, push: Math.max(...line.filter((q) => q[0] >= p.tg).map((q) => Math.abs(q[1] - p.r))), reach: line.find((q) => q[1] >= 0.95 * p.r)?.[0] ?? NaN } }
}

/** How much a sine of size a gets through a limit at 1: the "gain" of a motor that is flat out for part of the time. */
export const clipped: PlotModel = (input) => {
  const p = { a: 1, max: 6, ...input }
  const f = (a: number) => (a <= 1 ? 1 : (2 / Math.PI) * (Math.asin(1 / a) + Math.sqrt(1 - 1 / a ** 2) / a))
  return { line: Array.from({ length: 201 }, (_, i): Pt => { const a = 0.01 + (i / 200) * (p.max - 0.01); return [a, f(a)] }), dot: [p.a, f(p.a)], out: { gain: f(p.a) } }
}

/** A step made into an exponential family: the weight e^(−st) and what's left under the curve f(t)·e^(−st). */
export const laplace: PlotModel = (input) => {
  const p = { s: 0.5, a: 0, T: 8, ...input }
  const f = (t: number) => Math.exp(-p.a * t) * Math.exp(-p.s * t)
  return { line: Array.from({ length: 201 }, (_, i): Pt => [(i / 200) * p.T, f((i / 200) * p.T)]), refs: [{ label: '', points: Array.from({ length: 101 }, (_, i): Pt => [(i / 100) * p.T, Math.exp(-p.a * (i / 100) * p.T)]) }], areaTo: p.T, out: { area: 1 / (p.s + p.a) } }
}

export const LOOP_MODELS = { pid, trip, relay, waterbed, wrongway, nested, clipped, laplace } as const
