/*
 * How studies of food find things out, for the nutrition module: a claim that can fail, a hidden cause, who goes into
 * which group, risks in dots of people, shuffling labels, many tests at once, and all the studies in one picture.
 */
import { seeded } from './filters'
import { anySetting, bell, judge, starts } from './longrun'
import { met, type Quest, type Read } from './sea'
import type { Verdict } from './nearest'

type Set = Record<string, number>
type Range = { param: string; min: number; max: number; step: number; value: number }
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / (l.length || 1)

/* ---------- A sentence that can turn out wrong ---------- */
/** Every slot has some ways to fill it. ok: with this, a study could say no. why: what's missing, or what it gives. */
export interface ClaimSetup { ask: string; slots: { label: string; options: { t: string; ok?: boolean; why: string }[]; start?: number }[]; done?: string }
export const NOTHING = '(nothing)'
export const claimStart = (p: ClaimSetup) => p.slots.map((s) => s.start ?? 0)
export const claimAt = (p: ClaimSetup, pick: number[]) => ({ ok: p.slots.filter((s, i) => s.options[pick[i]].ok).length, all: p.slots.length, text: p.slots.map((s, i) => s.options[pick[i]].t).filter((t) => t !== NOTHING).join(' ') })
export const claimSolved = (p: ClaimSetup, pick: number[]) => claimAt(p, pick).ok === p.slots.length
export const claimGoal = (p: ClaimSetup): Verdict => judge(claimSolved(p, claimStart(p)), () => p.slots.every((s) => s.options.some((o) => o.ok)))

/* ---------- The hidden cause ---------- */
/** Two groups of people: those who do it and those who don't. inA, inB: percent of each who also have the hidden habit. base: percent who fall ill without it. hidden: how many times as many with it. true: what the food itself does, times. */
export interface LurkerSetup { names: { did: string; not: string; hidden: string; plain: string; ill: string }; set?: Set; sliders: Range[]; read?: Read[]; goal?: Quest }
export function lurkerAt(p: Pick<LurkerSetup, 'set'>, vals: Set) {
  const s = { inA: 20, inB: 20, base: 5, hidden: 4, real: 1, split: 0, ...p.set, ...vals }, side = (share: number, times: number) => { const low = Math.min(100, s.base * times), high = Math.min(100, s.base * s.hidden * times), h = Math.round(share), ill = [Math.round(((100 - h) * low) / 100), Math.round((h * high) / 100)]; return { h, low, high, all: ((100 - h) * low + h * high) / 100, ill } }
  const a = side(s.inA, s.real), b = side(s.inB, 1)
  return { s, a, b, out: { a: a.all, b: b.all, crude: a.all / b.all, real: s.real, gap: s.inA - s.inB, split: s.split } as Set }
}
export const lurkerSolved = (p: LurkerSetup, vals: Set) => met(p.goal, lurkerAt(p, vals).out, { ...p.set, ...vals })
export const lurkerGoal = (p: LurkerSetup): Verdict => judge(lurkerSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (v) => lurkerSolved(p, v)))

/* ---------- Who goes into which group ---------- */
/** way: 0 they choose, 1 the researcher chooses, 2 a coin. The traits pull on the choice by `pull`, which a coin doesn't see. secret: nobody measured this one. */
export interface AllotSetup { traits: { name: string; share: number; pull: number; secret?: boolean }[]; groups: [string, string]; set?: Set; sliders: Range[]; read?: Read[]; goal?: Quest }
export function allotAt(p: Pick<AllotSetup, 'traits' | 'set'>, vals: Set) {
  const s = { way: 0, n: 40, draw: 1, ...p.set, ...vals }, dice = seeded(100 * s.draw + 7), folk = Array.from({ length: s.n }, () => ({ has: p.traits.map((t) => dice() * 100 < t.share), luck: dice(), order: dice() }))
  const wish = (f: (typeof folk)[number]) => f.has.reduce((a, h, i) => a + (h ? 1 : -1) * p.traits[i].pull * (s.way === 1 ? 0.6 : 1), 0), key = (f: (typeof folk)[number]) => (s.way === 2 ? f.order : f.luck * 0.8 - wish(f))
  const line = [...folk].sort((a, b) => key(a) - key(b)), half = Math.floor(s.n / 2), sides = [line.slice(0, half), line.slice(half)]
  const share = p.traits.map((_, i) => sides.map((g) => (100 * g.filter((f) => f.has[i]).length) / (g.length || 1))), gaps = share.map(([a, b]) => Math.abs(a - b))
  return { s, sides, share, gaps, out: { worst: Math.max(...gaps), mean: mean(gaps), n: s.n, way: s.way } as Set }
}
export const allotSolved = (p: AllotSetup, vals: Set) => met(p.goal, allotAt(p, vals).out, { ...p.set, ...vals })
export const allotGoal = (p: AllotSetup): Verdict => judge(allotSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (v) => allotSolved(p, v)))

