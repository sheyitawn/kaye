/*
 * Fat, for the nutrition module: a chain that bends wherever two hydrogens are missing on the same side, the enzymes that
 * lengthen it and the two that you don't have, a boat that turns from VLDL into LDL while it unloads, and a blood test
 * that works out LDL from three other numbers.
 */
import { anySetting, judge, starts } from './longrun'
import { met, type Quest, type Read } from './sea'
import type { Verdict } from './nearest'

type Set = Record<string, number>
type Range = { param: string; min: number; max: number; step: number; value: number }
interface Live { set?: Set; sliders: Range[]; read?: Read[]; goal?: Quest }

/* ---------- One chain ---------- */
/** c: carbons. n: double bonds. w: the carbon where the first one starts, counted from the far end. trans: 1 if the hydrogens sit on opposite sides. */
export type AcidSetup = Live
/** Name and melting point in degrees, from PubChem (National Library of Medicine). */
export const ACIDS: Record<string, [string, number?]> = {
  '4:0': ['butyric acid', -6], '6:0': ['caproic acid', -3], '8:0': ['caprylic acid', 16], '10:0': ['capric acid', 32], '12:0': ['lauric acid', 44], '14:0': ['myristic acid', 54], '16:0': ['palmitic acid', 63], '18:0': ['stearic acid', 69], '20:0': ['arachidic acid', 75],
  '16:1 n-7': ['palmitoleic acid', 0], '18:1 n-9': ['oleic acid', 16], '18:1 n-9 trans': ['elaidic acid', 43], '18:2 n-6': ['linoleic acid', -7], '18:3 n-3': ['alpha-linolenic acid', -17], '20:4 n-6': ['arachidonic acid', -50], '20:5 n-3': ['EPA'], '22:6 n-3': ['DHA'],
}
/** The places of the double bonds, counted from the far end: each three carbons after the last, and never too close to the acid end. */
export const bondsOf = (c: number, n: number, w: number) => Array.from({ length: n }, (_, i) => w + 3 * i).filter((at) => at <= c - 3)
export function acidAt(p: Pick<AcidSetup, 'set'>, vals: Set) {
  const s = { c: 18, n: 0, w: 9, trans: 0, ...p.set, ...vals }, bonds = bondsOf(s.c, s.n, s.w), bent = bonds.length > 0 && !(s.trans && bonds.length === 1), code = `${s.c}:${bonds.length}${bonds.length ? ` n-${s.w}` : ''}${bonds.length && !bent ? ' trans' : ''}`, [name, melt] = ACIDS[code] ?? []
  // The far end first: every step turns the other way, but after a double bond with its hydrogens on one side it turns the same way again.
  let x = 0, y = 0, dir = 0, side = 1
  const pts: [number, number][] = [[0, 0]]
  for (let i = 1; i < s.c; i++) { const a = dir + side * 0.5; x += Math.cos(a); y += Math.sin(a); pts.push([x, y]); if (bent && bonds.includes(i)) { dir += side * 0.62 } else side = -side }
  return { s, bonds, bent, code, name, melt, pts, out: { c: s.c, n: bonds.length, w: bonds.length ? s.w : 0, trans: bonds.length && !bent ? 1 : 0, h: 2 * s.c - 2 * bonds.length, melt: melt ?? 9999, known: name ? 1 : 0, kinks: bent ? bonds.length : 0 } as Set }
}
export const acidSolved = (p: AcidSetup, vals: Set) => met(p.goal, acidAt(p, vals).out, { ...p.set, ...vals })
export const acidGoal = (p: AcidSetup): Verdict => judge(acidSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (v) => acidSolved(p, v)))

