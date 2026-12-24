/*
 * The maths behind the live plots in lessons. Each model takes named numbers (fixed by the lesson
 * or moved by a slider) and returns curves. Kept apart from the drawing so the answers in lessons
 * can be tested against them.
 */

import { BOAT, gust as gustOn, gz, upright, type HullSpec } from './hull'
import { CALC_MODELS } from './calcPlots'
import { CHANCE_MODELS } from './chancePlots'
import { EVIDENCE_MODELS } from './evidencePlots'
import { FILTER_MODELS } from './filterPlots'
import { KALMAN_MODELS } from './kalmanPlots'
import { BEND_MODELS } from './bendPlots'
import { MACHINE_MODELS } from './machinePlots'
import { NET_MODELS } from './netPlots'
import { MAP_MODELS } from './mapPlots'
import { SEA_MODELS } from './seaPlots'
import { ROAD_MODELS } from './roadPlots'
import { STEER_MODELS } from './steerPlots'
import { LOOP_MODELS } from './loopPlots'
import { MOTION_MODELS } from './motionPlots'
import { STAY_MODELS } from './stayPlots'
import { TRUST_MODELS } from './trustPlots'
import { FOOD_MODELS } from './foodPlots'
import { STUDY_MODELS } from './studyPlots'
import { GUT_MODELS } from './gutPlots'
import { SUGAR_MODELS } from './sugarPlots'
import { FAT_MODELS } from './fatPlots'
import { PROTEIN_MODELS } from './proteinPlots'
import { FUEL_MODELS } from './fuelPlots'
import { ENERGY_MODELS } from './energyPlots'
import { WATER_MODELS } from './waterPlots'
import { SMALL_MODELS } from './smallPlots'
import { alias, convolve, correlate, decibels, gainAt, invert, normals, notch, recurse, sd, spectrum, windowedSinc } from './signals'

export type Pt = [number, number]
export interface PlotResult {
  /** The curve itself. */
  line: Pt[]
  /** A second signal in its own panel, e.g. what the controller sends. */
  second?: Pt[]
  /** Dashed helper lines: a target, a slope. */
  /** near: the x where the name stands, if the end of the curve is a poor place; below: under the curve there; with after: false the name ends at that x instead of starting there. */
  refs?: { label: string; points: Pt[]; near?: number; below?: boolean; after?: boolean }[]
  /** Separate readings, drawn as dots over the curve. */
  dots?: Pt[]
  /** Draws the curve as a row of stems: values that exist only at whole steps. */
  stems?: boolean
  /** A point worth marking, e.g. where the slider is. */
  dot?: Pt
  /** Shaded between the curve and zero, up to this x. */
  areaTo?: number
  /** Numbers to show under the plot, by name. */
  out: Record<string, number>
}
export type PlotModel = (p: Record<string, number>) => PlotResult

/** Repeatable noise between -1 and 1, so a lesson looks the same every time. */
function noiseAt(k: number): number {
  const s = Math.sin(k * 127.1 + 311.7) * 43758.5453
  return 2 * (s - Math.floor(s)) - 1
}

/**
 * A boat's speed under control: dy/dt = -a·y + g·b·(u + d). With a = b the boat settles at
 * g·(thrust + push), so g = 1 is the boat we planned for. `d` is a push (negative: headwind) that
 * starts at `td`. The controller sees y `delay` seconds late with `noise` on top.
 *
 * mode 0: u = kff·(r - seen·d) + kp·(beta·r - y) + ki·∫(r - y), held within ±umax. mode 1: full power or none
 * (on-off), with a dead band.
 */
