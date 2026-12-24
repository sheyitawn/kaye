/* Puzzles for the nutrition unit on energy balance: a day of 24 hours to fill in, a body weighed under water, and a forecast for somebody who wants to lose weight. */
import type { Range } from './chance'
import { anySetting, judge, starts, within } from './longrun'
import type { Verdict } from './nearest'

/* ---------- A day of 24 hours ---------- */
/** met: how many times the energy of sitting still. hours: at least and at most, for the goal. */
export interface Act { name: string; met: number; hours?: [number, number] }
/** start: which activity fills each of the 24 hours at the beginning. locked: hours nobody can change. */
export interface DaySetup { kg: number; acts: Act[]; start: number[]; locked?: number[]; goal: { text: string; kcal?: [number, number]; pal?: [number, number] }; done?: string }
export function dayAt(p: DaySetup, hours: number[]) {
  const mets = hours.map((h) => p.acts[h].met), kcal = p.kg * mets.reduce((a, b) => a + b, 0)
  return { kcal, pal: kcal / (24 * p.kg), count: p.acts.map((_, i) => hours.filter((h) => h === i).length) }
}
/** What's still missing, in words; empty when the day is right. */
export function dayMissing(p: DaySetup, hours: number[]): string[] {
  const d = dayAt(p, hours), out: string[] = []
  p.acts.forEach((a, i) => { if (a.hours && !within(d.count[i], a.hours)) out.push(d.count[i] < a.hours[0] ? `more ${a.name.toLowerCase()}` : `less ${a.name.toLowerCase()}`) })
  if (!within(d.kcal, p.goal.kcal)) out.push(d.kcal < p.goal.kcal![0] ? 'more energy' : 'less energy')
  if (!within(d.pal, p.goal.pal)) out.push(d.pal < p.goal.pal![0] ? 'a higher level' : 'a lower level')
  return out
}
/** Can the goal be reached at all? Counts of hours are enough: their order doesn't matter. */
export function dayPossible(p: DaySetup): boolean {
  const fixed = p.acts.map((_, i) => (p.locked ?? []).filter((h) => p.start[h] === i).length), free = 24 - (p.locked?.length ?? 0)
  const go = (i: number, left: number, count: number[]): boolean => {
    if (i === p.acts.length - 1) { const c = [...count, fixed[i] + left], hours = c.flatMap((n, k) => Array<number>(n).fill(k)); return !dayMissing(p, hours).length }
    for (let n = 0; n <= left; n++) if (go(i + 1, left - n, [...count, fixed[i] + n])) return true
    return false
  }
  return go(0, free, [])
}
export const dayGoal = (p: DaySetup): Verdict => judge(!dayMissing(p, p.start).length, () => p.start.length === 24 && dayPossible(p))

/* ---------- A body on a scale, in air and under water ---------- */
/** Kilograms in air, the reading under water, and the litres of air left in the lungs. Water of 30 degrees weighs 0.9957 kg a litre; 0.1 litres stand for gas in the gut. */
export interface TankSetup { kg: number; under: number; air: number; sliders: Range[]; goal: { text: string; fat?: [number, number]; under?: [number, number]; air?: [number, number] } }
export const WATER = 0.9957, GUT = 0.1
export function tankAt(p: { kg: number; under: number; air: number }) {
  const pushed = (p.kg - p.under) / WATER, volume = pushed - p.air - GUT, density = p.kg / volume, fat = 100 * (4.95 / density - 4.5)
  return { pushed, volume, density, fat, fatKg: (p.kg * fat) / 100, lean: p.kg * (1 - fat / 100) }
}
export const tankSolved = (p: TankSetup, v: { kg: number; under: number; air: number }) => within(tankAt(v).fat, p.goal.fat) && within(v.under, p.goal.under) && within(v.air, p.goal.air)
export const tankGoal = (p: TankSetup): Verdict => { const at = (v: Record<string, number>) => tankSolved(p, { kg: p.kg, under: p.under, air: p.air, ...v }); return judge(at(starts(p.sliders)), () => anySetting(p.sliders, at)) }
/** The reading under water that belongs to a body with so much fat. */
export const underFor = (kg: number, fat: number, air: number) => kg - WATER * (kg / (4.95 / (fat / 100 + 4.5)) + air + GUT)

/* ---------- A forecast ---------- */
/** Kilocalories a day by which the need falls for every kilogram lost, and the time constant in weeks: about half of the way in a year, nearly all of it in three. */
export const PER_KILO = 24, SLOW_WEEKS = 62.4
export const lossAt = (cut: number, weeks: number) => (cut / PER_KILO) * (1 - Math.exp(-weeks / SLOW_WEEKS))
/** The simple rule: 7,700 kcal are a kilogram. */
export const ruleAt = (cut: number, weeks: number) => (cut * 7 * weeks) / 7700
export const mifflin = (sex: 'm' | 'f', kg: number, cm: number, age: number) => 9.99 * kg + 6.25 * cm - 4.92 * age + (sex === 'm' ? 5 : -161)
/** no: why this person shouldn't get such a plan at all. */
export interface Person { name: string; sex: 'm' | 'f'; age: number; cm: number; kg: number; level: number; note?: string; no?: string }
export interface PlanSetup { who: Person; weeks: number; cut?: number; walk?: number; goal: { text: string; loss?: [number, number] }; done?: string }
/** Walking at a moderate pace takes 3.8 kcal per kilogram and hour, 2.8 more than sitting. On average 28% of what's burnt on top is saved elsewhere. */
export const walkKcal = (kg: number, minutes: number) => 2.8 * kg * (minutes / 60), STAYS = 0.72
export function planAt(p: PlanSetup, v: { cut: number; walk: number }) {
  const w = p.who, rest = mifflin(w.sex, w.kg, w.cm, w.age), need = rest * w.level, walk = walkKcal(w.kg, v.walk), gap = v.cut + STAYS * walk, food = need - v.cut
  const loss = lossAt(gap, p.weeks), end = w.kg - loss, bmi = (kg: number) => kg / (w.cm / 100) ** 2, perWeek = loss / p.weeks
  const flags: string[] = []
  if (food < 1200) flags.push('Less than 1,200 kcal a day: only under a doctor or dietitian.')
  if (perWeek > 1) flags.push('That’s more than 1 kg a week.')
  if (bmi(end) < 18.5) flags.push('That ends in underweight.')
  return { rest, need, walk, gap, food, loss, rule: ruleAt(gap, p.weeks), end, bmi: bmi(end), start: bmi(w.kg), low: lossAt(gap - 0.1 * need, p.weeks), high: lossAt(gap + 0.1 * need, p.weeks), perWeek, flags }
}
export const planSolved = (p: PlanSetup, v: { cut: number; walk: number }, refused: boolean) => { if (p.who.no) return refused; const a = planAt(p, v); return !refused && !a.flags.length && within(a.loss, p.goal.loss) }
export const CUTS = Array.from({ length: 21 }, (_, i) => 50 * i), WALKS = Array.from({ length: 13 }, (_, i) => 10 * i)
export const planGoal = (p: PlanSetup): Verdict => judge(planSolved(p, { cut: p.cut ?? 0, walk: p.walk ?? 0 }, false), () => !!p.who.no || CUTS.some((cut) => WALKS.some((walk) => planSolved(p, { cut, walk }, false))))
