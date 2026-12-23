/*
 * The way from the plate to the blood, for the nutrition module: the organs a bite passes, a wall with doors and pumps,
 * the signals that run digestion, a diary with a culprit in it, and an area that is folded three times.
 */
import { anySetting, judge, starts } from './longrun'
import { met, type Quest, type Read } from './sea'
import type { Verdict } from './nearest'

type Set = Record<string, number>
type Range = { param: string; min: number; max: number; step: number; value: number }

/* ---------- The tube and its helpers ---------- */
export interface Organ { id: string; name: string; /** Food goes through it. */ tube?: boolean; job: string; note?: string }
export const ORGANS: Organ[] = [
  { id: 'mouth', name: 'mouth', tube: true, job: 'cuts, grinds and wets the food, and starts on starch', note: 'pH 6.4 to 6.9' },
  { id: 'gullet', name: 'gullet', tube: true, job: 'pushes the bite down with waves of muscle', note: '4 to 8 seconds' },
  { id: 'stomach', name: 'stomach', tube: true, job: 'churns the food in acid and starts on protein', note: 'pH 1.5 to 3.5, a few hours' },
  { id: 'small', name: 'small intestine', tube: true, job: 'finishes the cutting and takes nearly all of it in', note: '3 to 6 hours' },
  { id: 'large', name: 'large intestine', tube: true, job: 'takes water back and houses bacteria that eat what’s left', note: 'about 16 hours' },
  { id: 'rectum', name: 'rectum', tube: true, job: 'holds the rest until it leaves' },
  { id: 'spit', name: 'salivary glands', job: 'make saliva, 1 to 1.5 litres a day' },
  { id: 'liver', name: 'liver', job: 'makes bile, and receives what the blood brings from the gut' },
  { id: 'gall', name: 'gallbladder', job: 'stores bile and squeezes it out when fat arrives' },
  { id: 'pancreas', name: 'pancreas', job: 'sends enzymes and a base against the acid' },
]
export const TUBE = ORGANS.filter((o) => o.tube).map((o) => o.id)
export const HELPERS = ORGANS.filter((o) => !o.tube).map((o) => o.id)
/** route: tap the organs of the tube in order. helpers: tap the organs that food never touches. clock: a slider for the hours, and where the meal is. */
export interface GutSetup { mode: 'route' | 'helpers' | 'clock'; set?: Set; sliders?: Range[]; read?: Read[]; goal?: Quest }
export const routeNext = (went: string[]) => TUBE[went.length]
export const helpersDone = (picked: string[]) => HELPERS.every((h) => picked.includes(h)) && picked.every((h) => HELPERS.includes(h))
/** Hours since the meal, and how long the meal stays in each part. Follows the middle of the meal, not its first or last crumb. */
export function gutAt(p: Pick<GutSetup, 'set'>, vals: Set) {
  const s = { t: 0, stomach: 3, small: 4.5, large: 16, ...p.set, ...vals }, ends = [s.stomach, s.stomach + s.small, s.stomach + s.small + s.large], at = s.t < ends[0] ? 'stomach' : s.t < ends[1] ? 'small' : s.t < ends[2] ? 'large' : 'rectum'
  return { s, at, ends, out: { total: ends[2], stop: ['stomach', 'small', 'large', 'rectum'].indexOf(at), t: s.t } as Set }
}
export const gutSolved = (p: GutSetup, vals: Set) => met(p.goal, gutAt(p, vals).out, { ...p.set, ...vals })
export const gutGoal = (p: GutSetup): Verdict => (p.mode === 'clock' ? judge(gutSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (v) => gutSolved(p, v))) : 'open')

/* ---------- A wall, and three ways through ---------- */
export type Way = 'loose' | 'door' | 'pump'
/** what: the molecules on offer; loose: how easily one slips straight through the fat of the wall, 0 to 1. count: how many there are, all outside at first. doors, pumps: how many can pass in one step. fuel: how many times the pump can run. */
export interface WallSetup { what: { name: string; loose: number; note?: string }[]; ways: Way[]; count: number; doors: number; pumps: number; fuel: number; goal?: { text: string; what?: number; in: [number, number]; fuel?: [number, number]; steps?: number } }
export interface WallState { out: number; in: number; spent: number; steps: number }
export const wallStart = (p: Pick<WallSetup, 'count'>): WallState => ({ out: p.count, in: 0, spent: 0, steps: 0 })
const lucky = (n: number, chance: number, dice: () => number) => { let k = 0; for (let i = 0; i < n; i++) if (dice() < chance) k++; return k }
export function wallStep(s: WallState, p: WallSetup, what: number, way: Way, dice: () => number): WallState {
  let [go, back, spent] = [0, 0, s.spent]
  if (way === 'loose') { const k = 0.14 * p.what[what].loose; go = lucky(s.out, k, dice); back = lucky(s.in, k, dice) }
  // A door doesn't care which side a molecule comes from: whoever bumps into it goes through.
  if (way === 'door') for (let i = 0; i < p.doors; i++) { const u = dice() * p.count; if (u < s.out - go) go++; else if (u < s.out - go + s.in - back) back++ }
  if (way === 'pump') { go = Math.min(p.pumps, s.out, p.fuel - s.spent); spent += go }
  return { out: s.out - go + back, in: s.in + go - back, spent, steps: s.steps + 1 }
}
export const wallSolved = (p: WallSetup, s: WallState, what: number) => !!p.goal && s.in >= p.goal.in[0] && s.in <= p.goal.in[1] && (p.goal.what === undefined || p.goal.what === what) && (!p.goal.fuel || (s.spent >= p.goal.fuel[0] && s.spent <= p.goal.fuel[1])) && s.steps >= (p.goal.steps ?? 0)
/** Can some way reach it? Tried with several rows of dice, 400 steps each. */
export function wallReach(p: WallSetup, way: Way, what: number, dice: () => number) { let s = wallStart(p); for (let i = 0; i < 400; i++) { s = wallStep(s, p, what, way, dice); if (wallSolved(p, s, what)) return true } return false }
export const wallGoal = (p: WallSetup): Verdict => judge(wallSolved(p, wallStart(p), 0), () => { let k = 1; const dice = () => { k = (k * 16807) % 2147483647; return k / 2147483647 }; return p.what.some((_, w) => p.ways.some((way) => wallReach(p, way, w, dice))) })