export const loop: PlotModel = (input) => {
  const p = { a: 0.5, b: 0.5, g: 1, r: 1, d: 0, td: 0, kp: 0, ki: 0, kff: 0, seen: 0, delay: 0, noise: 0, umax: 1e6, mode: 0, band: 0, beta: 1, T: 20, ...input }
  const N = 4000
  const dt = p.T / N
  const lag = Math.round(p.delay / dt)
  const hold = Math.max(1, Math.round(0.1 / dt))
  const y = new Float64Array(N + 1)
  const line: Pt[] = []
  const second: Pt[] = []
  let sum = 0
  let on = 1
  for (let k = 0; k <= N; k++) {
    const t = k * dt
    const d = t >= p.td ? p.d : 0
    const seen = (k >= lag ? y[k - lag] : 0) + p.noise * noiseAt(Math.floor(k / hold))
    const e = p.r - seen
    let u: number
    if (p.mode === 1) {
      if (e > p.band / 2) on = 1
      else if (e < -p.band / 2) on = 0
      u = on * p.umax
    } else {
      const want = p.kff * (p.r - p.seen * d) + p.kp * (p.beta * p.r - seen) + p.ki * sum
      u = Math.max(-p.umax, Math.min(p.umax, want))
      // Stop adding up the error while the thruster is already flat out (no windup).
      if (u === want) sum += e * dt
    }
    if (k % 10 === 0) {
      line.push([t, y[k]])
      second.push([t, u])
    }
    if (k < N) y[k + 1] = Math.max(-1e3, Math.min(1e3, y[k] + dt * (-p.a * y[k] + p.g * p.b * (u + d))))
  }
  const tail = line.slice(-Math.floor(line.length / 5)).map((q) => q[1])
  const settled = tail.reduce((s, v) => s + v, 0) / tail.length
  return {
    line,
    second,
    refs: [{ label: 'target', points: [[0, p.r], [p.T, p.r]] }],
    out: { settled, error: p.r - settled, swing: Math.max(...tail) - Math.min(...tail), peak: Math.max(...line.map((q) => q[1])) },
  }
}

/** How much of a disturbance is left with loop gain L: 1 / (1 + L). */
export const attenuation: PlotModel = (input) => {
  const p = { L: 4, max: 20, ...input }
  const f = (L: number) => 100 / (1 + L)
  return {
    line: Array.from({ length: 201 }, (_, i): Pt => [(i / 200) * p.max, f((i / 200) * p.max)]),
    dot: [p.L, f(p.L)],
    out: { left: f(p.L), factor: 1 + p.L },
  }
}

/** How far the output moves when the boat's gain is off by x percent, with loop gain L (0: no feedback). */
export const spread: PlotModel = (input) => {
  const p = { L: 0, off: -20, ...input }
  const change = (x: number) => {
    if (p.L === 0) return x
    const now = (p.L * (1 + x / 100)) / (1 + p.L * (1 + x / 100))
    return 100 * (now / (p.L / (1 + p.L)) - 1)
  }
  return {
    line: Array.from({ length: 101 }, (_, i): Pt => [i - 50, change(i - 50)]),
    dot: [p.off, change(p.off)],
    out: { change: change(p.off) },
  }
}

/** One error curve seen the three ways a PID controller sees it: value now, area so far, slope ahead. */
export const pidError: PlotModel = (input) => {
  const p = { t: 3, Td: 1.5, ...input }
  const e = (t: number) => 1.6 * Math.exp(-0.35 * t) * Math.cos(0.9 * t)
  const slope = (t: number) => (e(t + 1e-4) - e(t - 1e-4)) / 2e-4
  let area = 0
  for (let i = 0; i < 1000; i++) area += (e(((i + 0.5) / 1000) * p.t) * p.t) / 1000
  return {
    line: Array.from({ length: 201 }, (_, i): Pt => [i / 20, e(i / 20)]),
    refs: [{ label: 'where it’s heading', points: [[p.t, e(p.t)], [p.t + p.Td, e(p.t) + p.Td * slope(p.t)]] }],
    dot: [p.t, e(p.t)],
    areaTo: p.t,
    out: { now: e(p.t), past: area, ahead: slope(p.t) },
  }
}

/**
 * Odometry with one wheel `off` percent bigger than the code thinks. The robot is told to drive
 * straight, but curves: how far is it from where it believes it is after `d` metres?
 */