/* ---------- A thousand people ---------- */
/** base: how many of each `of` get it anyway. rr: times as many with it. */
export interface PeopleSetup { of?: number; names: { ill: string; more: string; less: string }; set?: Set; sliders: Range[]; read?: Read[]; goal?: Quest }
export function peopleAt(p: Pick<PeopleSetup, 'set' | 'of'>, vals: Set) {
  const s = { base: 50, rr: 1, ...p.set, ...vals }, of = p.of ?? 1000, now = Math.min(of, s.base * s.rr), diff = now - s.base, gap = Math.abs(diff)
  return { s, of, now, diff, out: { base: s.base, now, diff, gap, points: (100 * gap) / of, one: gap > 1e-9 ? of / gap : 9999, rel: 100 * (s.rr - 1), rr: s.rr } as Set }
}
export const peopleSolved = (p: PeopleSetup, vals: Set) => met(p.goal, peopleAt(p, vals).out, { ...p.set, ...vals })
export const peopleGoal = (p: PeopleSetup): Verdict => judge(peopleSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (v) => peopleSolved(p, v)))

/* ---------- Shuffle the labels ---------- */
/** diffs: each person measured twice, one number less the other. Or a and b: two groups. If nothing were going on, the labels could just as well sit the other way round. */
export interface ShuffleSetup { diffs?: number[]; a?: number[]; b?: number[]; unit: string; digits?: number; names: [string, string]; goal?: { text: string; times: number } }
export const shuffleReal = (p: Pick<ShuffleSetup, 'diffs' | 'a' | 'b'>) => (p.diffs ? mean(p.diffs) : mean(p.a!) - mean(p.b!))
export function shuffleOnce(p: Pick<ShuffleSetup, 'diffs' | 'a' | 'b'>, dice: () => number) {
  if (p.diffs) return mean(p.diffs.map((d) => (dice() < 0.5 ? -d : d)))
  const all = [...p.a!, ...p.b!]
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [all[i], all[j]] = [all[j], all[i]] }
  return mean(all.slice(0, p.a!.length)) - mean(all.slice(p.a!.length))
}
export const farOut = (v: number, real: number) => Math.abs(v) >= Math.abs(real) - 1e-9
/** Every way to flip the signs, counted: the share at least as far out as the real average. */
export function flipShare(diffs: number[]) {
  const n = diffs.length, real = mean(diffs); let far = 0
  for (let k = 0; k < 2 ** n; k++) if (farOut(diffs.reduce((a, d, i) => a + ((k >> i) & 1 ? -d : d), 0) / n, real)) far++
  return far / 2 ** n
}
export const shuffleGoal = (p: ShuffleSetup): Verdict => (p.goal && p.goal.times > 0 ? 'open' : 'solved at the start')

/* ---------- Twenty tests ---------- */
/** None of the foods does anything. tests: how many you try. line: 0 is p under 0.05, 1 is under 0.01, 2 is 0.05 shared out over the tests. */
export interface ShelfSetup { foods: string[]; set?: Set; sliders: Range[]; read?: Read[]; goal?: Quest & { rounds?: number } }
export const shelfLine = (line: number, tests: number) => (line === 2 ? 0.05 / tests : line === 1 ? 0.01 : 0.05)
export function shelfAt(p: Pick<ShelfSetup, 'set'>, vals: Set) {
  const s = { tests: 20, line: 0, ...p.set, ...vals }, cut = shelfLine(s.line, s.tests)
  return { s, cut, out: { any: 100 * (1 - (1 - cut) ** s.tests), expect: cut * s.tests, tests: s.tests, cut } as Set }
}
export const shelfDraw = (tests: number, dice: () => number) => Array.from({ length: tests }, () => dice())
export const shelfSolved = (p: ShelfSetup, vals: Set, rounds: number) => met(p.goal, shelfAt(p, vals).out, { ...p.set, ...vals }) && rounds >= (p.goal?.rounds ?? 0)
export const shelfGoal = (p: ShelfSetup): Verdict => judge(shelfSolved(p, starts(p.sliders), 0), () => anySetting(p.sliders, (v) => shelfSolved(p, v, 1e6)))

