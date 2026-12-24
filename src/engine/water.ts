/* Puzzles for the nutrition unit on water and salt: a cell in a bath, the body's two seas, a cuff that reads blood pressure, a jug of dirty water, and a day that has to add up. */
import type { Range } from './chance'
import { anySetting, judge, starts, within } from './longrun'
import type { Verdict } from './nearest'
import { met, type Pic } from './sea'

type Set = Record<string, number>
type Window = [number, number]

/* ---------- A cell in a bath ---------- */
/** mol: grams per mole. parts: into how many pieces it falls apart in water. */
export interface Solute { name: string; mol: number; parts: number }
/** all: the cell has to be brought to `size` once with every solute. */
export interface BathSetup { solutes: Solute[]; which?: number; g: number; max: number; step: number; goal: { text: string; size?: Window; which?: number; all?: boolean }; done?: string }
/** Thousandths of a mole of dissolved pieces per litre inside the cell. */
export const CELL = 290
/** A cell is about three quarters water: only that part swells and shrinks. It's drawn no larger than 1.75 times its size. */
export function bathAt(p: Pick<BathSetup, 'solutes'>, which: number, g: number) {
  const s = p.solutes[which], pieces = ((1000 * g) / s.mol) * s.parts
  return { pieces, size: Math.min(1.75, 0.25 + (0.75 * CELL) / Math.max(pieces, 1)), pull: pieces - CELL }
}
export const bathFits = (p: BathSetup, which: number, g: number) => within(bathAt(p, which, g).size, p.goal.size) && (p.goal.which === undefined || p.goal.which === which)
export const bathSolved = (p: BathSetup, which: number, g: number, got: number[] = []) => (p.goal.all ? p.solutes.every((_, i) => got.includes(i) || (i === which && bathFits(p, which, g))) : bathFits(p, which, g))
export const bathGoal = (p: BathSetup): Verdict => {
  const some = (i: number) => anySetting([{ param: 'g', min: 0, max: p.max, step: p.step, value: p.g }], (v) => bathFits(p, i, v.g))
  return judge(bathSolved(p, p.which ?? 0, p.g), () => (p.goal.all ? p.solutes.every((_, i) => some(i)) : p.solutes.some((_, i) => some(i))))
}

/* ---------- Two seas ---------- */
/** A body with 42 litres of water: 28 inside the cells, 14 outside. Sodium stays outside, water goes where more is dissolved. */
export interface SeasSetup extends Pic { sliders: Range[] }
export const SEA = { water: 42, out: 14, sodium: 140 }
/** Thousandths of a mole of sodium in a gram of salt, and in a gram of sodium. */
export const PER_SALT = 17.1, PER_SODIUM = 43.5
/** drink, sweat, urine: litres. salt, wasted: grams of salt eaten and passed with the urine. sweatNa: grams of sodium per litre of sweat. */
export function seasAt(input: Set) {
  const p = { drink: 0, salt: 0, sweat: 0, sweatNa: 1.2, urine: 0, wasted: 0, ...input }
  const water = SEA.water + p.drink - p.sweat - p.urine, extra = PER_SALT * (p.salt - p.wasted) - PER_SODIUM * p.sweatNa * p.sweat, conc = (SEA.sodium * SEA.water + extra) / water, outside = (SEA.sodium * SEA.out + extra) / conc
  return { water, conc, outside, inside: water - outside, dOut: outside - SEA.out, dIn: water - outside - (SEA.water - SEA.out), kg: water - SEA.water }
}
export const seasSolved = (p: SeasSetup, vals: Set) => { const set = { ...p.set, ...vals }; return met(p.goal, seasAt(set), set) }
export const seasGoal = (p: SeasSetup): Verdict => judge(seasSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (v) => seasSolved(p, v)))

/* ---------- A cuff on an arm ---------- */
export interface CuffPerson { name: string; top: number; bottom: number; /** What the two numbers say about this person. */ say: string }
export interface CuffSetup { people: CuffPerson[]; goal: { text: string }; done?: string }
/** The cuff is pumped up to this, and at rest again at that. */
export const CUFF: Window = [40, 200]
/** So far off a mark may be, in millimetres of mercury. */
export const CUFF_NEAR = 6
/** Blood gets through in spurts, and taps, while the cuff is between the two pressures. */
export const taps = (who: CuffPerson, mm: number) => mm <= who.top && mm >= who.bottom
export interface Marks { top?: number; bottom?: number }
export const cuffRight = (who: CuffPerson, m: Marks = {}) => m.top !== undefined && m.bottom !== undefined && Math.abs(m.top - who.top) <= CUFF_NEAR && Math.abs(m.bottom - who.bottom) <= CUFF_NEAR
export const cuffGoal = (p: CuffSetup): Verdict => (p.people.length && p.people.every((w) => w.bottom > CUFF[0] + CUFF_NEAR && w.top < CUFF[1] - CUFF_NEAR && w.top - w.bottom > 2 * CUFF_NEAR) ? 'open' : 'impossible')

