/* Live plots for maths unit 6: what a base rate does, tries until one works, and too much agreement. */
import type { PlotModel, Pt } from './plotModels'

const span = (from: number, to: number, f: (x: number) => number, n = 200): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const x = from + ((to - from) * i) / n; return [x, f(x)] })

/** The same detector at every base rate. All in percent. */
const posterior: PlotModel = (input) => {
  const p = { hit: 95, wrong: 5, prior: 2, ...input }
  const after = (x: number) => (100 * x * p.hit) / (x * p.hit + (100 - x) * p.wrong)
  return { line: span(0, 100, (x) => (x === 0 ? 0 : after(x)), 400), refs: [{ label: '', points: [[0, 0], [100, 100]] }], dot: [p.prior, after(p.prior)], out: { prior: p.prior, after: after(p.prior), ratio: p.hit / p.wrong } }
}

/** The chance that at least one of n tries works, each with a chance of p percent. */
const atleast: PlotModel = (input) => {
  const p = { p: 30, n: 5, to: 20, ...input }
  const at = (n: number) => 100 * (1 - (1 - p.p / 100) ** n)
  return { line: Array.from({ length: p.to + 1 }, (_, n): Pt => [n, at(n)]), stems: true, dot: [p.n, at(p.n)], out: { n: p.n, chance: at(p.n) } }
}

/** All n sensors say yes. With a small chance `shared` something makes all of them say yes, whatever is there. */
const jury: PlotModel = (input) => {
  const p = { prior: 10, right: 90, wrong: 30, shared: 2, n: 5, to: 20, ...input }
  const s = p.shared / 100
  const at = (n: number) => {
    const yes = p.prior * (s + (1 - s) * (p.right / 100) ** n)
    const no = (100 - p.prior) * (s + (1 - s) * (p.wrong / 100) ** n)
    return (100 * yes) / (yes + no)
  }
  return { line: Array.from({ length: p.to + 1 }, (_, n): Pt => [n, at(n)]), stems: true, dot: [p.n, at(p.n)], out: { n: p.n, belief: at(p.n) } }
}

export const CHANCE_MODELS = { posterior, atleast, jury }