export const odometry: PlotModel = (input) => {
  const p = { off: 1, track: 0.5, d: 10, max: 20, ...input }
  const k = p.off / 100 / p.track
  const error = (s: number) => (k === 0 ? 0 : Math.hypot(s - Math.sin(k * s) / k, (1 - Math.cos(k * s)) / k))
  return {
    line: Array.from({ length: 101 }, (_, i): Pt => [(i / 100) * p.max, error((i / 100) * p.max)]),
    dot: [p.d, error(p.d)],
    out: { error: error(p.d), turn: (k * p.d * 180) / Math.PI },
  }
}

/** How wrong a flat map gets the east distance, for a boat `d` km north and `d` km east of home at `lat` degrees. */
export const flatEarth: PlotModel = (input) => {
  const p = { lat: 6.45, d: 10, max: 50, ...input }
  const R = 6371e3
  const home = (p.lat * Math.PI) / 180
  const error = (km: number) => (km * 1000 * Math.abs(Math.cos(home) - Math.cos(home + (km * 1000) / R))) / Math.cos(home)
  return {
    line: Array.from({ length: 101 }, (_, i): Pt => [(i / 100) * p.max, error((i / 100) * p.max)]),
    dot: [p.d, error(p.d)],
    out: { error: error(p.d) },
  }
}

/**
 * Adding a gyro up with the shortcut R(I + [w]dt): each step stretches the axes a little. How long
 * is an axis that should stay 1, after `t` seconds of turning at `rate` rad/s, `hz` steps a second?
 */
export const stretch: PlotModel = (input) => {
  const p = { rate: 1, hz: 100, t: 60, max: 60, ...input }
  const length = (t: number) => (1 + (p.rate / p.hz) ** 2) ** ((t * p.hz) / 2)
  return {
    line: Array.from({ length: 101 }, (_, i): Pt => [(i / 100) * p.max, length((i / 100) * p.max)]),
    dot: [p.t, length(p.t)],
    out: { length: length(p.t), more: (length(p.t) - 1) * 100 },
  }
}

/** The lever of a boat against its heel, with a push of `lever` cm. Dot: how far a sudden push throws it. */
export const gustPlot: PlotModel = (input) => {
  const p = { lever: 0, to: 90, ...BOAT, ...input }
  const h = p as HullSpec
  const { steady, swing } = gustOn(h, p.lever / 100)
  const line = Array.from({ length: 91 }, (_, i): Pt => [(p.to * i) / 90, gz(h, (p.to * i) / 90) * 100])
  const top = line.reduce((a, b) => (b[1] > a[1] ? b : a))
  return {
    line,
    refs: p.lever
      ? [
          {
            label: 'gust',
            points: [
              [0, p.lever],
              [p.to, p.lever],
            ],
          },
        ]
      : undefined,
    dot: p.lever && swing !== null && swing <= p.to ? [swing, gz(h, swing) * 100] : undefined,
    out: {
      steady: steady ?? NaN,
      swing: swing ?? NaN,
      gm: upright(h).gm * 100,
      top: top[1],
      at: top[0],
    },
  }
}

/** A boat let go at an angle, timed: period 2·c·B/√GM, with c about 0.4. */
export const rolling: PlotModel = (input) => {
  const p = {
    gm: 0.04,
    beam: 0.4,
    c: 0.4,
    start: 10,
    fade: 0.06,
    T: 20,
    ...input,
  }
  const period = (2 * p.c * p.beam) / Math.sqrt(p.gm)
  const w = (2 * Math.PI) / period
  const line = Array.from({ length: 401 }, (_, i): Pt => {
    const t = (i / 400) * p.T
    return [t, p.start * Math.exp(-p.fade * w * t) * Math.cos(w * t)]
  })
  return { line, out: { period, ten: 10 * period } }
}

/** Height of the metacentre above the keel of a box, against its draught. Dashed: the centre of gravity. */
export const boxKm: PlotModel = (input) => {
  const p = {
    beam: 0.4,
    kg: 0.18,
    draught: 0.1,
    from: 0.03,
    to: 0.35,
    ...input,
  }
  const km = (t: number) => t / 2 + p.beam ** 2 / (12 * t)
  return {
    line: Array.from({ length: 121 }, (_, i): Pt => {
      const t = p.from + (i / 120) * (p.to - p.from)
      return [t * 100, km(t) * 100]
    }),
    refs: p.kg
      ? [
          {
            label: 'G',
            points: [
              [p.from * 100, p.kg * 100],
              [p.to * 100, p.kg * 100],
            ],
          },
        ]
      : undefined,
    dot: [p.draught * 100, km(p.draught) * 100],
    out: {
      km: km(p.draught) * 100,
      gm: (km(p.draught) - p.kg) * 100,
      kb: p.draught * 50,
      bm: (km(p.draught) - p.draught / 2) * 100,
      ratio: p.beam / p.draught,
    },
  }
}