/* ---------- All the studies in one picture ---------- */
export interface Study { name: string; est: number; lo: number; hi: number; n?: number; /** Left out at the start. */ off?: boolean }
/** ratio: the effect is a number of times (1 is no difference, drawn on a doubling scale); else a difference (0). pool: draws the diamond. pick: tap the rows that rule out "no difference" instead of leaving rows out. */
export interface ForestSetup { rows: Study[]; ratio?: boolean; pool?: boolean; pick?: boolean; range: [number, number]; ticks: number[]; left: string; right: string; unit?: string; fixed?: boolean; read?: Read[]; goal?: Quest }
export const clear = (r: Pick<Study, 'lo' | 'hi'>, none: number) => r.lo > none || r.hi < none
export function forestAt(p: Pick<ForestSetup, 'rows' | 'ratio' | 'fixed'>, on: number[]) {
  const go = p.ratio ? Math.log : (v: number) => v, back = p.ratio ? Math.exp : (v: number) => v, none = p.ratio ? 1 : 0
  const all = p.rows.map((r) => ({ y: go(r.est), v: ((go(r.hi) - go(r.lo)) / 3.92) ** 2 })), kept = on.map((i) => all[i]), k = kept.length, w = kept.map((r) => 1 / r.v), W = w.reduce((a, b) => a + b, 0), m = kept.reduce((a, r, i) => a + w[i] * r.y, 0) / (W || 1), Q = kept.reduce((a, r, i) => a + w[i] * (r.y - m) ** 2, 0), C = W - w.reduce((a, b) => a + b * b, 0) / (W || 1)
  const tau = p.fixed || k < 2 ? 0 : Math.max(0, (Q - (k - 1)) / C), w2 = kept.map((r) => 1 / (r.v + tau)), W2 = w2.reduce((a, b) => a + b, 0), y = kept.reduce((a, r, i) => a + w2[i] * r.y, 0) / (W2 || 1), se = Math.sqrt(1 / (W2 || 1)), weight = p.rows.map((_, i) => (on.includes(i) ? (100 * w2[on.indexOf(i)]) / W2 : 0))
  const est = back(y), lo = back(y - 1.96 * se), hi = back(y + 1.96 * se)
  return { none, weight, est, lo, hi, out: { est, lo, hi, k, i2: k > 1 && Q > 0 ? Math.max(0, (100 * (Q - (k - 1))) / Q) : 0, heaviest: Math.max(0, ...weight), sure: k && clear({ lo, hi }, none) ? 1 : 0 } as Set }
}
export const forestStart = (p: ForestSetup) => (p.pick ? [] : p.rows.flatMap((r, i) => (r.off ? [] : [i])))
export function forestSolved(p: ForestSetup, on: number[]) {
  if (!p.goal) return false
  const none = p.ratio ? 1 : 0
  return p.pick ? p.rows.every((r, i) => clear(r, none) === on.includes(i)) : met(p.goal, forestAt(p, on).out, {})
}
export const forestGoal = (p: ForestSetup): Verdict => judge(forestSolved(p, forestStart(p)), () => { const n = p.rows.length; for (let k = 0; k < 2 ** n; k++) if (forestSolved(p, p.rows.flatMap((_, i) => ((k >> i) & 1 ? [i] : [])))) return true; return false })
/** Studies of one thing with a true effect of nothing, big ones and small ones. Used by the plot of what gets printed. */
export function drawer(seed: number, count: number, real: number) { const dice = seeded(seed); return Array.from({ length: count }, () => { const n = Math.round(20 * 40 ** dice()), se = 2 / Math.sqrt(n); return { n, se, y: real + se * bell(dice) } }) }