/* ---------- A jug of dirty water ---------- */
export const DIRT = { mud: 'mud', bacteria: 'bacteria', viruses: 'viruses', parasites: 'parasites in shells', chemicals: 'chemicals', hands: 'dirty hands and cups' }
export type Dirt = keyof typeof DIRT
/** kills: what it takes out. clear: works only once the mud is gone. fuel: needs a fire. */
export interface Tool { name: string; kills: Dirt[]; clear?: boolean; fuel?: boolean; why: string }
export const TOOLS = {
  settle: { name: 'Let it settle, pour through cloth', kills: ['mud'], why: 'It takes out mud, and only some of the germs.' },
  filter: { name: 'Fine filter, under 1 µm', kills: ['mud', 'bacteria', 'parasites'], why: 'It holds back everything larger than its pores. Viruses are smaller and slip through.' },
  chlorine: { name: 'Chlorine', kills: ['bacteria', 'viruses'], clear: true, why: 'It kills bacteria and viruses. Parasites in shells sit it out.' },
  boil: { name: 'Boil for one minute', kills: ['bacteria', 'viruses', 'parasites'], fuel: true, why: 'It kills every germ. It takes out neither mud nor chemicals.' },
  sun: { name: 'Clear bottle, 6 hours of sun', kills: ['bacteria', 'viruses', 'parasites'], clear: true, why: 'Ultraviolet light kills germs, if it gets through the water.' },
  charcoal: { name: 'Activated charcoal', kills: ['chemicals'], why: 'It holds chemicals and smells. It traps germs without killing them.' },
  lid: { name: 'Clean container with lid and tap', kills: ['hands'], why: 'It keeps clean water clean. It doesn’t clean anything.' },
} satisfies Record<string, Tool>
export type ToolId = keyof typeof TOOLS
export interface JugSetup { dirt: Dirt[]; tools: ToolId[]; max: number; goal: { text: string }; done?: string }
/** What's still in the water after these steps, in this order, and which step did nothing because of the mud. */
export function jugAfter(dirt: Dirt[], steps: ToolId[]) {
  let left = [...dirt]; const idle: number[] = []
  steps.forEach((id, i) => { const t: Tool = TOOLS[id]; if (t.clear && left.includes('mud')) idle.push(i); else if (id !== 'lid' || i === steps.length - 1) left = left.filter((d) => !t.kills.includes(d)) })
  return { left, idle }
}
export const jugSolved = (p: JugSetup, steps: ToolId[]) => steps.length <= p.max && !jugAfter(p.dirt, steps).left.length
export const jugGoal = (p: JugSetup): Verdict => {
  const go = (steps: ToolId[]): boolean => jugSolved(p, steps) || (steps.length < p.max && p.tools.some((t) => !steps.includes(t) && go([...steps, t])))
  return judge(jugSolved(p, []), () => go([]))
}

/* ---------- A day that has to add up ---------- */
/** each: what one of them brings, by name of the sum. */
export interface ToteRow { name: string; unit: string; each: Set; n?: number; min?: number; max: number }
/** lo, hi: where the sum should end up. top: the right end of its bar. */
export interface ToteSum { out: string; label: string; unit?: string; digits?: number; lo?: number; hi?: number; top: number }
export interface ToteSetup { rows: ToteRow[]; sums: ToteSum[]; goal: { text: string }; done?: string }
export const toteStart = (p: ToteSetup) => p.rows.map((r) => r.n ?? r.min ?? 0)
export const toteAt = (p: ToteSetup, n: number[]): Set => Object.fromEntries(p.sums.map((s) => [s.out, p.rows.reduce((a, r, i) => a + n[i] * (r.each[s.out] ?? 0), 0)]))
export const toteFits = (s: ToteSum, v: number) => within(v, [s.lo ?? -Infinity, s.hi ?? Infinity])
export const toteSolved = (p: ToteSetup, n: number[]) => { const out = toteAt(p, n); return p.sums.every((s) => toteFits(s, out[s.out])) }
/** Goes through the rows one by one, and turns back as soon as a sum is too high or can't get high enough any more. */
export function totePossible(p: ToteSetup): boolean {
  const rest = p.sums.map((s) => { const l = [0]; for (let i = p.rows.length - 1; i >= 0; i--) l.unshift(l[0] + p.rows[i].max * (p.rows[i].each[s.out] ?? 0)); return l })
  let tried = 0
  const go = (i: number, sum: number[]): boolean => {
    if (tried++ > 2_000_000 || p.sums.some((s, k) => sum[k] > (s.hi ?? Infinity) + 1e-9 || sum[k] + rest[k][i] < (s.lo ?? 0) - 1e-9)) return false
    if (i === p.rows.length) return true
    const r = p.rows[i]
    for (let n = r.min ?? 0; n <= r.max; n++) if (go(i + 1, sum.map((v, k) => v + n * (r.each[p.sums[k].out] ?? 0)))) return true
    return false
  }
  return go(0, p.sums.map(() => 0))
}
export const toteGoal = (p: ToteSetup): Verdict => judge(toteSolved(p, toteStart(p)), () => totePossible(p))
