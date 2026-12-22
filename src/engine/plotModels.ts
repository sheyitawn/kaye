/*
 * The maths behind the live plots in lessons. Each model takes named numbers (fixed by the lesson
 * or moved by a slider) and returns curves. Kept apart from the drawing so the answers in lessons
 * can be tested against them.
 */

import { BOAT, gust as gustOn, gz, upright, type HullSpec } from './hull'

export type Pt = [number, number]
export interface PlotResult {
  /** The curve itself. */
  line: Pt[]
  /** A second signal in its own panel, e.g. what the controller sends. */
  second?: Pt[]
  /** Dashed helper lines: a target, a slope. */
  refs?: { label: string; points: Pt[] }[]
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

export const MODELS = { loop, attenuation, spread, 'pid-error': pidError, odometry, 'flat-earth': flatEarth, stretch, gust: gustPlot, rolling, 'box-km': boxKm } as const
export type PlotModelName = keyof typeof MODELS

/** Round numbers for axis ticks, about n of them. */
export function ticks(min: number, max: number, n = 5): number[] {
  const raw = (max - min) / n
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw * 0.999)!
  const out: number[] = []
  for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-6; v += step) out.push(Number(v.toPrecision(12)))
  return out
}