/* ---- Signals ---- */

const TAU = 2 * Math.PI
const span = (n: number, f: (i: number) => Pt): Pt[] => Array.from({ length: n }, (_, i) => f(i))
const flat = (label: string, from: number, to: number, v: number) => ({ label, points: [[from, v], [to, v]] as Pt[] })

/** A wave of f Hz looked at fs times a second. Dots: the samples. Dashed: the slowest wave through them. */
export const aliasPlot: PlotModel = (input) => {
  const p = { f: 1, fs: 10, T: 1, ...input }
  const { seen, backwards } = alias(p.f, p.fs)
  const wave = (f: number, sign = 1) => span(601, (i) => [(i / 600) * p.T, sign * Math.sin((TAU * f * i * p.T) / 600)])
  return {
    line: wave(p.f),
    dots: span(Math.floor(p.T * p.fs + 1e-9) + 1, (i) => [i / p.fs, Math.sin((TAU * p.f * i) / p.fs)]),
    refs: [{ label: '', points: wave(seen, backwards ? -1 : 1) }],
    out: { seen, per: p.fs / p.f, half: p.fs / 2 },
  }
}

/** The mean of the first n readings, as n grows. The sensor has a spread and an offset. */
export const averagePlot: PlotModel = (input) => {
  const p = { n: 10, max: 200, truth: 10, sigma: 1, bias: 0, seed: 3, ...input }
  let sum = 0
  const line = normals(p.max, p.seed).map((v, i): Pt => [i + 1, (sum += p.truth + p.bias + p.sigma * v) / (i + 1)])
  return {
    line,
    refs: [flat('truth', 1, p.max, p.truth)],
    dot: line[p.n - 1],
    out: { mean: line[p.n - 1][1], off: Math.abs(line[p.n - 1][1] - p.truth), typical: p.sigma / Math.sqrt(p.n) },
  }
}

/** A slow wave read by a converter with steps of size `step`. `dither` is noise added first, `avg` how many readings are averaged. */
export const stepsPlot: PlotModel = (input) => {
  const p = { step: 1, dither: 0, avg: 1, amp: 0.8, seed: 5, ...input }
  const N = 160
  const truth = (i: number) => 2 + p.amp * Math.sin((TAU * i) / N)
  const noise = normals(N * p.avg, p.seed)
  const line = span(N, (i) => {
    let sum = 0
    for (let k = 0; k < p.avg; k++) sum += Math.round((truth(i) + p.dither * p.step * noise[i * p.avg + k]) / p.step) * p.step
    return [i, sum / p.avg]
  })
  return {
    line,
    refs: [{ label: '', points: span(N, (i) => [i, truth(i)]) }],
    out: { error: Math.sqrt(line.reduce((s, [i, v]) => s + (v - truth(i)) ** 2, 0) / N), ideal: p.step / Math.sqrt(12) },
  }
}

/** The weights of the filters that lessons compare. kind 1: moving average, 2: one line of code, 3: windowed sinc, 4: notch, 5: moving average, twice. */
function weights(p: Record<string, number>): { a: number[]; b: number[] } {
  if (p.kind === 1) return { a: new Array(p.M).fill(1 / p.M), b: [] }
  if (p.kind === 2) {
    const keep = Math.exp(-1 / p.d)
    return { a: p.high ? [(1 + keep) / 2, -(1 + keep) / 2] : [1 - keep], b: [keep] }
  }
  if (p.kind === 3) {
    const h = windowedSinc(p.M, p.fc / p.fs, p.window === 0 ? 'none' : p.window === 1 ? 'hamming' : 'blackman')
    return { a: p.high ? invert(h) : h, b: [] }
  }
  if (p.kind === 4) return notch(p.fc / p.fs, p.bw / p.fs)
  if (p.kind === 5) return { a: convolve(new Array(p.M).fill(1 / p.M), new Array(p.M).fill(1 / p.M)), b: [] }
  return { a: [1], b: [] }
}
const FILTER = { kind: 0, M: 9, d: 5, fc: 0.1, bw: 0.02, window: 2, high: 0, fs: 1 }

