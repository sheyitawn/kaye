/* Live plots for maths unit 5: interest, series, inverses, and steps against the smooth truth. */
import type { PlotModel, Pt } from './plotModels'

const span = (from: number, to: number, f: (x: number) => number, n = 200): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const x = from + ((to - from) * i) / n; return [x, f(x)] })

/** One unit grows at `rate` per year, paid out n times a year: a staircase under e^(rate·t). */
const compound: PlotModel = (input) => {
  const p = { rate: 1, n: 1, ...input }
  const at = (k: number) => (1 + p.rate / p.n) ** k
  const line: Pt[] = []
  for (let k = 0; k < p.n; k++) line.push([k / p.n, at(k)], [(k + 1) / p.n, at(k)])
  line.push([1, at(p.n)])
  return { line, refs: [{ label: '', points: span(0, 1, (t) => Math.exp(p.rate * t)) }], out: { end: at(p.n), limit: Math.exp(p.rate) } }
}

/** Running totals of 1 + r + r² + …, as stems. */
const geometric: PlotModel = (input) => {
  const p = { r: 0.5, n: 20, ...input }
  let sum = 0
  const line = Array.from({ length: p.n + 1 }, (_, k): Pt => { sum += p.r ** k; return [k, sum] })
  const limit = Math.abs(p.r) < 1 ? 1 / (1 - p.r) : NaN
  return { line, stems: true, refs: Number.isNaN(limit) ? [] : [{ label: '1/(1 − r)', points: [[0, limit], [p.n, limit]] }], out: { sum, limit, last: p.r ** p.n } }
}

/** Running totals of 1 + 1/2ᶜ + 1/3ᶜ + … */
const harmonic: PlotModel = (input) => {
  const p = { c: 1, n: 100, ...input }
  let sum = 0
  const line = Array.from({ length: p.n }, (_, k): Pt => { sum += (k + 1) ** -p.c; return [k + 1, sum] })
  return { line, refs: p.c === 1 ? [{ label: 'ln n + 0.58', points: span(1, p.n, (x) => Math.log(x) + 0.5772) }] : [], out: { sum, guess: Math.log(p.n) + 0.5772 } }
}

/** A curve and its inverse, mirrored in the slanted line. kind 0: x² from 0 on; 1: eˣ; 2: 2x + 1. */
const mirror: PlotModel = (input) => {
  const p = { kind: 0, x: 1, from: -4, to: 4, ...input }
  const f = p.kind === 1 ? Math.exp : p.kind === 2 ? (x: number) => 2 * x + 1 : (x: number) => x * x
  const pts = span(p.kind === 0 ? 0 : p.from, p.to, f)
  const y = f(p.x)
  return { line: pts, refs: [{ label: '', points: [[p.from, p.from], [p.to, p.to]] }, { label: 'inverse', points: pts.map(([a, b]): Pt => [b, a]).filter(([a]) => a <= p.to) }], dot: [p.x, y], dots: [[y, p.x]], out: { x: p.x, y } }
}

/** dy/dt = rate·y in straight steps of h, against the smooth answer. */
const strides: PlotModel = (input) => {
  const p = { rate: -1, h: 0.5, start: 1, to: 5, ...input }
  const n = Math.round(p.to / p.h)
  const line = Array.from({ length: n + 1 }, (_, k): Pt => [k * p.h, p.start * (1 + p.rate * p.h) ** k])
  const end = p.start * Math.exp(p.rate * p.to)
  return { line, dots: line.length < 42 ? line : undefined, refs: [{ label: '', points: span(0, p.to, (t) => p.start * Math.exp(p.rate * t)) }], out: { end: line[n][1], exact: end, factor: 1 + p.rate * p.h } }
}

/** The chance to reach n before 0, starting at i, when each step goes up with chance p. */
const walk: PlotModel = (input) => {
  const p = { p: 0.5, n: 10, i: 5, ...input }
  const q = (1 - p.p) / p.p
  const at = (i: number) => (Math.abs(q - 1) < 1e-9 ? i / p.n : (1 - q ** i) / (1 - q ** p.n))
  return { line: Array.from({ length: p.n + 1 }, (_, i): Pt => [i, at(i)]), stems: true, dot: [p.i, at(p.i)], out: { chance: 100 * at(p.i), i: p.i } }
}

/** Growth that runs into a limit: dy/dt = r·y·(1 − y/top). */
const logistic: PlotModel = (input) => {
  const p = { r: 0.5, top: 100, start: 5, to: 20, ...input }
  const y = (t: number) => p.top / (1 + (p.top / p.start - 1) * Math.exp(-p.r * t))
  const half = Math.log(p.top / p.start - 1) / p.r
  return { line: span(0, p.to, y), refs: [{ label: 'without a limit', points: span(0, p.to, (t) => p.start * Math.exp(p.r * t)).filter(([, v]) => v <= 1.2 * p.top) }], dot: [half, p.top / 2], out: { half, fastest: (p.r * p.top) / 4, end: y(p.to) } }
}

export const CALC_MODELS = { compound, geometric, harmonic, mirror, strides, walk, logistic }
