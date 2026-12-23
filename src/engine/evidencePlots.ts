/* Live plots for the robotics unit on belief. */
import { phi, Phi } from './curves'
import type { PlotModel, Pt } from './plotModels'

const across = (a: number, b: number, f: (x: number) => number, n = 200) => Array.from({ length: n + 1 }, (_, i): Pt => { const x = a + ((b - a) * i) / n; return [x, f(x)] })
const bell = (x: number, m: number, s: number) => phi((x - m) / s) / s

/**
 * What is left of an error in a g-h filter, tick by tick. kind 0: the place jumped by 1. kind 1: the speed changed
 * by 1. kind 2: the thing speeds up by 1 every tick. Also where the poles are, and how much noise gets through.
 */
const ghloop: PlotModel = (input) => {
  const p = { g: 0.4, h: 0.1, kind: 0, n: 30, ...input }
  const line: Pt[] = []
  // How far the filter is off, in place and in speed.
  let [e, v] = p.kind === 0 ? [1, 0] : [0, p.kind === 1 ? 1 : 0]
  let peak = 0
  for (let k = 1; k <= p.n; k++) {
    const before = e + v + (p.kind === 2 ? 0.5 : 0)
    if (p.kind === 2) v += 1
    e = (1 - p.g) * before
    v -= p.h * before
    line.push([k, e])
    peak = Math.max(peak, -e)
  }
  const [b, c] = [2 - p.g - p.h, 1 - p.g]
  const root = b * b - 4 * c
  const pole = root < -1e-12 ? Math.sqrt(c) : (Math.abs(b) + Math.sqrt(Math.max(0, root))) / 2
  const tail = line.findLastIndex((q) => Math.abs(q[1]) > 0.05 * (p.kind === 0 ? 1 : 1))
  return { line, stems: true, out: { pole, swing: root < -1e-12 ? 1 : 0, past: peak, settle: tail + 1, left: line.at(-1)![1], jitter: Math.sqrt((2 * p.g ** 2 + 2 * p.h - 3 * p.g * p.h) / (p.g * (4 - 2 * p.g - p.h))), lag: (1 - p.g) / p.h } }
}

/** The spread of an average of n readings that share a part of their error, and what you'd claim if you didn't know. */
const shared: PlotModel = (input) => {
  const p = { own: 3, both: 0, n: 1, to: 20, ...input }
  const real = (n: number) => Math.sqrt(p.both ** 2 + p.own ** 2 / n)
  const one = Math.sqrt(p.both ** 2 + p.own ** 2)
  const count = Array.from({ length: p.to }, (_, i) => i + 1)
  return { line: count.map((n): Pt => [n, real(n)]), stems: true, dot: [p.n, real(p.n)], refs: [{ label: 'what you’d claim', points: count.map((n): Pt => [n, one / Math.sqrt(n)]) }], out: { n: p.n, real: real(p.n), claim: one / Math.sqrt(p.n), worth: (one / real(p.n)) ** 2 } }
}

/** What each choice costs on average, for every belief that something is wrong. */
const decide: PlotModel = (input) => {
  const p = { stop: 10, miss: 100, p: 5, to: 100, ...input }
  const [stop, on] = [(b: number) => p.stop * (1 - b / 100), (b: number) => (p.miss * b) / 100]
  return { line: across(0, p.to, on), dot: [p.p, Math.min(on(p.p), stop(p.p))], refs: [{ label: 'stop', points: across(0, p.to, stop, 40) }], out: { limit: (100 * p.stop) / (p.stop + p.miss), stop: stop(p.p), on: on(p.p), gap: on(p.p) - stop(p.p) } }
}

/** A reading of `z` metres from a sensor that gets worse with distance: for every true distance, how well it explains the reading. */
const explains: PlotModel = (input) => {
  const p = { z: 4, a: 0.4, b: 0.1, to: 10, scaled: 0, ...input }
  const f = (x: number) => bell(p.z, x, p.a + p.b * x)
  const fine = across(0, p.to, f, 1000)
  const area = fine.reduce((a, q) => a + q[1], 0) * (p.to / 1000)
  const best = fine.reduce((a, q) => (q[1] > a[1] ? q : a))
  const k = p.scaled ? 1 / area : 1
  return { line: across(0, p.to, (x) => f(x) * k), dot: [best[0], best[1] * k], out: { area: area * k, best: best[0], at: f(p.z) * k } }
}

const humps = (gap: number, s: number, w: number, mid: number) => (x: number) => w * bell(x, mid - gap / 2, s) + (1 - w) * bell(x, mid + gap / 2, s)