/** A noisy signal through a filter. shape 0: a step, 1: the boat's roll with period P seconds, 2: a step and a buzz at `hum`. */
export const filterPlot: PlotModel = (input) => {
  const p = { ...FILTER, shape: 0, noise: 0.15, P: 1.6, hum: 0, N: 120, at: 40, seed: 2, ...input }
  const { a, b } = weights(p)
  const lead = 400
  const clean = (n: number) => (p.shape === 1 ? Math.sin((TAU * n) / (p.fs * p.P)) : n >= p.at ? 1 : 0)
  const rough = normals(lead + p.N, p.seed)
  const run = (f: (n: number) => number) => recurse(Array.from({ length: lead + p.N }, (_, i) => f(i - lead)), a, b).slice(lead)
  const smooth = run(clean)
  const noise = run((n) => p.noise * rough[n + lead] + p.hum * Math.sin((TAU * p.fc * n) / p.fs))
  const crossed = (v: number) => {
    const i = smooth.findIndex((y) => y >= v)
    return i < 1 ? i : i - (smooth[i] - v) / (smooth[i] - smooth[i - 1])
  }
  // How late the slow part of the signal comes out: the delay of the filter at its frequency.
  const f = p.shape === 1 ? 1 / (p.fs * p.P) : 1e-4
  const phase = (h: number[], from: number) => {
    const re = h.reduce((s, v, n) => s + v * Math.cos(TAU * f * (n + from)), 0)
    const im = h.reduce((s, v, n) => s - v * Math.sin(TAU * f * (n + from)), 0)
    return [re, im]
  }
  const [ar, ai] = phase(a, 0)
  const [br, bi] = phase(b, 1)
  const late = -(Math.atan2(ai, ar) - Math.atan2(-bi, 1 - br)) / (TAU * f)
  return {
    line: smooth.map((v, i): Pt => [i / p.fs, v + noise[i]]),
    out: {
      left: p.noise ? 100 * Math.sqrt(run((n) => (n === 0 ? 1 : 0)).reduce((s, v) => s + v * v, 0)) : 0,
      rise: (crossed(0.9) - crossed(0.1)) / p.fs,
      late: late / p.fs,
      lateMs: (1000 * late) / p.fs,
      size: 100 * gainAt(f, a, b),
      over: 100 * (Math.max(...smooth) - 1),
    },
  }
}

/** What a filter lets through, against frequency. db 1: in decibels. The dot sits at frequency `f`. */
export const responsePlot: PlotModel = (input) => {
  const p = { ...FILTER, db: 0, f: -1, to: 0, ...input }
  const { a, b } = weights(p)
  const show = (g: number) => (p.db ? Math.max(decibels(g), -110) : g)
  const to = p.to || p.fs / 2
  const g = gainAt(Math.max(p.f, 0) / p.fs, a, b)
  return {
    line: span(401, (i) => [(i / 400) * to, show(gainAt(((i / 400) * to) / p.fs, a, b))]),
    dot: p.f >= 0 ? [p.f, show(g)] : undefined,
    out: { gain: g, percent: 100 * g, db: decibels(g), band: p.kind === 3 ? (4 / p.M) * p.fs : 0 },
  }
}

