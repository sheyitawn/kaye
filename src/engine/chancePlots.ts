/* Live plots for maths units 6 to 10: what a base rate does, tries until one works, too much agreement, noise that averages out, wear, and moments. */
import { Phi } from './curves'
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

/** How far off the average of n readings is, if each has its own noise and all share one more error. */
const fading: PlotModel = (input) => {
  const p = { own: 4, shared: 0, n: 1, to: 50, ...input }
  const at = (n: number) => Math.sqrt(p.own ** 2 / n + p.shared ** 2)
  return { line: Array.from({ length: p.to }, (_, i): Pt => [i + 1, at(i + 1)]), refs: p.shared ? [{ label: 'shared error', points: [[1, p.shared], [p.to, p.shared]] }] : [], dot: [p.n, at(p.n)], out: { n: p.n, off: at(p.n) } }
}

/** How likely a thing that has lasted until now fails in the next moment, in percent per hour (Weibull). */
const hazard: PlotModel = (input) => {
  const p = { k: 1, scale: 100, at: 50, to: 200, ...input }
  const at = (t: number) => 100 * (p.k / p.scale) * (t / p.scale) ** (p.k - 1)
  return { line: span(p.to / 200, p.to, at), dot: [p.at, at(p.at)], out: { rate: at(p.at), at: p.at } }
}

/** E(e^(tX)) and the polynomial that the first few moments make. which: 0 a wait with average 1, 1 the bell, 2 heads in two tosses. */
const fingerprint: PlotModel = (input) => {
  const p = { which: 0, terms: 1, t: 0.5, from: -1, to: 0.8, ...input }
  const whole = [(t: number) => 1 / (1 - t), (t: number) => Math.exp((t * t) / 2), (t: number) => ((1 + Math.exp(t)) / 2) ** 2][p.which]
  // Each moment already divided by n!.
  const coefficient = (n: number) => { let c = 1; for (let i = 1; i <= n; i++) c /= i; return p.which === 0 ? 1 : p.which === 2 ? (n ? (0.5 + 2 ** n / 4) * c : 1) : n % 2 ? 0 : 2 ** (-n / 2) / Array.from({ length: n / 2 }, (_, i) => i + 1).reduce((a, b) => a * b, 1) }
  const part = (t: number) => Array.from({ length: p.terms + 1 }, (_, n) => coefficient(n) * t ** n).reduce((a, b) => a + b, 0)
  return { line: span(p.from, p.to, whole), refs: [{ label: 'from the moments', points: span(p.from, p.to, part) }], dot: [p.t, whole(p.t)], out: { whole: whole(p.t), part: part(p.t), terms: p.terms } }
}

/** Two readings of the same thing, mixed with the shares w and 1 − w. s1, s2: their spreads; rho: how linked their errors are. */
const linkmix: PlotModel = (input) => {
  const p = { w: 0.5, s1: 1, s2: 2, rho: 0, ...input }
  const at = (w: number) => Math.sqrt(Math.max(0, (w * p.s1) ** 2 + ((1 - w) * p.s2) ** 2 + 2 * w * (1 - w) * p.rho * p.s1 * p.s2))
  const cov = p.rho * p.s1 * p.s2
  const best = (p.s2 ** 2 - cov) / (p.s1 ** 2 + p.s2 ** 2 - 2 * cov)
  return { line: span(-0.5, 1.5, at), dot: [p.w, at(p.w)], out: { off: at(p.w), w: p.w, best, least: at(best) } }
}

/** The chance (in percent) that a part is from the good batch, once it has lasted t hours. good, bad: average lifetimes; p: share of good ones. */
const older: PlotModel = (input) => {
  const p = { good: 2000, bad: 400, p: 0.5, t: 0, to: 2000, ...input }
  const at = (t: number) => { const [g, b] = [p.p * Math.exp(-t / p.good), (1 - p.p) * Math.exp(-t / p.bad)]; return (100 * g) / (g + b) }
  return { line: span(0, p.to, at), dot: [p.t, at(p.t)], out: { belief: at(p.t), t: p.t } }
}

/** What is guaranteed beyond k spreads, in percent: by the average distance (Markov), by the spread (Chebyshev), by Chernoff for the bell, and what the bell really has out there. */
const limits: PlotModel = (input) => {
  const p = { k: 2, from: 1, to: 4, ...input }
  const [markov, chebyshev, chernoff, truth] = [(k: number) => Math.min(100, (100 * Math.sqrt(2 / Math.PI)) / k), (k: number) => Math.min(100, 100 / k ** 2), (k: number) => Math.min(100, 200 * Math.exp((-k * k) / 2)), (k: number) => 200 * Phi(-k)]
  return { line: span(p.from, p.to, truth), refs: [{ label: 'Markov', points: span(p.from, p.to, markov) }, { label: 'Chebyshev', points: span(p.from, p.to, chebyshev) }, { label: 'Chernoff', points: span(p.from, p.to, chernoff) }], dot: [p.k, truth(p.k)], out: { k: p.k, markov: markov(p.k), chebyshev: chebyshev(p.k), chernoff: chernoff(p.k), truth: truth(p.k) } }
}

/** Chernoff's limit for a bell beyond a spreads on both sides, in percent, for every choice of t. */
const chernoff: PlotModel = (input) => {
  const p = { a: 3, t: 1, from: 0.5, to: 5, ...input }
  const at = (t: number) => 200 * Math.exp((t * t) / 2 - p.a * t)
  return { line: span(p.from, p.to, at), dot: [p.t, at(p.t)], out: { t: p.t, limit: at(p.t), best: at(p.a), truth: 200 * Phi(-p.a) } }
}

/** How many are there at once, if `rate` arrive per hour and each stays `stay` hours on average (without memory). Nobody at the start. */
const filling: PlotModel = (input) => {
  const p = { rate: 12, stay: 0.5, at: 1, to: 6, ...input }
  const f = (t: number) => p.rate * p.stay * (1 - Math.exp(-t / p.stay))
  return { line: span(0, p.to, f), refs: [{ label: 'in the long run', points: [[0, p.rate * p.stay], [p.to, p.rate * p.stay]] }], dot: [p.at, f(p.at)], out: { there: f(p.at), end: p.rate * p.stay, at: p.at } }
}

export const CHANCE_MODELS = { posterior, atleast, jury, fading, hazard, fingerprint, linkmix, older, limits, chernoff, filling }
