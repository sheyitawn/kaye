/* Live plots for maths unit 11: doubt that goes up and down, where it settles, and what a grid costs. */
import { Phi, phi } from './curves'
import type { PlotModel, Pt } from './plotModels'

/** Variance before and after every reading, if each step adds Q and each reading has the variance R. */
const sawtooth: PlotModel = (input) => {
  const p = { P0: 50, Q: 1, R: 9, n: 12, ...input }
  const line: Pt[] = [[0, p.P0]]
  let [P, before, gain] = [p.P0, p.P0, 0]
  for (let k = 1; k <= p.n; k++) { before = P + p.Q; line.push([k, before]); gain = before / (before + p.R); P = (1 - gain) * before; line.push([k, P]) }
  const low = (-p.Q + Math.sqrt(p.Q * p.Q + 4 * p.Q * p.R)) / 2
  return { line, refs: p.Q > 0 ? [{ label: 'settles here', points: [[0, low], [p.n, low]] }] : [], out: { before, after: P, gain, low, spread: Math.sqrt(P) } }
}

/** The gain a filter ends up with, for every ratio of step variance to reading variance. */
const settled: PlotModel = (input) => {
  const p = { ratio: 0.2, R: 1, to: 4, ...input }
  const at = (q: number) => (-q + Math.sqrt(q * q + 4 * q)) / 2
  const line = Array.from({ length: 201 }, (_, i): Pt => { const q = p.to * (i / 200) ** 2; return [q, at(q)] })
  return { line, dot: [p.ratio, at(p.ratio)], out: { ratio: p.ratio, gain: at(p.ratio), after: at(p.ratio) * p.R } }
}

/** How many cells a grid needs, as a number of zeros, for 1, 2, 3 … quantities with `cells` steps each. */
const gridcost: PlotModel = (input) => {
  const p = { cells: 100, d: 1, to: 6, ...input }
  const at = (d: number) => d * Math.log10(p.cells)
  return { line: Array.from({ length: p.to }, (_, i): Pt => [i + 1, at(i + 1)]), stems: true, dot: [p.d, at(p.d)], out: { zeros: at(p.d), seconds: 10 ** (at(p.d) - 9), d: p.d } }
}

/** The spread of an average of n readings, on its own and with a belief from before. */
const together: PlotModel = (input) => {
  const p = { before: 6, noise: 3, n: 1, to: 20, ...input }
  const at = (n: number) => 1 / Math.sqrt(1 / p.before ** 2 + n / p.noise ** 2)
  return { line: Array.from({ length: p.to + 1 }, (_, n): Pt => [n, at(n)]), stems: true, refs: [{ label: 'readings alone', points: Array.from({ length: p.to * 8 - 7 }, (_, i): Pt => [1 + i / 8, p.noise / Math.sqrt(1 + i / 8)]) }], dot: [p.n, at(p.n)], out: { n: p.n, spread: at(p.n), alone: p.n > 0 ? p.noise / Math.sqrt(p.n) : NaN } }
}

/** A filter that was told Q and R, in a world where they are really q and r: how far off it says it is, and how far off it is. */
const honesty: PlotModel = (input) => {
  const p = { Q: 2, R: 12, q: 2, r: 12, to: 10, ...input }
  const said = (-p.Q + Math.sqrt(p.Q * p.Q + 4 * p.Q * p.R)) / 2, K = said / p.R
  const real = ((1 - K) ** 2 * p.q + K * K * p.r) / (1 - (1 - K) ** 2)
  const bell = (v: number) => Array.from({ length: 121 }, (_, i): Pt => { const x = -p.to + (2 * p.to * i) / 120; return [x, phi(x / Math.sqrt(v)) / Math.sqrt(v)] })
  return { line: bell(real), refs: [{ label: 'what it claims', points: bell(said) }], out: { said: Math.sqrt(said), real: Math.sqrt(real), inside: 100 * (2 * Phi(1.96 * Math.sqrt(said / real)) - 1), gain: K } }
}

export const FILTER_MODELS = { sawtooth, settled, gridcost, together, honesty }
