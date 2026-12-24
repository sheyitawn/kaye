/* Live plots for the nutrition unit on energy balance: energy from oxygen, two labels that leave the body at different speeds, a resting number with its error, exercise that's partly saved elsewhere, energy use over a life, the 7,700 rule against a slowing loss, a weight that's pulled back, noisy weigh-ins, body mass index, and body fat from body water. */
import type { PlotModel, Pt } from './plotModels'
import { lossAt, mifflin, ruleAt } from './energy'

const xs = (from: number, to: number, n = 60) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
/** Kilocalories per litre of oxygen: 4.686 for pure fat, 5.047 for pure sugar, and a straight line between them. */
export const perLitre = (rq: number) => 4.686 + (0.361 * (Math.min(1, Math.max(0.707, rq)) - 0.707)) / 0.293
const burn: PlotModel = (input) => {
  const p = { o2: 0.25, co2: 0.2, ...input }, rq = p.co2 / p.o2, kcal = p.o2 * perLitre(rq)
  return { line: xs(0.7, 1).map((r): Pt => [r, perLitre(r)]), dot: [Math.min(1, Math.max(0.7, rq)), perLitre(rq)], out: { rq, per: perLitre(rq), kcal, day: kcal * 1440, sugar: 100 * Math.min(1, Math.max(0, (rq - 0.707) / 0.293)), o2: p.o2, co2: p.co2 } }
}
/** Percent of each label left after so many days, in a body with 40 litres of water. Hydrogen leaves as water only, oxygen also as carbon dioxide. */
export const labelRates = (water: number, co2: number) => { const kh = water / 40; return { kh, ko: kh + (2 * co2) / 22.4 / (40000 / 18.015) } }
const labelled: PlotModel = (input) => {
  const p = { water: 3, co2: 300, day: 14, ...input }, { kh, ko } = labelRates(p.water, p.co2), at = (k: number, d: number) => 100 * Math.exp(-k * d), real = labelRates(3.4, 440)
  return { line: xs(0, 14).map((d): Pt => [d, at(kh, d)]), refs: [{ label: 'oxygen', points: xs(0, 14).map((d): Pt => [d, at(ko, d)]), near: 5, below: true, after: false }], dots: [[14, at(real.kh, 14)], [14, at(real.ko, 14)]], out: { hyd: at(kh, 14), oxy: at(ko, 14), gap: at(kh, 14) - at(ko, 14), kcal: p.co2 * 5.72, water: p.water, co2: p.co2 } }
}
/** Resting energy by the Mifflin-St Jeor equation, with a band of 10% either way. */
const resting: PlotModel = (input) => {
  const p = { kg: 70, cm: 170, age: 30, sex: 0, ...input }, at = (kg: number) => mifflin(p.sex ? 'f' : 'm', kg, p.cm, p.age), l = xs(40, 120)
  return { line: l.map((k): Pt => [k, at(k)]), refs: [{ label: '10% more', points: l.map((k): Pt => [k, 1.1 * at(k)]), near: 108 }, { label: '10% less', points: l.map((k): Pt => [k, 0.9 * at(k)]), near: 108, below: true }], dot: [p.kg, at(p.kg)], out: { rest: at(p.kg), lo: 0.9 * at(p.kg), hi: 1.1 * at(p.kg), hour: at(p.kg) / 24, kg: p.kg, cm: p.cm, age: p.age, sex: p.sex } }
}
/** What a day costs when exercise is added. back: percent of it that the body saves elsewhere. roof: from here on nothing more is added. */
const pushback: PlotModel = (input) => {
  const p = { base: 2400, ex: 0, back: 0, roof: 9999, ...input }, at = (e: number) => p.base + Math.min(e, p.roof) * (1 - p.back / 100)
  return { line: xs(0, 1000, 100).map((e): Pt => [e, at(e)]), refs: [{ label: 'if all of it were added', points: xs(0, 1000, 100).map((e): Pt => [e, p.base + e]), near: 990 }], dot: [p.ex, at(p.ex)], out: { day: at(p.ex), more: at(p.ex) - p.base, saved: p.ex - (at(p.ex) - p.base), ex: p.ex, back: p.back, roof: p.roof } }
}
/** Energy use over a life in percent of a young adult's, with body size taken out. */
export const LIFE: Pt[] = [[0, 99], [1, 150], [20.5, 100], [63, 100], [95, 77.6]]
export const lifeAt = (age: number) => { let k = 0; while (k < LIFE.length - 2 && age > LIFE[k + 1][0]) k++; const [[a, u], [b, v]] = [LIFE[k], LIFE[k + 1]]; return u + ((v - u) * (age - a)) / (b - a) }
const lifespan: PlotModel = (input) => {
  const p = { age: 30, ...input }
  return { line: [...LIFE.slice(0, 2), ...xs(2, 95, 93).map((a): Pt => [a, lifeAt(a)])], refs: [{ label: 'a young adult', points: [[0, 100], [94, 100], [95, 100]], near: 94, after: false }], dot: [p.age, lifeAt(p.age)], out: { use: lifeAt(p.age), off: lifeAt(p.age) - 100, age: p.age } }
}
/** Kilograms lost after so many months: the simple rule against the rule of thumb with a need that falls. */
const slowing: PlotModel = (input) => {
  const p = { cut: 500, months: 0, ...input }, w = 52 / 12, real = (m: number) => lossAt(p.cut, m * w), rule = (m: number) => ruleAt(p.cut, m * w)
  return { line: xs(0, 36, 72).map((m): Pt => [m, real(m)]), refs: [{ label: 'the simple rule', points: xs(0, 36, 72).map((m): Pt => [m, rule(m)]), near: 12 }], dot: [p.months, real(p.months)], out: { real: real(p.months), rule: rule(p.months), end: p.cut / 24, times: p.months ? rule(p.months) / real(p.months) : 1, cut: p.cut, months: p.months } }
}
/** Weight change over three years when somebody cuts `cut` kilocalories a day until month `stop`. kind 0: nothing pushes back. 1: the need falls by 25 kcal a day for each kilogram. 2: hunger adds another 100. */
export function pulled(kind: number, cut: number, stop: number, months = 36): Pt[] {
  const out: Pt[] = [[0, 0]], back = [0, 25, 125][kind]; let lost = 0
  for (let d = 1; d <= months * 30.4; d++) { lost += ((d <= stop * 30.4 ? cut : 0) - back * lost) / 7700; if (d % 15 === 0) out.push([d / 30.4, -lost]) }
  return out
}
const pullback: PlotModel = (input) => {
  const p = { kind: 0, cut: 300, stop: 12, month: 12, ...input }, l = pulled(p.kind, p.cut, p.stop), at = l.reduce((a, b) => (Math.abs(b[0] - p.month) < Math.abs(a[0] - p.month) ? b : a)), lost = -at[1]
  return { line: l, refs: p.stop < 36 ? [{ label: 'the diet stops', points: [[p.stop, -20], [p.stop, 0]], near: p.stop, after: true }] : [], dot: at, out: { lost, need: p.kind ? 25 * lost : 0, hunger: p.kind === 2 ? 100 * lost : 0, kind: p.kind, cut: p.cut, stop: p.stop, month: p.month } }
}
/** Eight weeks of weigh-ins: a slow true change, a weekly rhythm and day-to-day water. */
const WOBBLE = [0.3, -0.5, 0.9, -0.2, 0.6, -0.9, -0.4, 1.1, 0.1, -0.7, 0.5, -0.1, 0.8, -1, 0.2, 0.7, -0.6, -0.3, 1, -0.8, 0.4, -0.2, 0.9, 0.3, -1.1, 0.6, -0.4, 0, 0.8, -0.6, 0.2, 1, -0.9, 0.5, -0.3, 0.7, -0.8, 0.1, -0.5, 1.1, 0.4, -0.7, -0.1, 0.6, -1, 0.9, 0.2, -0.4, 0.5, -0.9, 0.8, 0, -0.6, 0.3, 0.7, -0.5]
export const weighIns = (slope: number, kg = 84): Pt[] => WOBBLE.map((w, d) => [d + 1, kg + (slope * d) / 7 + 0.9 * w + 0.15 * [1, 0.5, 0, -0.5, -1, -0.3, 0.6][d % 7]])
export const averaged = (l: Pt[], days: number): Pt[] => l.slice(days - 1).map((_, i) => [l[i + days - 1][0], l.slice(i, i + days).reduce((s, q) => s + q[1], 0) / days])
const weighin: PlotModel = (input) => {
  const p = { slope: -0.3, days: 1, seen: 56, ...input }, raw = weighIns(p.slope).slice(0, p.seen), line = averaged(raw, Math.min(p.days, p.seen)), steps = line.slice(1).map((q, i) => q[1] - line[i][1]), first = line[0], last = line.at(-1)!
  return { line, dots: raw, out: { jump: Math.max(...steps.map(Math.abs)), change: last[1] - first[1], week: line.length > 1 ? (7 * (last[1] - first[1])) / (last[0] - first[0]) : 0, wrong: steps.length ? (100 * steps.filter((s) => s * (p.slope || -1) < 0).length) / steps.length : 0, days: p.days, seen: p.seen } }
}
/** Weight against height, with the lines for a body mass index of 18.5, 25 and 30. */
const bmi: PlotModel = (input) => {
  const p = { kg: 75, cm: 172, waist: 85, ...input }, l = (b: number) => xs(140, 200, 30).map((c): Pt => [c, b * (c / 100) ** 2])
  return { line: l(25), refs: [{ label: 'BMI 18.5', points: l(18.5), near: 190, below: true }, { label: 'BMI 30', points: l(30), near: 176 }], dot: [p.cm, p.kg], out: { bmi: p.kg / (p.cm / 100) ** 2, ratio: p.waist / p.cm, at25: 25 * (p.cm / 100) ** 2, at30: 30 * (p.cm / 100) ** 2, kg: p.kg, cm: p.cm, waist: p.waist } }
}
/** Body fat worked out from body water, when 73.2% of everything that isn't fat is water. drunk: litres on board that don't belong to that. */
export const fatFrom = (kg: number, water: number) => 100 * (1 - water / 0.732 / kg)
const bodywater: PlotModel = (input) => {
  const p = { kg: 80, water: 44, drunk: 0, ...input }, now = p.kg + p.drunk, read = p.water + p.drunk
  return { line: xs(30, 58, 40).map((w): Pt => [w, fatFrom(now, w)]), dot: [read, fatFrom(now, read)], out: { fat: fatFrom(now, read), truth: fatFrom(p.kg, p.water), off: fatFrom(now, read) - fatFrom(p.kg, p.water), lean: read / 0.732, fatKg: now - read / 0.732, water: p.water, kg: p.kg, drunk: p.drunk } }
}
export const ENERGY_MODELS = { burn, labelled, resting, pushback, lifespan, slowing, pullback, weighin, bmi, bodywater } satisfies Record<string, PlotModel>