/* ---------- Longer, and more double bonds ---------- */
/** A chain and the places of its double bonds, counted from the acid end, as the enzymes count. */
export interface Rung { c: number; at: number[] }
export const MOVES = ['longer', 'at9', 'at6', 'at5'] as const
export type Move = (typeof MOVES)[number]
export interface LadderSetup { from: Rung; to: Rung; /** The most steps. */ most?: number; goal: { text: string } }
/** Two carbons join at the acid end, so every place moves up by two. A new double bond needs the next one exactly three further on, or none at all for place 9. */
export function climb(r: Rung, m: Move): Rung | undefined {
  if (m === 'longer') return r.c >= 22 ? undefined : { c: r.c + 2, at: r.at.map((a) => a + 2) }
  const k = { at9: 9, at6: 6, at5: 5 }[m], next = Math.min(...r.at, 99)
  if (r.at.length ? next !== k + 3 : m !== 'at9' || r.c < 14) return undefined
  return { c: r.c, at: [k, ...r.at] }
}
export const omega = (r: Rung) => (r.at.length ? r.c - Math.max(...r.at) : 0)
export const rungCode = (r: Rung) => `${r.c}:${r.at.length}${r.at.length ? ` n-${omega(r)}` : ''}`
export const RUNGS: Record<string, string> = { '16:0': 'palmitic acid', '18:0': 'stearic acid', '18:1 n-9': 'oleic acid', '18:2 n-6': 'linoleic acid', '18:3 n-3': 'alpha-linolenic acid', '20:4 n-6': 'arachidonic acid', '20:5 n-3': 'EPA', '20:3 n-9': 'Mead acid' }
const same = (a: Rung, b: Rung) => a.c === b.c && a.at.join() === b.at.join()
export const ladderSolved = (p: LadderSetup, path: Rung[]) => same(path.at(-1)!, p.to) && path.length - 1 <= (p.most ?? 99)
/** The fewest steps from one chain to another; undefined if your enzymes can't get there. */
export function ladderWay(from: Rung, to: Rung): number | undefined {
  let level = [from]
  const seen = new Map([[rungCode(from) + from.at, 1]])
  for (let k = 0; level.length && k < 12; k++) {
    if (level.some((r) => same(r, to))) return k
    level = level.flatMap((r) => MOVES.map((m) => climb(r, m)).filter((x): x is Rung => !!x && !seen.has(rungCode(x) + x.at) && !!seen.set(rungCode(x) + x.at, 1)))
  }
  return undefined
}
export const ladderGoal = (p: LadderSetup): Verdict => { const way = ladderWay(p.from, p.to); return judge(way === 0, () => way !== undefined && way <= (p.most ?? 99)) }

/* ---------- A boat that unloads ---------- */
/** off: percent of its fat that a boat from the liver has handed over. The boat is ours: 36 nm wide at first, 64 parts of fat, 15 of cholesterol, 12 of phospholipid and 9 of protein; as it shrinks it sheds some of its coat. */
export type BoatSetup = Live
const FULL = { fat: 64, chol: 15, coat: 12, prot: 9 }, WEIGHT = { fat: 0.915, chol: 0.99, coat: 1.03, prot: 1.35 }
export const BOATS: [string, number, number][] = [['VLDL', 0.95, 1.006], ['IDL', 1.006, 1.019], ['LDL', 1.019, 1.063]]
export function boatAt(p: Pick<BoatSetup, 'set'>, vals: Set) {
  const s = { off: 0, ...p.set, ...vals }, u = s.off / 100, parts = { fat: FULL.fat * (1 - u), chol: FULL.chol, coat: FULL.coat * (1 - 0.4 * u), prot: FULL.prot * (1 - 0.2 * u) }, mass = parts.fat + parts.chol + parts.coat + parts.prot, room = (q: typeof FULL) => q.fat / WEIGHT.fat + q.chol / WEIGHT.chol + q.coat / WEIGHT.coat + q.prot / WEIGHT.prot
  const density = mass / room(parts), wide = 36 * Math.cbrt(room(parts) / room(FULL)), kind = BOATS.findIndex(([, lo, hi]) => density >= lo && density < hi)
  return { s, parts, name: BOATS[kind]?.[0] ?? '', out: { off: s.off, density, wide, kind, fat: (100 * parts.fat) / mass, chol: (100 * parts.chol) / mass, prot: (100 * parts.prot) / mass, load: parts.chol } as Set }
}
export const boatSolved = (p: BoatSetup, vals: Set) => met(p.goal, boatAt(p, vals).out, { ...p.set, ...vals })
export const boatGoal = (p: BoatSetup): Verdict => judge(boatSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (v) => boatSolved(p, v)))

/* ---------- A blood test ---------- */
/** total, hdl, tg in mg/dL. LDL is what's left after HDL and a fifth of the triglycerides; from 400 on the short cut fails. */
export type PanelSetup = Live & { /** Keep the LDL to yourself until the goal is met. */ hide?: boolean }
export const MMOL = { chol: 38.67, tg: 88.57 }
export function panelAt(p: Pick<PanelSetup, 'set'>, vals: Set) {
  const s = { total: 180, hdl: 50, tg: 100, ...p.set, ...vals }, vldl = s.tg / 5, fails = s.tg >= 400, ldl = s.total - s.hdl - vldl
  return { s, vldl, fails, out: { total: s.total, hdl: s.hdl, tg: s.tg, vldl, ldl: fails ? 9999 : ldl, non: s.total - s.hdl, mmol: fails ? 9999 : ldl / MMOL.chol, fails: fails ? 1 : 0 } as Set }
}
export const panelSolved = (p: PanelSetup, vals: Set) => met(p.goal, panelAt(p, vals).out, { ...p.set, ...vals })
export const panelGoal = (p: PanelSetup): Verdict => judge(panelSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (v) => panelSolved(p, v)))
