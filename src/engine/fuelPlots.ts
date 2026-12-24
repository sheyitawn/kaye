/* Live plots for the nutrition unit on the engine: kilograms of ATP in a day, a hump an enzyme lowers, a helper that runs out, ATP from a fatty acid, where the liver's sugar comes from as a fast goes on, sugar that overflows into fat, a day's fat in and out, alcohol in the blood, and the healthy-looking glass. */
import type { PlotModel, Pt } from './plotModels'

const xs = (from: number, to: number, n = 60) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
/** Kilograms of ATP made per litre of oxygen used, for sugar at 36 ATP a glucose. */
export const ATP_PER_LITRE = 0.136
/** ATP turned over in a day: 360 litres of oxygen at rest, and so many litres a minute extra for so many hours. */
const coins: PlotModel = (input) => {
  const p = { hours: 0, rate: 1.5, kg: 70, rest: 360, ...input }, o2 = (h: number) => p.rest + 60 * p.rate * h, at = (h: number) => ATP_PER_LITRE * o2(h)
  return { line: xs(0, 4, 8).map((h): Pt => [h, at(h)]), refs: [{ label: 'body weight', points: [[0, p.kg], [3.98, p.kg], [4, p.kg]], near: 3.98, below: false }], dot: [p.hours, at(p.hours)], out: { kg: at(p.hours), o2: o2(p.hours), times: at(p.hours) / 0.07, hours: p.hours, rate: p.rate, weight: p.kg } }
}
/** Energy along a reaction, in kJ per mole. An enzyme takes `low` off the hump; the start and the end stay where they are. */
const hump: PlotModel = (input) => {
  const p = { low: 0, ...input }, at = (x: number, low: number) => { const slope = -20 / (1 + Math.exp(-14 * (x - 0.62))), top = 80 - low; return slope + (top + 5) * Math.exp(-((x - 0.45) ** 2) / 0.018) }
  return { line: xs(0, 1, 80).map((x): Pt => [x, at(x, p.low)]), refs: [{ label: 'without the enzyme', points: xs(0, 1, 80).map((x): Pt => [x, at(x, 0)]), near: 0.55, after: true }], out: { hump: 80 - p.low, faster: Math.exp(p.low / 2.58), drop: 20, low: p.low } }
}
/** Speed of a reaction in percent of the most it can do, against the vitamin on offer (1 is a day's need). Half speed at a tenth of the need. */
const helper: PlotModel = (input) => {
  const p = { dose: 0.1, ...input }, at = (d: number) => (100 * d) / (0.1 + d)
  return { line: xs(0, 5, 200).map((d): Pt => [d, at(d)]), refs: [{ label: 'a day’s need', points: [[1, 0], [1, 100]], near: 1, after: true }], dot: [p.dose, at(p.dose)], out: { speed: at(p.dose), more: at(2 * p.dose) - at(p.dose), dose: p.dose } }
}
/** ATP from one saturated fatty acid with an even number of carbons. */
export const fromFat = (n: number) => 7 * n - 6
const chainlen: PlotModel = (input) => {
  const p = { n: 4, ...input }, o2 = 1.5 * p.n - 1
  return { line: [[4, fromFat(4)], [24, fromFat(24)]], refs: [{ label: 'one glucose: 32', points: [[4, 32], [14, 32], [24, 32]], near: 14, after: true }], dot: [p.n, fromFat(p.n)], out: { atp: fromFat(p.n), cuts: p.n / 2 - 1, pieces: p.n / 2, o2, per: fromFat(p.n) / o2, gram: fromFat(p.n) / (14.03 * p.n + 32) / (32 / 180.2), n: p.n } }
}
/** Percent of the liver's sugar that's newly made, measured after 14, 22 and 42 hours without food. Straight lines in between. */
export const NEWLY: Pt[] = [[14, 47], [22, 67], [42, 93]]
export const newAt = (h: number) => { const k = h <= 22 ? 0 : 1, [[a, u], [b, v]] = [NEWLY[k], NEWLY[k + 1]]; return u + ((v - u) * (h - a)) / (b - a) }
const newmade: PlotModel = (input) => {
  const p = { hour: 14, ...input }
  return { line: xs(14, 42, 28).map((h): Pt => [h, newAt(h)]), dots: NEWLY, dot: [p.hour, newAt(p.hour)], out: { made: newAt(p.hour), store: 100 - newAt(p.hour), hour: p.hour } }
}
/** Grams of fat made from sugar that's neither burnt nor stored: nothing until the glycogen stores are full, then 150 g from every 475 g. */
export const spill = (sugar: number, room: number) => Math.max(0, sugar - room) * (150 / 475)
const overflow: PlotModel = (input) => {
  const p = { extra: 200, days: 1, room: 500, ...input }, at = (d: number) => spill(p.extra * d, p.room)
  return { line: xs(0, 10, 100).map((d): Pt => [d, at(d)]), dot: [p.days, at(p.days)], out: { fat: at(p.days), stored: Math.min(p.room, p.extra * p.days), full: p.room / p.extra, days: p.days, extra: p.extra, room: p.room } }
}
/** Fat in and out over one day for somebody who burns 2,400 kcal, 360 of them from protein. Sugar is burnt first; fat fills up what's left. */
export function dayOf(carb: number, fat: number) {
  const left = 2400 - 360, burnt = Math.max(0, (left - 4 * carb) / 9), made = spill(Math.max(0, carb - left / 4), 0)
  return { burnt, made, bal: fat - burnt + made, kcal: 360 + 4 * carb + 9 * fat }
}
const spared: PlotModel = (input) => {
  const p = { carb: 250, fat: 70, ...input }, now = dayOf(p.carb, p.fat)
  return { line: xs(100, 500, 80).map((c): Pt => [c, dayOf(c, p.fat).bal]), refs: [{ label: 'no change', points: [[100, 0], [499, 0], [500, 0]], near: 499 }], dot: [p.carb, now.bal], out: { bal: now.bal, burnt: now.burnt, made: now.made, kcal: now.kcal, carb: p.carb, fat: p.fat } }
}
/** Grams of alcohol in a 60 cl bottle of beer at 5%. */
export const BOTTLE = 600 * 0.05 * 0.789
/** Alcohol in the blood in grams per litre. All of it counts as drunk and taken up at hour 0; who: 0 for 0.7 litres per kilogram, 1 for 0.6. */
const drinks: PlotModel = (input) => {
  const p = { bottles: 2, kg: 70, who: 0, rate: 0.15, hours: 0, ...input }, top = (p.bottles * BOTTLE) / ((p.who ? 0.6 : 0.7) * p.kg), at = (h: number) => Math.max(0, top - p.rate * h)
  return { line: xs(0, 16, 160).map((h): Pt => [h, at(h)]), refs: [{ label: 'limit for drivers', points: [[0, 0.5], [15.9, 0.5], [16, 0.5]], near: 15.9 }], dot: [p.hours, at(p.hours)], out: { now: at(p.hours), top, gone: top / p.rate, legal: Math.max(0, (top - 0.5) / p.rate), grams: p.bottles * BOTTLE, hours: p.hours, bottles: p.bottles, kg: p.kg, who: p.who } }
}
/** The death rate of light drinkers divided by that of 'non-drinkers', when some of those gave up because they were ill, and light drinkers live more healthily anyway. truth: what the glass itself does. */
const quitters: PlotModel = (input) => {
  const p = { ex: 0, sick: 1.5, fit: 0, truth: 1.05, ...input }, at = (e: number) => (p.truth * (1 - p.fit / 100)) / (1 - e / 100 + (e / 100) * p.sick)
  return { line: xs(0, 60).map((e): Pt => [e, at(e)]), refs: [{ label: 'no difference', points: [[0, 1], [59.8, 1], [60, 1]], near: 59.8 }], dot: [p.ex, at(p.ex)], out: { seen: at(p.ex), truth: p.truth, off: 100 * (at(p.ex) - 1), ex: p.ex, fit: p.fit, sick: p.sick } }
}
export const FUEL_MODELS = { coins, hump, helper, chainlen, newmade, overflow, spared, drinks, quitters } satisfies Record<string, PlotModel>
