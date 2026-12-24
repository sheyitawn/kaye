/* Live plots for the nutrition unit on water and salt: a day's water turnover, weight lost in sweat, sodium thinned out by drinking, blood pressure against salt, a slope blurred by poor measuring, acid against breathing, two pressures and their classes, a home-made drink against diarrhoea, and salt and the DASH diet together. */
import type { PlotModel, Pt } from './plotModels'
import { PER_SALT, seasAt } from './water'

const xs = (from: number, to: number, n = 60) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
/** A straight line with a point where its name should stand. */
export const straight = (a: Pt, b: Pt, near: number): Pt[] => [a, [near, a[1] + ((b[1] - a[1]) * (near - a[0])) / (b[0] - a[0])], b]

/** Litres of water that pass through a body in a day (Yamada and others, 2022). rich: 0 for a rich country, 1 for one in the middle, 2 for a poor one. */
export const turnoverAt = (p: { pal: number; kg: number; man: number; damp: number; athlete: number; rich: number; high: number; age: number; temp: number }) =>
  (1076 * p.pal + 14.34 * p.kg + 374.9 * p.man + 5.823 * p.damp + 1070 * p.athlete + 104.6 * p.rich + 0.4726 * p.high - 0.3529 * p.age ** 2 + 24.78 * p.age + 1.865 * p.temp ** 2 - 19.66 * p.temp - 713.1) / 1000
