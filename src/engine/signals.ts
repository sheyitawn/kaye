/*
 * Sampling, averages, filters and spectra, for the signals unit. Frequencies are in the same units
 * as the sample rate; with fs = 1 they are fractions of it.
 */

/** Repeatable random numbers, so a lesson looks the same every time. Roughly normal, spread 1. */
export function normals(n: number, seed = 1): number[] {
  let s = (seed * 2654435761) >>> 0
  const uniform = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), s | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return Array.from({ length: n }, () => Math.sqrt(-2 * Math.log(1 - uniform())) * Math.cos(2 * Math.PI * uniform()))
}

/** What a wave of frequency f looks like after sampling, and whether it comes out upside down (runs backwards). */
export function alias(f: number, fs: number): { seen: number; backwards: boolean } {
  const near = Math.round(f / fs) * fs
  return { seen: Math.abs(f - near), backwards: f < near }
}

/** x * h, all N + M − 1 samples of it. */
export function convolve(x: number[], h: number[]): number[] {
  const y = new Array<number>(x.length + h.length - 1).fill(0)
  x.forEach((a, i) => h.forEach((b, j) => (y[i + j] += a * b)))
  return y
}

/** How well the shape t fits x when it starts at each sample. */
export function correlate(x: number[], t: number[]): number[] {
  return Array.from({ length: x.length - t.length + 1 }, (_, i) => t.reduce((s, b, j) => s + b * x[i + j], 0))
}

export type WindowName = 'none' | 'hamming' | 'blackman'
/** A window of n points. */
export function windowOf(name: WindowName, n: number): number[] {
  const c = (i: number, k: number) => Math.cos((2 * Math.PI * k * i) / (n - 1))
  return Array.from({ length: n }, (_, i) => (name === 'hamming' ? 0.54 - 0.46 * c(i, 1) : name === 'blackman' ? 0.42 - 0.5 * c(i, 1) + 0.08 * c(i, 2) : 1))
}

/** Size of the wave with frequency f in x. A sine of amplitude 1 gives 1. */
export function sizeAt(x: number[], f: number): number {
  let re = 0
  let im = 0
  x.forEach((v, n) => {
    re += v * Math.cos(2 * Math.PI * f * n)
    im -= v * Math.sin(2 * Math.PI * f * n)
  })
  return (Math.hypot(re, im) * (f === 0 || f === 0.5 ? 1 : 2)) / x.length
}

/** The spectrum of x, bins 0 to N/2, after a window. With `pad`, zeros are added up to that length first. */
export function spectrum(x: number[], name: WindowName = 'none', pad = x.length): number[] {
  const w = windowOf(name, x.length)
  const mean = w.reduce((a, b) => a + b, 0) / w.length
  const y = x.map((v, i) => (v * w[i]) / mean)
  return Array.from({ length: Math.floor(pad / 2) + 1 }, (_, k) => sizeAt(y, k / pad))
}

/** Average of the last M samples. Before the start, the signal is taken to be x[0]. */
export function movingAverage(x: number[], M: number): number[] {
  let sum = x[0] * M
  return x.map((v, i) => (sum += v - (x[i - M] ?? x[0])) / M)
}

/** y ← keep·y + (1 − keep)·x: one line of code. */
export function onePole(x: number[], keep: number): number[] {
  let y = x[0]
  return x.map((v) => (y = keep * y + (1 - keep) * v))
}

/** Low-pass weights that cut at fc (a fraction of the sample rate). M + 1 of them, M even; they add up to 1. */
export function windowedSinc(M: number, fc: number, name: WindowName = 'blackman'): number[] {
  const w = windowOf(name, M + 1)
  const h = w.map((v, i) => v * (i === M / 2 ? 2 * Math.PI * fc : Math.sin(2 * Math.PI * fc * (i - M / 2)) / (i - M / 2)))
  const sum = h.reduce((a, b) => a + b, 0)
  return h.map((v) => v / sum)
}

/** Turns low-pass weights into high-pass ones: what the low-pass takes away. */
export const invert = (h: number[]): number[] => h.map((v, i) => (i === (h.length - 1) / 2 ? 1 : 0) - v)

/** y[n] = Σ a·x + Σ b·y, for the recursive filters. Starts at rest. */
export function recurse(x: number[], a: number[], b: number[]): number[] {
  const y: number[] = []
  x.forEach((_, n) => {
    let v = 0
    a.forEach((c, i) => (v += c * (x[n - i] ?? 0)))
    b.forEach((c, i) => (v += c * (y[n - 1 - i] ?? 0)))
    y.push(v)
  })
  return y
}

/** Weights of a filter that removes one frequency f and leaves the rest; bw is the width of the notch. */
export function notch(f: number, bw: number): { a: number[]; b: number[] } {
  const R = 1 - 3 * bw
  const c = 2 * Math.cos(2 * Math.PI * f)
  const K = (1 - R * c + R * R) / (2 - c)
  return { a: [K, -K * c, K], b: [R * c, -R * R] }
}

/** Gain of weights a (and recursion b) at frequency f. */
export function gainAt(f: number, a: number[], b: number[] = []): number {
  const at = (h: number[], from: number) => h.reduce(([re, im], v, n) => [re + v * Math.cos(2 * Math.PI * f * (n + from)), im - v * Math.sin(2 * Math.PI * f * (n + from))], [0, 0])
  const [ar, ai] = at(a, 0)
  const [br, bi] = at(b, 1)
  return Math.hypot(ar, ai) / Math.hypot(1 - br, bi)
}

export const decibels = (gain: number) => 20 * Math.log10(Math.max(gain, 1e-12))
export const sd = (x: number[]) => {
  const m = x.reduce((a, b) => a + b, 0) / x.length
  return Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / (x.length - 1))
}
