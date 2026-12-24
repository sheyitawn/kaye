/* Live plots for the nutrition unit on protein: a wall taken down and rebuilt, nitrogen in and out, how many people an amount covers, grams for a body weight, pressures along a small blood vessel, a small and a big meal over twelve hours, a day shared out over meals, and a powder that cheats the test. */
import { Phi } from './curves'
import type { PlotModel, Pt } from './plotModels'

const xs = (from: number, to: number, n = 60) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
/** Kilograms of protein in a body after so many days of building and breaking down so many grams. */
const rebuild: PlotModel = (input) => {
  const p = { build: 250, down: 250, days: 30, start: 14, ...input }, at = (d: number) => p.start + (d * (p.build - p.down)) / 1000
  return { line: xs(0, 60).map((d): Pt => [d, at(d)]), refs: [{ label: 'where you began', points: [[0, p.start], [2, p.start], [60, p.start]], near: 2, after: true }], dot: [p.days, at(p.days)], out: { left: at(p.days), change: 1000 * (at(p.days) - p.start), net: p.build - p.down, n: (p.build - p.down) / 6.25, days: p.days, build: p.build, down: p.down } }
}
/** Nitrogen balance in grams a day: a 6.25th of the protein eaten, less the urea nitrogen in a day's urine and 4 g for all other losses. */
const nitrogen: PlotModel = (input) => {
  const p = { protein: 60, uun: 8, ...input }, at = (g: number) => g / 6.25 - (p.uun + 4)
  return { line: xs(0, 160, 40).map((g): Pt => [g, at(g)]), refs: [{ label: 'in balance', points: [[0, 0], [160, 0]], near: 158 }], dot: [p.protein, at(p.protein)], out: { bal: at(p.protein), eaten: p.protein / 6.25, lost: p.uun + 4, tissue: at(p.protein) * 6.25, protein: p.protein, uun: p.uun } }
}
/** Percent of healthy adults whose need is met by so many grams per kilogram: needs spread like a bell on a log scale, half of them under 0.65 and 97.5% under 0.83. */
export const metBy = (g: number) => 100 * Phi(Math.log(g / 0.65) / (Math.log(0.83 / 0.65) / 1.96))
const covered: PlotModel = (input) => {
  const p = { per: 0.5, kg: 70, ...input }
  return { line: xs(0.4, 1.1, 70).map((g): Pt => [g, metBy(g)]), dot: [p.per, metBy(p.per)], out: { met: metBy(p.per), per: p.per, day: p.per * p.kg, kg: p.kg, short: 100 - metBy(p.per) } }
}
/** Grams a day for a body weight, at so many grams per kilogram. */
const howmuch: PlotModel = (input) => {
  const p = { kg: 70, per: 0.8, ...input }, line = (per: number) => [[40, 40 * per], [110, 110 * per]] as Pt[]
  return { line: line(p.per), refs: [{ label: '0.8 for everyone', points: line(0.8), near: 109.9 }], dot: [p.kg, p.kg * p.per], out: { day: p.kg * p.per, kg: p.kg, per: p.per, kcal: 4 * p.kg * p.per, eggs: (p.kg * p.per) / 6 } }
}
/** Pressures along a capillary in mm Hg: the blood's push falls from 35 to 18, the pull of its proteins stays the same all along. */
const leak: PlotModel = (input) => {
  const p = { pull: 25, at: 0, ...input }, push = (x: number) => 35 - 0.17 * x, turn = Math.max(0, Math.min(100, (35 - p.pull) / 0.17))
  return { line: xs(0, 100, 20).map((x): Pt => [x, push(x)]), refs: [{ label: 'pull of the proteins', points: [[0, p.pull], [100, p.pull]], near: 99 }], dot: [p.at, push(p.at)], out: { net: push(p.at) - p.pull, first: 35 - p.pull, last: 18 - p.pull, mean: 26.5 - p.pull, out: turn, pull: p.pull, at: p.at } }
}
/** Grams of a meal's protein that have reached the blood after so many hours, from one trial: 51, 62 and 66% of 25 g and 26, 44 and 53% of 100 g after 4, 8 and 12 hours. Straight lines in between. */
const SEEN: Record<number, number[]> = { 25: [0, 51, 62, 66], 100: [0, 26, 44, 53] }
export const arrived = (dose: 25 | 100, h: number) => { const k = Math.min(2, Math.floor(h / 4)), [a, b] = SEEN[dose].slice(k); return a + ((b - a) * (h - 4 * k)) / 4 }
const appear: PlotModel = (input) => {
  const p = { hour: 4, big: 0, ...input }, dose = p.big ? 100 : 25, other = p.big ? 25 : 100, line = (d: 25 | 100) => xs(0, 12, 48).map((h): Pt => [h, (d * arrived(d, h)) / 100])
  return { line: line(dose), refs: [{ label: `${other} g`, points: line(other), near: p.big ? 11.8 : 9 }], dots: [4, 8, 12].flatMap((h) => ([25, 100] as const).map((d): Pt => [h, (d * arrived(d, h)) / 100])), dot: [p.hour, (dose * arrived(dose, p.hour)) / 100], out: { grams: (dose * arrived(dose, p.hour)) / 100, share: arrived(dose, p.hour), hour: p.hour, big: p.big, dose } }
}
/** Grams per kilogram in a day against the number of meals, with the same amount at each. */
const sittings: PlotModel = (input) => {
  const p = { meals: 2, grams: 20, kg: 70, ...input }, at = (m: number) => (m * p.grams) / p.kg
  return { line: [[0, 0], [6, at(6)]], refs: [{ label: '1.6 g/kg', points: [[0, 1.6], [0.1, 1.6], [6, 1.6]], near: 0.1, after: true }, { label: '2.2 g/kg', points: [[0, 2.2], [0.1, 2.2], [6, 2.2]], near: 0.1, after: true }], dot: [p.meals, at(p.meals)], out: { total: at(p.meals), each: p.grams / p.kg, day: p.meals * p.grams, meals: p.meals, grams: p.grams, kg: p.kg } }
}
/** What a nitrogen test reads when part of a protein powder is swapped for something cheap. n: percent of nitrogen in the cheap stuff. */
export const CHEAP = [['taurine', 11.19], ['glycine', 18.66], ['melamine', 66.64]] as const
const spiked: PlotModel = (input) => {
  const p = { share: 0, real: 80, kind: 0, ...input }, n = CHEAP[p.kind][1], true_ = (s: number) => ((100 - s) * p.real) / 100, test = (s: number) => true_(s) + (s * n * 6.25) / 100
  return { line: xs(0, 40, 40).map((s): Pt => [s, test(s)]), refs: [{ label: 'protein that’s really in it', points: xs(0, 40, 40).map((s): Pt => [s, true_(s)]), near: 1, below: true }], dot: [p.share, test(p.share)], dots: [[p.share, true_(p.share)]], out: { test: test(p.share), real: true_(p.share), gap: test(p.share) - true_(p.share), share: p.share, kind: p.kind } }
}
export const PROTEIN_MODELS = { rebuild, nitrogen, covered, howmuch, leak, appear, sittings, spiked } satisfies Record<string, PlotModel>
