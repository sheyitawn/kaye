/* Live plots for the nutrition unit on digestion: oil in droplets, acid and base, water through the gut, and what the kidneys give back. */
import type { PlotModel, Pt } from './plotModels'

/** ml of oil as one ball; every halving makes each drop into eight of half the width, and doubles the surface. */
export function drops(ml: number, halved: number) { const v = ml * 1e-6, d = Math.cbrt((6 * v) / Math.PI) / 2 ** halved; return { d: d * 1000, area: (6 * v) / d, count: 8 ** halved } }
const droplets: PlotModel = (input) => {
  const p = { ml: 10, halved: 0, ...input }, xs = Array.from({ length: 141 }, (_, i) => i / 10), o = drops(p.ml, p.halved)
  return { line: xs.map((x): Pt => [x, drops(p.ml, x).area]), dot: [p.halved, o.area], out: { ...o, halved: p.halved, cm2: o.area * 1e4 } }
}
/** The pH once `ml` of a base with 0.1 mol of bicarbonate a litre has met 100 ml of acid. Carbon dioxide stays as in blood; food would soften it all. */
export function mixed(start: number, ml: number) { const x = (0.1 * 10 ** -start - 1e-4 * ml) / (0.1 + ml / 1000), h = (x + Math.sqrt(x * x + 4 * 9.5e-10)) / 2; return -Math.log10(h) }
const acidity: PlotModel = (input) => {
  const p = { start: 2, ml: 0, ...input }, xs = Array.from({ length: 161 }, (_, i) => i / 4)
  return { line: xs.map((x): Pt => [x, mixed(p.start, x)]), refs: [{ label: 'neutral', points: [[0, 7], [1, 7], [40, 7]], near: 1, below: true }], dot: [p.ml, mixed(p.start, p.ml)], out: { ph: mixed(p.start, p.ml), acid: 100 * 10 ** -p.start, times: 10 ** (7 - p.start), ml: p.ml } }
}
/** Litres of water a day that come into the small intestine, the percent it takes back, and the percent the large intestine takes of the rest. */
const waters: PlotModel = (input) => {
  const p = { into: 9, small: 90, large: 85, ...input }, reach = (x: number) => p.into * (1 - x / 100), xs = Array.from({ length: 51 }, (_, i) => 50 + i)
  return { line: xs.map((x): Pt => [x, reach(x) * (1 - p.large / 100)]), refs: [{ label: 'reaches the large intestine', points: xs.map((x): Pt => [x, reach(x)]), near: 68, after: true }], dot: [p.small, reach(p.small) * (1 - p.large / 100)], out: { reach: reach(p.small), leave: reach(p.small) * (1 - p.large / 100), small: p.small } }
}
/** Litres filtered a day and the percent given back: what's left is urine. */
const returned: PlotModel = (input) => {
  const p = { filtered: 150, back: 99, ...input }, xs = Array.from({ length: 51 }, (_, i) => 95 + i / 10), urine = (x: number) => p.filtered * (1 - x / 100)
  return { line: xs.map((x): Pt => [x, urine(x)]), refs: [{ label: 'least the body needs', points: [[95, 0.5], [97.5, 0.5], [100, 0.5]], near: 97.5 }], dot: [p.back, urine(p.back)], out: { urine: urine(p.back), hour: p.filtered / 24, minute: (p.filtered * 1000) / 1440, times: p.filtered / 5 } }
}
/** What's left in the stomach, in percent. The half times are measured (44 and 162 minutes); the shape in between is drawn by us. */
const emptying: PlotModel = (input) => {
  const p = { t: 0, thin: 44, thick: 162, ...input }, soup = (t: number) => 100 * 0.5 ** (t / p.thin), solid = (t: number) => 100 * 0.5 ** ((t / p.thick) ** 1.8), xs = Array.from({ length: 101 }, (_, i) => i * 3)
  return { line: xs.map((t): Pt => [t, solid(t)]), refs: [{ label: 'the liquid', points: xs.map((t): Pt => [t, soup(t)]), near: 60, after: true }], dot: [p.t, solid(p.t)], out: { solid: solid(p.t), soup: soup(p.t), t: p.t } }
}
/** Made-up numbers. From the acid down to the cells through the mucus: the base in it lifts the pH on the way. slime, base: percent of normal. */
const mucus: PlotModel = (input) => {
  const p = { slime: 100, base: 100, acid: 2, ...input }, at = (x: number) => Math.min(7, p.acid + 0.065 * x * (p.base / 100)), xs = Array.from({ length: 101 }, (_, i) => (i * p.slime) / 100)
  return { line: xs.map((x): Pt => [x, at(x)]), refs: [{ label: 'where the cells feel well', points: [[0, 6.5], [2, 6.5], [150, 6.5]], near: 150 }], dot: [p.slime, at(p.slime)], out: { cells: at(p.slime), slime: p.slime, base: p.base } }
}
/** Two ways through the wall: slipping straight through grows without end, carriers have a top speed. top: grams an hour with all carriers busy. */
const uptake: PlotModel = (input) => {
  const p = { c: 5, top: 120, half: 10, slip: 0.6, ...input }, xs = Array.from({ length: 101 }, (_, i) => i), door = (c: number) => (p.top * c) / (p.half + c)
  return { line: xs.map((c): Pt => [c, door(c)]), refs: [{ label: 'slipping straight through', points: xs.map((c): Pt => [c, p.slip * c]), near: 55, below: true }], dot: [p.c, door(p.c)], out: { rate: door(p.c), slip: p.slip * p.c, busy: (100 * door(p.c)) / p.top, c: p.c } }
}
/** Made-up shape: fat in the blood after a fatty meal. half: hours in which half of it is taken out. */
const cleared: PlotModel = (input) => {
  const p = { t: 0, half: 2, ...input }, a = Math.LN2 / p.half, b = Math.LN2 / 0.9, raw = (t: number) => Math.exp(-a * t) - Math.exp(-b * t), peak = Math.log(b / a) / (b - a), y = (t: number) => (100 * raw(t)) / raw(peak), xs = Array.from({ length: 141 }, (_, i) => i / 10)
  return { line: xs.map((t): Pt => [t, y(t)]), dot: [p.t, y(p.t)], out: { left: y(p.t), peak, t: p.t } }
}
export const GUT_MODELS = { droplets, acidity, waters, returned, emptying, mucus, uptake, cleared } satisfies Record<string, PlotModel>