const turnover: PlotModel = (input) => {
  const p = { pal: 1.6, kg: 75, man: 1, damp: 50, athlete: 0, rich: 1, high: 0, age: 30, temp: 20, ...input }, at = (temp: number) => turnoverAt({ ...p, temp }), now = at(p.temp)
  return { line: xs(0, 38, 38).map((t): Pt => [t, at(t)]), dot: [p.temp, now], out: { all: now, taken: 0.85 * now, drinks: 0.85 * now - 0.7, temp: p.temp, damp: p.damp, pal: p.pal, kg: p.kg } }
}
/** Percent of body weight lost after so many hours of sweating and drinking. */
const sweatout: PlotModel = (input) => {
  const p = { kg: 75, sweat: 1.5, drink: 0, hours: 2, ...input }, at = (h: number) => (100 * (p.sweat - p.drink) * h) / p.kg, off = (p.sweat - p.drink) * p.hours
  return { line: xs(0, 4).map((h): Pt => [h, at(h)]), refs: [{ label: '2% gone', points: straight([0, 2], [4, 2], 0.1), near: 0.1, after: true }, { label: 'as before', points: straight([0, 0], [4, 0], 3.9), near: 3.9, below: true, after: false }], dot: [p.hours, at(p.hours)], out: { pct: at(p.hours), off, after: p.kg - off, sweated: p.sweat * p.hours, drunk: p.drink * p.hours, kg: p.kg, sweat: p.sweat, drink: p.drink, hours: p.hours } }
}
/** Sodium in the blood after drinking plain water, with so much sweated and passed. */
const dilute: PlotModel = (input) => {
  const p = { drink: 0, sweat: 2, urine: 0, ...input }, at = (l: number) => seasAt({ drink: l, sweat: p.sweat, urine: p.urine }), now = at(p.drink)
  return { line: xs(0, 9).map((l): Pt => [l, at(l).conc]), refs: [{ label: 'too low below this', points: straight([0, 135], [9, 135], 0.1), near: 0.1, below: true, after: true }, { label: 'life in danger', points: straight([0, 120], [9, 120], 0.1), near: 0.1, below: true, after: true }], dot: [p.drink, now.conc], out: { conc: now.conc, kg: now.kg, cells: now.dIn, drink: p.drink, sweat: p.sweat, urine: p.urine } }
}
/** Fall in the upper pressure for each gram of salt less a day: trials of four weeks and longer, people with and without high blood pressure. */
export const PER_GRAM = [2.42 / 4.4, 5.39 / 4.4]
const saltbp: PlotModel = (input) => {
  const p = { from: 10, to: 10, high: 0, ...input }, cut = Math.max(0, p.from - p.to), at = (c: number, h: number) => PER_GRAM[h] * c
  return { line: xs(0, 8).map((c): Pt => [c, at(c, p.high)]), refs: [{ label: p.high ? 'normal pressure' : 'high pressure', points: xs(0, 8).map((c): Pt => [c, at(c, 1 - p.high)]), near: 6, below: !!p.high, after: false }], dot: [cut, at(cut, p.high)], out: { cut, fall: at(cut, p.high), events: 100 * (1 - 0.9 ** (at(cut, p.high) / 5)), from: p.from, to: p.to, high: p.high } }
}
/** Sixty people whose risk rises by 18% for every gram of sodium a day. days: on how many days their sodium was measured; one day misses the usual amount by 0.85 g (as a spread), so that it shows 55% of the slope, as in the study by Ma and others (10% instead of 18%). */
const WOBBLE = (k: number) => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
const bell = (k: number) => Math.sqrt(-2 * Math.log(1 - 0.999 * WOBBLE(2 * k + 1))) * Math.cos(2 * Math.PI * WOBBLE(2 * k + 2))
const spread = (l: number[]) => { const m = l.reduce((a, b) => a + b, 0) / l.length, s = Math.sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / l.length); return l.map((v) => (v - m) / s) }
const TRUE = spread(xs(-1.8, 1.8, 59)), RAW = spread(TRUE.map((_, i) => bell(i))), OVER = RAW.reduce((a, v, i) => a + v * TRUE[i], 0) / 60, MISS = spread(RAW.map((v, i) => v - OVER * TRUE[i]))
export function blurAt(days: number, noise = 0.85) {
  const risk = (g: number) => 18 * (g - 3.3), seen = TRUE.map((t, i): Pt => [3.3 + 0.95 * t + (noise * MISS[i]) / Math.sqrt(days), risk(3.3 + 0.95 * t)])
  const mx = seen.reduce((a, q) => a + q[0], 0) / 60, my = seen.reduce((a, q) => a + q[1], 0) / 60, slope = seen.reduce((a, q) => a + (q[0] - mx) * (q[1] - my), 0) / seen.reduce((a, q) => a + (q[0] - mx) ** 2, 0)
  return { seen, slope, line: (g: number) => my + slope * (g - mx) }
}
const blur: PlotModel = (input) => {
  const p = { days: 1, ...input }, b = blurAt(p.days)
  return { line: xs(0.5, 6.5, 2).map((g): Pt => [g, b.line(g)]), refs: [{ label: 'the truth', points: straight([1.2, 18 * (1.2 - 3.3)], [5.4, 18 * (5.4 - 3.3)], 5.2), near: 5.2, after: false }], dots: b.seen, out: { slope: b.slope, share: (100 * b.slope) / 18, days: p.days } }
}
/** Acid in the blood, by the equation that links it to carbon dioxide and bicarbonate. More air through the lungs, less carbon dioxide. */
export const acidity = (base: number, co2: number) => 6.1 + Math.log10(base / (0.0301 * co2))
const breathing: PlotModel = (input) => {
  const p = { air: 100, base: 24, ...input }, co2 = 4000 / p.air, ph = acidity(p.base, co2)
  return { line: xs(50, 250).map((a): Pt => [a, acidity(p.base, 4000 / a)]), refs: [{ label: 'too little acid above', points: straight([50, 7.45], [250, 7.45], 122), near: 122, below: false, after: true }, { label: 'too much acid below', points: straight([50, 7.35], [250, 7.35], 248), near: 248, below: true, after: false }], dot: [p.air, ph], out: { ph, co2, base: p.base, air: p.air, acid: 1e9 * 10 ** -ph } }
}
/** The two pressures and their class (European guideline of 2024): 0 not elevated, 1 elevated, 2 high. */
export const pressureClass = (top: number, bottom: number) => (top >= 140 || bottom >= 90 ? 2 : top >= 120 || bottom >= 70 ? 1 : 0)
const twonumbers: PlotModel = (input) => {
  const p = { top: 118, bottom: 68, ...input }, box = (t: number, b: number): Pt[] => [[40, t], [b, t], [b, 80]]
  return { line: box(140, 90), refs: [{ label: '120 over 70', points: box(120, 70), near: 41, below: true, after: true }], dot: [p.bottom, p.top], out: { cls: pressureClass(p.top, p.bottom), gap: p.top - p.bottom, top: p.top, bottom: p.bottom } }
}
/** Sugar and salt stirred into water. A level teaspoon holds 4.2 g of sugar, half of one 3 g of salt. pieces: what's dissolved once the gut has cut each sugar in two. */
export const mixAt = (sugar: number, half: number, litres: number) => { const sodium = (3 * half * PER_SALT) / litres, sweet = (4.2 * sugar * 1000) / 342.3 / litres; return { sodium, sweet, pieces: 2 * sodium + 2 * sweet } }
const homemix: PlotModel = (input) => {
  const p = { sugar: 6, salt: 0, litres: 1, ...input }, m = mixAt(p.sugar, p.salt, p.litres)
  return { line: xs(0, 4).map((h): Pt => [h, mixAt(p.sugar, h, p.litres).pieces]), refs: [{ label: 'your blood', points: straight([0, 290], [4, 290], 0.05), near: 0.05, after: true }, { label: 'the packet', points: straight([0, 245], [4, 245], 3.95), near: 3.95, below: true, after: false }], dot: [p.salt, m.pieces], out: { ...m, sugar: p.sugar, salt: p.salt, litres: p.litres } }
}
/** Salt cut, DASH, and both, in people who started at four levels of the upper pressure (Juraschek and others, 2017). */
export const DASH = { from: [123, 133, 141, 152], salt: [3.2, 8.56, 8.99, 7.04], diet: [4.47, 4.26, 4.72, 10.63], both: [5.3, 7.48, 9.7, 20.79] }
const dashsalt: PlotModel = (input) => {
  const p = { who: 1, less: 0, dash: 0, ...input }, fall = p.less && p.dash ? DASH.both : p.less ? DASH.salt : p.dash ? DASH.diet : [0, 0, 0, 0], i = p.who - 1
  return { line: DASH.from.map((_, k): Pt => [k + 1, fall[k]]), dots: DASH.from.map((_, k): Pt => [k + 1, fall[k]]), dot: [p.who, fall[i]], out: { fall: fall[i], left: DASH.from[i] - fall[i], from: DASH.from[i], who: p.who, less: p.less, dash: p.dash } }
}
export const WATER_MODELS = { turnover, sweatout, dilute, saltbp, blur, breathing, twonumbers, homemix, dashsalt } satisfies Record<string, PlotModel>
