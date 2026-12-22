import type { PlotModel, Pt } from './plotModels'
import { values } from './stay'

/** det(A − λI) for every λ. It crosses zero at the eigenvalues, or never. */
const charpoly: PlotModel = (input) => {
  const p = { a: 1, b: 0, c: 0, d: 1, lam: 0, from: -2, to: 8, ...input }
  const f = (l: number) => (p.a - l) * (p.d - l) - p.b * p.c
  const [one, two] = values([[p.a, p.b], [p.c, p.d]])
  return {
    line: Array.from({ length: 201 }, (_, i): Pt => { const l = p.from + ((p.to - p.from) * i) / 200; return [l, f(l)] }),
    refs: [{ label: '', points: [[p.from, 0], [p.to, 0]] }],
    dot: [p.lam, f(p.lam)],
    out: { det: f(p.lam), trace: p.a + p.d, whole: p.a * p.d - p.b * p.c, one: one.re, two: two.re, im: one.im },
  }
}

export const STAY_MODELS = { charpoly }