/** A smooth belief along 20 m, and the same belief kept in boxes. */
const boxed: PlotModel = (input) => {
  const p = { wide: 2, gap: 7, s: 0.7, w: 0.4, to: 20, ...input }
  const f = humps(p.gap, p.s, p.w, 10.3)
  const F = (x: number) => p.w * Phi((x - 10.3 + p.gap / 2) / p.s) + (1 - p.w) * Phi((x - 10.3 - p.gap / 2) / p.s)
  const n = Math.round(p.to / p.wide)
  const line = Array.from({ length: n }, (_, i): Pt[] => { const [a, b] = [i * p.wide, (i + 1) * p.wide]; const h = (F(b) - F(a)) / p.wide; return [[a, h], [b, h]] }).flat()
  const height = (x: number) => { const i = Math.min(n - 1, Math.floor(x / p.wide)); return line[2 * i][1] }
  const off = across(0, p.to, (x) => Math.abs(f(x) - height(x)), 2000).reduce((a, q) => a + q[1], 0) * (p.to / 2000) * 0.5
  return { line, refs: [{ label: 'smooth', points: across(0, p.to, f) }], out: { cells: n, off: 100 * off, top: Math.max(...line.map((q) => q[1])), most: 100 * p.wide * Math.max(...line.map((q) => q[1])) } }
}

/** A belief with two hills, and the one bell that has the same average and spread. */
const onebell: PlotModel = (input) => {
  const p = { gap: 8, s: 1, w: 0.5, to: 12, ...input }
  const f = humps(p.gap, p.s, p.w, 0)
  const mean = (0.5 - p.w) * p.gap
  const sd = Math.sqrt(p.s ** 2 + p.w * (1 - p.w) * p.gap ** 2)
  const near = (F: (x: number) => number) => 100 * (F(mean + 1) - F(mean - 1))
  const [truth, claim] = [near((x) => p.w * Phi((x + p.gap / 2) / p.s) + (1 - p.w) * Phi((x - p.gap / 2) / p.s)), near((x) => Phi((x - mean) / sd))]
  return { line: across(-p.to, p.to, f, 240), dot: [mean, f(mean)], refs: [{ label: 'one bell', points: across(-p.to, p.to, (x) => bell(x, mean, sd), 120) }], out: { mean, sd, truth, claim, lie: claim - truth, apart: p.gap } }
}

/** Sorted readings against what a bell would give at the same place in the queue. tail: heavier ends. skew: a longer right side. */
const queue: PlotModel = (input) => {
  const p = { tail: 0, skew: 0, sd: 1, shift: 0, ...input }
  const f = (z: number) => p.shift + p.sd * (Math.abs(p.skew) > 1e-6 ? (Math.exp(p.skew * z) - 1) / p.skew : z) * Math.exp((p.tail * z * z) / 2)
  return { line: across(-3, 3, f, 60), refs: [{ label: 'a perfect bell', points: [[-3, -3], [3, 3]] }], out: { right: f(3), left: f(-3), mid: f(0), steep: (f(1) - f(-1)) / 2 } }
}

/** What a grid over a harbour costs: cells for place and heading, and the sums for one step of the filter. */
const bill: PlotModel = (input) => {
  const p = { L: 200, W: 20, cell: 0.5, turn: 5, keep: 100, near: 75, ...input }
  const cells = (c: number) => ((p.L * p.W) / c ** 2) * (360 / p.turn)
  return { line: across(0.1, 2, (c) => Math.log10(cells(c))), dot: [p.cell, Math.log10(cells(p.cell))], out: { cell: p.cell, cells: cells(p.cell) / 1000, ms: (cells(p.cell) * p.near * (p.keep / 100)) / 1e6 } }
}

/** How well each depth explains n readings: the more pointed the valley, the more the readings tell. */
const pointed: PlotModel = (input) => {
  const p = { n: 1, sd: 2, to: 6, ...input }
  const info = p.n / p.sd ** 2
  const f = (x: number) => 0.5 * info * x * x
  const s = 1 / Math.sqrt(info)
  return { line: across(-p.to, p.to, f), dot: [s, 0.5], refs: [{ label: 'height ½', points: [[-p.to, 0.5], [p.to, 0.5]] }], out: { info, best: s, each: p.sd } }
}

/** A boat that drives the same bit every tick, and a grid that rounds each bit to whole boxes. */
const creep: PlotModel = (input) => {
  const p = { wide: 2, move: 0.5, n: 20, ...input }
  const step = Math.round(p.move / p.wide) * p.wide
  const ticks = Array.from({ length: p.n + 1 }, (_, i) => i)
  return { line: ticks.map((k): Pt => [k, k * step]), stems: true, refs: [{ label: 'the boat', points: ticks.map((k): Pt => [k, k * p.move]) }], out: { wide: p.wide, step, off: Math.abs(p.n * (step - p.move)), end: p.n * step } }
}

export const EVIDENCE_MODELS = { creep, ghloop, shared, decide, explains, boxed, onebell, queue, bill, pointed }
