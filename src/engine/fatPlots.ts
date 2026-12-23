/* Live plots for the nutrition unit on fat: a store carried as fat or as glycogen, hydrogen in a tank, years of a lower LDL, swaps for saturated fat, a blend of two oils, and a zero on a label. */
import type { PlotModel, Pt } from './plotModels'

const xs = (from: number, to: number, n = 60) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
/** Kilograms you'd carry for a store of so many days, as body fat (9 kcal a gram, with little water) and as glycogen (4 kcal a gram, each with 3 g of water). */
const store: PlotModel = (input) => {
  const p = { days: 1, kcal: 2400, most: 60, ...input }, fat = (d: number) => (d * p.kcal) / 9000, gly = (d: number) => (4 * d * p.kcal) / 4000
  return { line: xs(0, p.most).map((d): Pt => [d, fat(d)]), refs: [{ label: 'as glycogen, with its water', points: xs(0, p.most).map((d): Pt => [d, gly(d)]), near: 0.72 * p.most }], dots: [[p.days, fat(p.days)], [p.days, gly(p.days)]], out: { fat: fat(p.days), gly: gly(p.days), days: p.days, more: gly(p.days) - fat(p.days) } }
}
/** Oil in a tank with hydrogen, percent of all fatty acids. done: how far it has gone. fresh: percent of fresh oil stirred in afterwards. Rates are ours; the peak of trans fat is set to what's usual in partly hydrogenated oil, 25 to 45%. */
export function tank(done: number) {
  const t = done >= 100 ? 40 : -4 * Math.log(1 - done / 100), two = 55 * Math.exp(-t), one = 30 * Math.exp(-0.3 * t) + (55 / 0.7) * (Math.exp(-0.3 * t) - Math.exp(-t)), bent = 1 / 3 + (2 / 3) * Math.exp(-1.1 * t), sat = 100 - two - one
  return { two, trans: one * (1 - bent), cis: one * bent, sat }
}
const hydrogen: PlotModel = (input) => {
  const p = { done: 0, fresh: 0, ...input }, mix = (x: number) => { const a = tank(x), b = tank(0), k = p.fresh / 100; return { trans: (1 - k) * a.trans, sat: (1 - k) * a.sat + k * b.sat, two: (1 - k) * a.two + k * b.two } }, now = mix(p.done), firm = (m: { sat: number; trans: number }) => m.sat + 0.6 * m.trans, line = (k: 'trans' | 'sat') => xs(0, 100, 100).map((x): Pt => [x, mix(x)[k]])
  return { line: line('trans'), second: line('sat'), dot: [p.done, now.trans], out: { trans: now.trans, sat: now.sat, two: now.two, firm: firm(now), done: p.done, fresh: p.fresh } }
}
/** Percent less risk after so many years with an LDL that is so many mmol/L lower: the published rule, 22% for each mmol/L over 5 years and 54% over 40. */
export const lessRisk = (mmol: number, years: number) => 100 * (1 - Math.exp(mmol * (-0.249 - 0.0152 * (years - 5))))
const exposure: PlotModel = (input) => {
  const p = { mmol: 1, years: 5, ...input }
  return { line: xs(5, 40, 35).map((y): Pt => [y, lessRisk(p.mmol, y)]), dot: [p.years, lessRisk(p.mmol, p.years)], out: { less: lessRisk(p.mmol, p.years), mmol: p.mmol, years: p.years, mg: p.mmol * 38.67 } }
}
/** Heart disease against the share of energy moved out of saturated fat, from two cohorts: 0.75, 0.85 and 0.91 for every 5% that goes to polyunsaturated fat, monounsaturated fat or whole grains; no clear change for white flour and sugar. */
export const SWAPS = [1, 0.91, 0.85, 0.75]
const swaps: PlotModel = (input) => {
  const p = { to: 0, share: 0, kcal: 2000, ...input }, at = (to: number, s: number) => SWAPS[to] ** (s / 5), names = ['white flour, sugar', 'whole grains', 'monounsaturated', 'polyunsaturated']
  return { line: xs(0, 8).map((s): Pt => [s, at(p.to, s)]), refs: names.map((label, to) => ({ label, points: xs(0, 8).map((s): Pt => [s, at(to, s)]), near: 7.9, after: true })).filter((_, to) => to !== p.to), dot: [p.share, at(p.to, p.share)], out: { risk: at(p.to, p.share), share: p.share, to: p.to, grams: (p.share * p.kcal) / 900 } }
}
/** Saturated fat in a bottle that holds share percent of oil A and the rest of oil B, and in a day's spoons of it. */
const oils: PlotModel = (input) => {
  const p = { share: 100, a: 49.3, b: 16.9, spoons: 3, spoon: 13.6, ...input }, sat = (s: number) => (s * p.a + (100 - s) * p.b) / 100
  return { line: [[0, sat(0)], [100, sat(100)]], dot: [p.share, sat(p.share)], out: { sat: sat(p.share), share: p.share, grams: (p.spoons * p.spoon * sat(p.share)) / 100, spoons: p.spoons, kcal: p.spoons * p.spoon * 8.84 } }
}
/** Grams of trans fat eaten from a food that says 0 g: each serving may hide a little. */
const zeroes: PlotModel = (input) => {
  const p = { hidden: 0.4, eaten: 1, limit: 2.2, ...input }
  return { line: [[0, 0], [10, 10 * p.hidden]], refs: [{ label: 'WHO’s most for a day', points: [[0, p.limit], [0.2, p.limit], [10, p.limit]], near: 0.2, after: true }], dot: [p.eaten, p.eaten * p.hidden], out: { trans: p.eaten * p.hidden, eaten: p.eaten, hidden: p.hidden } }
}
export const FAT_MODELS = { store, hydrogen, exposure, swaps, oils, zeroes } satisfies Record<string, PlotModel>