/* ---------- Four signals run digestion ---------- */
export const SIGNALS = ['nerves', 'gastrin', 'secretin', 'CCK'] as const
/** Made-up numbers from 0 to 100; only which signal calls what comes from the books. on: 1 or 0 for each signal. */
export function ordersAt(on: number[]) {
  const [nerve, gastrin, secretin, cck] = on, acid = 10 + 35 * nerve + 55 * gastrin, base = 10 + 90 * secretin, left = Math.max(0, acid - base), enzymes = 10 + 20 * nerve + 70 * cck, bile = 10 + 90 * cck, work = (enzymes / 100) * Math.max(0, 1 - left / 60)
  return { acid, left, enzymes, bile, fat: 100 * work * (bile / 100) } as Set
}
export const GAUGES = [['acid', 'acid in the stomach'], ['left', 'acid left in the gut'], ['enzymes', 'enzymes from the pancreas'], ['bile', 'bile in the gut'], ['fat', 'fat cut up']] as const
/** patient: the signals this patient has. Switch yours until all gauges stand where the patient's marks are. */
export interface OrdersSetup { on: number[]; patient?: number[]; goal: Quest }
export const ordersSolved = (p: OrdersSetup, on: number[]) => (p.patient ? on.every((v, i) => v === p.patient![i]) : met(p.goal, ordersAt(on), {}))
export const ordersGoal = (p: OrdersSetup): Verdict => {
  const all = Array.from({ length: 16 }, (_, k) => [0, 1, 2, 3].map((i) => (k >> i) & 1)), same = (a: Set, b: Set) => Object.keys(a).every((k) => Math.abs(a[k] - b[k]) < 0.5)
  // A patient whose gauges fit two different faults can't be told apart.
  if (p.patient && all.filter((o) => same(ordersAt(o), ordersAt(p.patient!))).length > 1) return 'impossible'
  return judge(ordersSolved(p, p.on), () => all.some((o) => ordersSolved(p, o)))
}

/* ---------- The culprit in the diary ---------- */
/** days: what was eaten on each day. One food makes trouble, every time. accuse: tap the one that fits all days. plan: choose the next days yourself until only one is left. */
export interface CulpritSetup { foods: string[]; truth: string; days: string[][]; plan?: number; goal: { text: string } }
export const trouble = (p: Pick<CulpritSetup, 'truth'>, day: string[]) => day.includes(p.truth)
export const suspects = (p: Pick<CulpritSetup, 'foods' | 'truth'>, days: string[][]) => p.foods.filter((f) => days.every((d) => d.includes(f) === trouble(p, d)))
export const culpritSolved = (p: CulpritSetup, tries: string[][], accused?: string) => (p.plan ? tries.length <= p.plan && suspects(p, [...p.days, ...tries]).length === 1 : accused === p.truth)
export const culpritGoal = (p: CulpritSetup): Verdict => {
  const left = suspects(p, p.days).length
  // With the best plan every test day halves the suspects.
  return p.plan ? judge(left === 1, () => 2 ** p.plan! >= left) : left === 1 ? 'open' : 'impossible'
}

/* ---------- One tube, folded three times ---------- */
/** len, dia: the smooth tube in metres and centimetres. folds, villi, micro: how many times the area grows with each. */
export interface UnfoldSetup { set?: Set; sliders: Range[]; read?: Read[]; goal?: Quest }
export function unfoldAt(p: Pick<UnfoldSetup, 'set'>, vals: Set) {
  const s = { len: 3, dia: 2.5, folds: 1, villi: 1, micro: 1, ...p.set, ...vals }, tube = (Math.PI * s.dia * s.len) / 100, times = s.folds * s.villi * s.micro
  return { s, out: { tube, times, area: tube * times } as Set }
}
export const unfoldSolved = (p: UnfoldSetup, vals: Set) => met(p.goal, unfoldAt(p, vals).out, { ...p.set, ...vals })
export const unfoldGoal = (p: UnfoldSetup): Verdict => judge(unfoldSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (v) => unfoldSolved(p, v)))
