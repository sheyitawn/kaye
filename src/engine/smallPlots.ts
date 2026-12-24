/* Live plots for the nutrition unit on vitamins and minerals: eyes getting used to the dark, the noon sun over a year, vitamin C that gets in, bone over a life, iron stores running dry, and vitamins put into food. */
import type { PlotModel, Pt } from './plotModels'
import { straight } from './waterPlots'

const xs = (from: number, to: number, n = 60) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)

/** Minutes a rod takes for about two thirds of the way back. Our round number: rods need 30 to 45 minutes for nearly all of it. */
export const REBUILD = 10
/** Percent of the full amount of the light-catching pigment, after so many minutes in the dark. a: how much vitamin A reaches the eye, percent of what's needed. */
export const pigmentAt = (a: number, min: number) => a * (1 - Math.exp(-min / REBUILD))
/** Below this share a dark path stays black. Our own line, only to compare by. */
export const SEES = 60
const nightsight: PlotModel = (input) => {
  const p = { a: 100, min: 0, ...input }, now = pigmentAt(p.a, p.min), when = p.a > SEES ? -REBUILD * Math.log(1 - SEES / p.a) : 99
  return { line: xs(0, 45).map((t): Pt => [t, pigmentAt(p.a, t)]), refs: [{ label: 'enough for a dark path', points: straight([0, SEES], [45, SEES], 44.5), near: 44.5, after: false }], dot: [p.min, now], out: { now, a: p.a, min: p.min, when, sees: now >= SEES ? 1 : 0 } }
}

/** How far north the sun stands overhead on a day of the year, in degrees. */
export const tilt = (day: number) => -23.44 * Math.cos((2 * Math.PI * (day + 10)) / 365)
/** Height of the sun at noon, in degrees. */
export const noon = (lat: number, day: number) => 90 - Math.abs(lat - tilt(day))
/** With the noon sun lower than about this, skin made no vitamin D in Boston and Edmonton (Webb and others, 1988). Read off their months. */
export const LOWSUN = 35
const noonsun: PlotModel = (input) => {
  const p = { lat: 6.5, month: 1, ...input }, day = (m: number) => (m - 0.5) * 30.42, high = noon(p.lat, day(p.month)), days = Array.from({ length: 365 }, (_, i) => noon(p.lat, i + 1))
  return { line: xs(0.5, 12.5, 72).map((m): Pt => [m, noon(p.lat, day(m))]), refs: [{ label: 'too low for vitamin D', points: straight([0.5, LOWSUN], [12.5, LOWSUN], 12.4), near: 12.4, below: true, after: false }], dot: [p.month, high], out: { high, months: (12 * days.filter((h) => h < LOWSUN).length) / 365, lowest: Math.min(...days), shadow: high >= 89.5 ? 0 : 1 / Math.tan((high * Math.PI) / 180), lat: p.lat, month: p.month } }
}

/** Vitamin C from one swallowed dose: milligrams taken, share that gets in (Levine and others, 1996; the table in Lindshield). */
export const CTABLE: Pt[] = [[0, 1], [200, 1], [500, 0.73], [1250, 0.49]]
export function cIn(dose: number) {
  const i = Math.max(1, CTABLE.findIndex(([d]) => d >= dose)), k = CTABLE.some(([d]) => d >= dose) ? i : CTABLE.length - 1, [a, b] = [CTABLE[k - 1], CTABLE[k]]
  return dose * (a[1] + ((b[1] - a[1]) * (dose - a[0])) / (b[0] - a[0]))
}
const cuptake: PlotModel = (input) => {
  const p = { dose: 100, times: 1, ...input }, got = cIn(p.dose)
  return { line: xs(0, 1250, 50).map((d): Pt => [d, cIn(d)]), refs: [{ label: 'if all of it got in', points: straight([0, 0], [800, 800], 760), near: 760, after: false }], dot: [p.dose, got], out: { got: p.times * got, lost: p.times * (p.dose - got), share: p.dose ? (100 * got) / p.dose : 100, taken: p.times * p.dose, dose: p.dose, times: p.times } }
}

