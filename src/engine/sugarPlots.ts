/* Live plots for the nutrition unit on carbohydrate: the level after a drink, load, repeats of a meal, stores, sweeteners, and death by share of carbohydrate. */
import { seeded } from './filters'
import { bell } from './longrun'
import type { PlotModel, Pt } from './plotModels'

/** Minutes, and mg of glucose in a decilitre. made: how much insulin the pancreas can make, listen: how well the cells answer it, both in percent of a healthy person. Made-up equations, tuned to give the usual numbers. */
export function afterDrink(made: number, listen: number, drink = 75, last = 180) {
  let G = 90, X = 10
  const insulin = () => (made / 100) * (10 + 1.1 * Math.max(0, G - 85)), step = (come: number) => { const s = (listen / 100) * (X += (insulin() - X) / 25); G += come + 2.3 * Math.exp(-0.035 * s) - (0.0085 + 0.00075 * s) * G - 0.012 * Math.max(0, G - 200) }
  for (let i = 0; i < 1500; i++) step(0)
  const line: Pt[] = [], hormone: Pt[] = []
  for (let t = 0; t <= last; t++) { if (t % 3 === 0) { line.push([t, G]); hormone.push([t, insulin()]) } step((5.2 * drink * t * Math.exp(-t / 30)) / 900) }
  return { line, hormone }
}
const y = (l: Pt[], x: number) => l.find((p) => p[0] >= x)![1], top = (l: Pt[]) => l.reduce((a, b) => (b[1] > a[1] ? b : a))
/** Set your own, and a patient's in wm and wl if there is one: then their curve is the dashed one. */
const tolerance: PlotModel = (input) => {
  const p = { made: 100, listen: 100, drink: 75, wm: -1, wl: -1, ...input }, { line, hormone } = afterDrink(p.made, p.listen, p.drink), who = p.wm < 0 ? undefined : afterDrink(p.wm, p.wl, p.drink), off = who ? Math.max(...line.map((q, i) => Math.abs(q[1] - who.line[i][1]))) : 0, offI = who ? Math.max(...hormone.map((q, i) => Math.abs(q[1] - who.hormone[i][1]))) : 0
  return { line, second: hormone, refs: who && [{ label: 'the patient', points: who.line, near: 120, after: true }], out: { fast: line[0][1], peak: top(line)[1], at: top(line)[0], two: y(line, 120), insulin: top(hormone)[1], insulin0: hormone[0][1], off, offI, who: who ? top(who.hormone)[1] : 0 } }
}
/** Glycaemic index, and grams of available carbohydrate in 100 g as eaten. */
export const LOADED = [
  { name: 'watermelon', gi: 76, c: 7.15 },
  { name: 'boiled beans', gi: 47, c: 14.3 },
  { name: 'soft drink', gi: 59, c: 10.4 },
  { name: 'white rice', gi: 73, c: 27.8 },
  { name: 'pounded yam', gi: 85, c: 25.3 },
]
const load: PlotModel = (input) => {
  const p = { food: 0, g: 100, gi: -1, c: -1, most: 500, ...input }, f = LOADED[p.food], gi = p.gi < 0 ? f.gi : p.gi, c = p.c < 0 ? f.c : p.c, at = (g: number) => (gi * g * c) / 1e4, xs = Array.from({ length: 51 }, (_, i) => (i * p.most) / 50), flat = (v: number) => xs.map((x): Pt => [x, v])
  return { line: xs.map((g): Pt => [g, at(g)]), refs: [{ label: 'high', points: flat(20), near: 0.02 * p.most, after: true }, { label: 'low', points: flat(10), near: 0.9 * p.most, below: true }], dot: [p.g, at(p.g)], out: { gl: at(p.g), carb: (p.g * c) / 100, gi, g: p.g, food: p.food } }
}
/** The rise after 50 g of carbohydrate: glucose, and a food with this index. Area in proportion to the index; the shape is ours. */
const response: PlotModel = (input) => {
  const p = { gi: 50, late: 40, ...input }, wave = (t: number, k: number, area: number) => (area * t * Math.exp(-t / k)) / (k * k * (1 - (1 + 120 / k) * Math.exp(-120 / k))), xs = Array.from({ length: 121 }, (_, i) => i), A = 4500, food = xs.map((t): Pt => [t, wave(t, p.late, (A * p.gi) / 100)]), pure = xs.map((t): Pt => [t, wave(t, 30, A)])
  return { line: food, areaTo: 120, refs: [{ label: 'glucose', points: pure, near: 42, after: true }], out: { gi: p.gi, peak: top(food)[1], at: top(food)[0], area: (A * p.gi) / 100, pure: A, late: p.late } }
}
/** Two breakfasts, each eaten n times by the same person. a, b: the true rises. swing: how much the same breakfast differs from day to day. */
const breakfasts: PlotModel = (input) => {
  const p = { n: 1, a: 45, b: 35, swing: 15, seed: 3, ...input }, dice = seeded(p.seed), days = Array.from({ length: 20 }, () => [p.a + p.swing * bell(dice), p.b + p.swing * bell(dice)]).slice(0, p.n), mean = (k: number) => days.reduce((s, d) => s + d[k], 0) / days.length, run = (k: number) => days.map((_, i): Pt => [i + 1, days.slice(0, i + 1).reduce((s, d) => s + d[k], 0) / (i + 1)])
  return { line: run(0), dots: days.map((d, i): Pt => [i + 1, d[0]]), refs: [{ label: '', points: run(1) }], out: { a: mean(0), b: mean(1), gap: mean(0) - mean(1), off: p.swing * Math.sqrt(2 / p.n), n: p.n } }
}
/** A made-up day on a sensor: three meals, a reading every five minutes. limit: a line you draw. */
const wornday: PlotModel = (input) => {
  const p = { limit: 140, seed: 5, big: 62, ...input }, dice = seeded(p.seed), meals: [number, number, number][] = [[7.5, 38, 0.62], [13, p.big, 0.7], [16.5, 14, 0.5], [20, 44, 0.75]]
  let drift = 0
  const line = Array.from({ length: 289 }, (_, i): Pt => { const h = i / 12; drift = 0.9 * drift + 1.3 * bell(dice); return [h, 88 + drift + 6 * Math.exp(-((h - 5.5) ** 2) / 3) + meals.reduce((a, [at, up, k]) => { const u = h - at; return u > 0 ? a + (up * u * Math.exp(1 - u / k)) / k : a }, 0)] }), over = line.filter((q) => q[1] > p.limit).length
  return { line, refs: [{ label: 'your line', points: [[0, p.limit], [1, p.limit], [24, p.limit]], near: 1, after: true }], out: { over: (100 * over) / line.length, minutes: over * 5, mean: line.reduce((a, q) => a + q[1], 0) / line.length, top: top(line)[1], limit: p.limit } }
}
/** Grams of glycogen in the liver. use: grams an hour that the brain and the blood cells take. fresh: how much of it the liver makes anew, percent. */
const liver: PlotModel = (input) => {
  const p = { full: 100, use: 8, fresh: 0, h: 0, ...input }, net = p.use * (1 - p.fresh / 100), left = (h: number) => Math.max(0, p.full - net * h), xs = Array.from({ length: 97 }, (_, i) => i / 2)
  return { line: xs.map((h): Pt => [h, left(h)]), dot: [p.h, left(p.h)], out: { left: left(p.h), empty: net > 0 ? p.full / net : 9999, h: p.h, fresh: p.fresh, net } }
}
/** Cans a day until the acceptable daily intake is used up. */
const cans: PlotModel = (input) => {
  const p = { kg: 70, mg: 200, adi: 40, ...input }, xs = Array.from({ length: 91 }, (_, i) => 10 + i), n = (kg: number) => (p.adi * kg) / p.mg
  return { line: xs.map((k): Pt => [k, n(k)]), dot: [p.kg, n(p.kg)], out: { cans: n(p.kg), most: p.adi * p.kg, kg: p.kg, mg: p.mg } }
}
/** Hazard of death against the share of energy from carbohydrate: drawn by us through the published points (1.20 below 40%, 1 at 50 to 55%, 1.23 above 70%). */
export const hazard = (share: number) => (share < 52.5 ? 1 + 0.2 * ((52.5 - share) / 17.5) ** 2 : 1 + 0.23 * ((share - 52.5) / 20) ** 2)
const deaths: PlotModel = (input) => {
  const p = { share: 30, kcal: 2000, ...input }, xs = Array.from({ length: 61 }, (_, i) => 20 + i)
  return { line: xs.map((x): Pt => [x, hazard(x)]), refs: [{ label: 'the lowest', points: [[30, 1], [33, 1], [80, 1]], near: 33, below: true }], dot: [p.share, hazard(p.share)], out: { hr: hazard(p.share), share: p.share, grams: (p.share * p.kcal) / 400 } }
}
export const SUGAR_MODELS = { tolerance, load, 'gi-rise': response, breakfasts, wornday, liver, cans, deaths } satisfies Record<string, PlotModel>