/** N samples of up to two waves and noise, and the sizes of the waves the DFT finds in them. */
export const spectrumPlot: PlotModel = (input) => {
  const p = { f1: 10, a1: 1, f2: 0, a2: 0, noise: 0, fs: 100, N: 64, pad: 0, window: 0, avg: 1, db: 0, seed: 7, ...input }
  const name = p.window === 1 ? 'hamming' : p.window === 2 ? 'blackman' : 'none'
  const pad = Math.max(p.pad, p.N)
  const sum = new Array<number>(pad / 2 + 1).fill(0)
  const noise = normals(p.N * p.avg, p.seed)
  for (let k = 0; k < p.avg; k++) {
    const x = Array.from({ length: p.N }, (_, i) => {
      const t = (i + k * p.N) / p.fs
      return p.a1 * Math.sin(TAU * p.f1 * t) + p.a2 * Math.sin(TAU * p.f2 * t) + p.noise * noise[i + k * p.N]
    })
    spectrum(x, name, pad).forEach((v, i) => (sum[i] += v / p.avg))
  }
  const line = sum.map((v, i): Pt => [(i * p.fs) / pad, p.db ? Math.max(decibels(v), -80) : v])
  return { line, stems: pad <= 64, out: { bin: p.fs / p.N, bins: pad / 2 + 1, time: p.N / p.fs, peak: Math.max(...sum) } }
}

/** One step of the DFT: the signal (f cycles) times a test wave (k cycles), added up. */
export const matchPlot: PlotModel = (input) => {
  const p = { f: 3, k: 3, shift: 0, amp: 1, N: 64, ...input }
  const x = (i: number) => p.amp * Math.sin((TAU * p.f * i) / p.N + (p.shift * Math.PI) / 180)
  const s = (i: number) => Math.sin((TAU * p.k * i) / p.N)
  const c = (i: number) => Math.cos((TAU * p.k * i) / p.N)
  const total = (g: (i: number) => number) => Array.from({ length: p.N }, (_, i) => x(i) * g(i)).reduce((a, b) => a + b, 0)
  return {
    line: span(p.N * 4 + 1, (i) => [i / 4, x(i / 4)]),
    refs: [{ label: '', points: span(p.N * 4 + 1, (i) => [i / 4, s(i / 4)]) }],
    second: span(p.N * 4 + 1, (i) => [i / 4, x(i / 4) * s(i / 4)]),
    out: { sine: (2 * total(s)) / p.N, cosine: (2 * total(c)) / p.N, size: (2 * Math.hypot(total(s), total(c))) / p.N, sum: total(s) },
  }
}

/** A chirp goes out and comes back `delay` samples later, buried in noise. A sample is 0.1 ms, so 7.5 cm of depth. Second panel: how well it fits at each moment. */
export const echoPlot: PlotModel = (input) => {
  const p = { delay: 80, noise: 0.5, size: 1, N: 240, len: 48, seed: 11, ...input }
  const ping = Array.from({ length: p.len }, (_, i) => Math.sin(TAU * (0.06 + (0.16 * i) / p.len / 2) * i))
  const rough = normals(p.N, p.seed)
  const x = rough.map((v, i) => p.noise * v + p.size * (ping[i - Math.round(p.delay)] ?? 0))
  const fit = correlate(x, ping).map((v) => (2 * v) / p.len)
  const found = fit.indexOf(Math.max(...fit))
  return {
    line: x.map((v, i): Pt => [i, v]),
    second: fit.map((v, i): Pt => [i, v]),
    out: { found, depth: found * 0.075, off: Math.abs(found - p.delay) },
  }
}

/**
 * Turning to a new heading with a compass that is averaged over M readings before the controller
 * sees it. Second panel: the rudder, which shakes when the filter is short.
 */