/** Bone over a life, as a percentage of an average peak at 30. peak: where this person's peak lies. meno: age at menopause, 0 for none. fast: percent lost a year in the five years after it. slow: percent a year otherwise. */
export function boneAt(age: number, p: { peak: number; meno: number; fast: number; slow: number }) {
  if (age <= 18) return p.peak * (0.4 + (0.5 * (age - 5)) / 13)
  if (age <= 30) return p.peak * (0.9 + (0.1 * (age - 18)) / 12)
  let b = p.peak
  for (let a = 30; a < age - 1e-9; a += 0.5) b *= 1 - (p.meno && a >= p.meno && a < p.meno + 5 ? p.fast : p.slow) / 200
  return b
}
/** Our own line, to compare lives by: not a diagnosis. */
export const BRITTLE = 70
const bonelife: PlotModel = (input) => {
  const p = { peak: 100, meno: 50, fast: 3, slow: 0.5, age: 70, ...input }, at = (a: number) => boneAt(a, p), ages = xs(30, 100, 140)
  return { line: xs(5, 100, 190).map((a): Pt => [a, at(a)]), refs: [{ label: 'a line to compare', points: straight([5, BRITTLE], [100, BRITTLE], 47), near: 47, below: true, after: false }], dot: [p.age, at(p.age)], out: { now: at(p.age), cross: ages.find((a) => at(a) < BRITTLE) ?? 101, peak: p.peak, age: p.age, meno: p.meno } }
}

/** A woman of 60 kg: milligrams of iron in her red blood cells, and grams of haemoglobin per decilitre when they're full. */
export const RED = { iron: 60 * 28, hb: 13.5, line: 12 }
/** store: milligrams put by. in, out: milligrams a day. */
export function ironAfter(months: number, p: { store: number; in: number; out: number }) {
  const all = p.store + (p.in - p.out) * 30.4 * months, store = Math.max(0, all)
  return { store, hb: RED.hb * Math.max(0, Math.min(1, 1 + Math.min(0, all) / RED.iron)) }
}
const ironbank: PlotModel = (input) => {
  const p = { store: 300, in: 1.5, out: 1.5, month: 0, ...input }, now = ironAfter(p.month, p), ms = xs(0, 24, 48)
  return { line: ms.map((m): Pt => [m, ironAfter(m, p).hb]), second: ms.map((m): Pt => [m, ironAfter(m, p).store]), refs: [{ label: 'anaemia below', points: straight([0, RED.line], [24, RED.line], 0.4), near: 0.4, below: true, after: true }], dot: [p.month, now.hb], out: { store: now.store, hb: now.hb, month: p.month, gap: p.out - p.in, empty: p.out > p.in ? p.store / ((p.out - p.in) * 30.4) : 99, anaemic: now.hb < RED.line ? 1 : 0 } }
}

/** What people get from a food with something added. grams: eaten a day. level: milligrams per kilogram at the factory. left: percent that survives until the plate. done: percent of the packets that really have it. Micrograms a day. */
export const dayFrom = (p: { grams: number; level: number; left: number; done: number }) => ({ eater: (p.grams * p.level * p.left) / 100, mean: (p.grams * p.level * p.left * p.done) / 10000 })
const fortify: PlotModel = (input) => {
  const p = { grams: 12, level: 7.5, left: 100, done: 100, need: 700, most: 3000, ...input }, d = dayFrom(p), g = xs(0, 60, 30)
  return { line: g.map((x): Pt => [x, (dayFrom({ ...p, grams: x }).eater * 100) / p.need]), refs: [{ label: 'a day’s need', points: straight([0, 100], [60, 100], 0.6), near: 0.6, after: true }], dot: [p.grams, (100 * d.eater) / p.need], out: { ...d, share: (100 * d.eater) / p.need, meanShare: (100 * d.mean) / p.need, missed: 100 - p.done, grams: p.grams, level: p.level, left: p.left, done: p.done } }
}
export const SMALL_MODELS = { nightsight, noonsun, cuptake, bonelife, ironbank, fortify } satisfies Record<string, PlotModel>