export const lagged: PlotModel = (input) => {
  const p = { M: 1, noise: 2, fs: 20, kp: 1.2, kd: 0.6, target: 30, T: 20, seed: 9, ...input }
  const N = p.T * p.fs
  const sub = 20
  const rough = normals(N + 1, p.seed)
  const run = (noise: number) => {
    let psi = 0
    let r = 0
    const seen: number[] = []
    const line: Pt[] = []
    const rudder: Pt[] = []
    for (let k = 0; k <= N; k++) {
      seen.push(psi + noise * rough[k])
      const mean = (from: number) => {
        let s = 0
        for (let i = 0; i < p.M; i++) s += seen[from - i] ?? 0
        return s / p.M
      }
      const now = mean(k)
      const u = Math.max(-35, Math.min(35, p.kp * (p.target - now) - p.kd * r))
      line.push([k / p.fs, psi])
      rudder.push([k / p.fs, u])
      for (let i = 0; i < sub; i++) {
        psi += r / (p.fs * sub)
        r += (u - r) / (p.fs * sub)
      }
    }
    return { line, rudder }
  }
  const real = run(p.noise)
  const calm = run(0)
  const tail = real.rudder.slice(N / 2).map((v, i) => v[1] - calm.rudder[N / 2 + i][1])
  return {
    line: real.line,
    second: real.rudder,
    refs: [flat('target', 0, p.T, p.target)],
    out: { over: Math.max(0, ...calm.line.map((v) => v[1] - p.target)), shake: sd(tail), late: (1000 * (p.M - 1)) / 2 / p.fs },
  }
}

/** Roll angle from a drifting gyro and a noisy accelerometer. `tau` seconds: how long the gyro is trusted. 0: never. */
export const blend: PlotModel = (input) => {
  const p = { tau: 0, bias: 0.5, noise: 3, gyro: 0.05, amp: 8, P: 4, fs: 100, T: 30, seed: 4, only: 0, ...input }
  const N = p.T * p.fs
  const dt = 1 / p.fs
  const keep = p.only ? 1 : p.tau / (p.tau + dt)
  const truth = (t: number) => p.amp * Math.sin((TAU * t) / p.P)
  const a = normals(N + 1, p.seed)
  const g = normals(N + 1, p.seed + 50)
  let est = 0
  const line: Pt[] = []
  const second: Pt[] = []
  let sum = 0
  for (let k = 0; k <= N; k++) {
    const t = k * dt
    const rate = (truth(t) - truth(t - dt)) / dt + p.bias + p.gyro * g[k]
    est = keep * (est + rate * dt) + (1 - keep) * (truth(t) + p.noise * a[k])
    if (k > N / 2) sum += (est - truth(t)) ** 2
    if (k % 4 === 0) {
      line.push([t, est])
      second.push([t, est - truth(t)])
    }
  }
  return {
    line,
    refs: [{ label: '', points: span(301, (i) => [(i / 300) * p.T, truth((i / 300) * p.T)]) }],
    second,
    out: { error: Math.sqrt(sum / (N / 2)), keep, drift: p.bias * p.tau, jitter: p.noise * Math.sqrt((1 - keep) / (1 + keep)) },
  }
}

export const MODELS = { loop, attenuation, spread, 'pid-error': pidError, odometry, 'flat-earth': flatEarth, stretch, gust: gustPlot, rolling, 'box-km': boxKm, alias: aliasPlot, average: averagePlot, steps: stepsPlot, filter: filterPlot, response: responsePlot, spectrum: spectrumPlot, match: matchPlot, echo: echoPlot, lagged, blend, ...MOTION_MODELS, ...STAY_MODELS, ...CALC_MODELS, ...CHANCE_MODELS, ...FILTER_MODELS, ...KALMAN_MODELS, ...BEND_MODELS, ...STEER_MODELS, ...MAP_MODELS, ...SEA_MODELS, ...ROAD_MODELS, ...MACHINE_MODELS, ...NET_MODELS, ...TRUST_MODELS, ...FOOD_MODELS, ...STUDY_MODELS, ...GUT_MODELS, ...SUGAR_MODELS, ...FAT_MODELS, ...PROTEIN_MODELS, ...FUEL_MODELS, ...ENERGY_MODELS, ...WATER_MODELS, ...SMALL_MODELS, ...EVIDENCE_MODELS, ...LOOP_MODELS } as const
export type PlotModelName = keyof typeof MODELS

/** Round numbers for axis ticks, about n of them. */
export function ticks(min: number, max: number, n = 5): number[] {
  const raw = (max - min) / n
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw * 0.999)!
  const out: number[] = []
  // Count in whole steps: adding the step up leaves crumbs, and zero would read as 2.7e-17.
  for (let i = Math.ceil(min / step - 1e-9); i * step <= max + step * 1e-6; i++) out.push(Number((i * step).toPrecision(12)))
  return out
}
