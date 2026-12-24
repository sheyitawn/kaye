/* Puzzles for the nutrition unit on vitamins and minerals: switches that decide what a body can do, sockets waiting for the right helper, a meal whose iron only partly gets in, and the struts of a bone. */
import { anySetting, judge, starts, within } from './longrun'
import type { Verdict } from './nearest'
import { met, type Pic } from './sea'
import type { Range } from './chance'

type Set = Record<string, number>
type Window = [number, number]

/* ---------- Switches ---------- */
/** Up to four things that are there or not, and what the body looks like then. */
export interface SwitchesSetup {
  switches: { label: string; on: string; off: string; start?: boolean }[]
  /** good: the values that mean all is well. */
  lamps: { label: string; good: string[] }[]
  /** One row per setting, named by the switches from the first to the last: '101'. A dot stands for either. The first row that fits counts. say: why it looks like that. */
  rows: { at: string; show: string[]; say: string }[]
  /** What every lamp should show; an empty text leaves it open. */
  goal: { text: string; show: string[] }
  done?: string
}
export const switchesStart = (p: SwitchesSetup) => p.switches.map((s) => s.start ?? true)
export const switchesAt = (p: SwitchesSetup, on: boolean[]) => p.rows.find((r) => [...r.at].every((c, i) => c === '.' || (c === '1') === on[i]))
export const switchesSolved = (p: SwitchesSetup, on: boolean[]) => { const r = switchesAt(p, on); return !!r && p.goal.show.every((g, i) => !g || g === r.show[i]) }
export const switchesAll = (p: SwitchesSetup) => Array.from({ length: 2 ** p.switches.length }, (_, n) => p.switches.map((_, i) => ((n >> i) & 1) === 1))
export const switchesGoal = (p: SwitchesSetup): Verdict => {
  const all = switchesAll(p)
  if (!all.every((on) => switchesAt(p, on)?.show.length === p.lamps.length) || p.goal.show.length !== p.lamps.length) return 'impossible'
  return judge(switchesSolved(p, switchesStart(p)), () => all.some((on) => switchesSolved(p, on)))
}

/* ---------- Sockets ---------- */
/** needs: which token fits. why: said once it's in. */
export interface Station { title: string; does: string; needs: string; why: string }
/** job: what this one does, said when it's tried in the wrong place. */
export interface Token { id: string; name: string; job: string }
export interface SocketsSetup { tokens: Token[]; stations: Station[]; goal: { text: string }; done?: string }
export const socketFits = (p: SocketsSetup, station: number, token: string) => p.stations[station]?.needs === token
export const socketsSolved = (p: SocketsSetup, filled: (string | undefined)[]) => p.stations.every((_, i) => !!filled[i] && socketFits(p, i, filled[i]!))
export const socketsGoal = (p: SocketsSetup): Verdict => (p.stations.length > 1 && p.stations.every((s) => p.tokens.some((t) => t.id === s.needs)) && new Set(p.tokens.map((t) => t.id)).size === p.tokens.length ? 'open' : 'impossible')

/* ---------- What gets in from a meal ---------- */
/** plain: milligrams with the ordinary share. easy: milligrams with a share of their own (iron from blood and muscle). times: what it does to the ordinary share. */
export interface PotChoice { t: string; plain?: number; easy?: number; times?: number; why: string }
export interface PotSetup {
  what: string
  /** The shares, from 0 to 1, before anything helps or hinders. */
  share: number
  easyShare?: number
  /** The ordinary share never climbs above this. */
  cap?: number
  slots: { label: string; options: PotChoice[]; start?: number }[]
  /** Milligrams that belong at the right end of the bars. */
  top: number
  names?: { plate: string; body: string }
  digits?: number
  goal: { text: string; body?: Window; share?: Window; pick?: Record<number, number[]> }
  done?: string
}
export const potStart = (p: PotSetup) => p.slots.map((s) => s.start ?? 0)
export function potAt(p: PotSetup, pick: number[]) {
  const l = pick.map((k, i) => p.slots[i].options[k]), sum = (f: (o: PotChoice) => number | undefined) => l.reduce((a, o) => a + (f(o) ?? 0), 0)
  const plain = sum((o) => o.plain), easy = sum((o) => o.easy), share = Math.min(p.cap ?? 1, l.reduce((a, o) => a * (o.times ?? 1), p.share)), body = plain * share + easy * (p.easyShare ?? p.share), plate = plain + easy
  return { plate, body, share: plate ? body / plate : 0, plainShare: share, easy }
}
export const potSolved = (p: PotSetup, pick: number[]) => { const o = potAt(p, pick), g = p.goal; return within(o.body, g.body) && within(o.share, g.share) && Object.entries(g.pick ?? {}).every(([i, ok]) => ok.includes(pick[Number(i)])) }
export const potGoal = (p: PotSetup): Verdict => {
  const go = (i: number, pick: number[]): boolean => (i === p.slots.length ? potSolved(p, pick) : p.slots[i].options.some((_, k) => go(i + 1, [...pick, k])))
  return judge(potSolved(p, potStart(p)), () => go(0, []))
}

/* ---------- Struts in a bone ---------- */
/** Spongy bone as a net of struts. Every year some of it is dug out and some filled in again. */
export interface StrutsSetup extends Pic { sliders: Range[]; done?: string }
/** The struts of the picture: from and to, and how thick each is at the start. Repeatable. */
export const STRUTS = (() => {
  const cols = 8, rows = 6, at = (c: number, r: number): [number, number] => [22 + 42 * c + 9 * Math.sin(5.1 * c + 2.3 * r), 16 + 30 * r + 7 * Math.sin(3.7 * r + 4.9 * c)], out: { a: [number, number]; b: [number, number]; w: number }[] = []
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const w = (k: number) => 5.5 + 2.6 * Math.sin(12.9 * c + 7.8 * r + k)
    if (r < rows - 1) out.push({ a: at(c, r), b: at(c, r + 1), w: w(0) + 1.4 })
    if (c < cols - 1) out.push({ a: at(c, r), b: at(c + 1, r), w: w(2) })
  }
  return out
})()
/** A strut thinner than this is dug right through, and there's nothing left to fill. */
export const THIN = 1.6
/** dig, fill: percent of the bone taken out and put back in a year. years: how long. */
export function strutsAt(input: Set) {
  const p = { dig: 10, fill: 10, years: 0, ...input }, left = Math.min(1.1, ((100 - p.dig + p.fill) / 100) ** p.years)
  // The surface is what's dug at: a thin strut loses the same width as a thick one, so it goes first.
  const lost = 6.1 * (1 - left), now = STRUTS.map((s) => (s.w - lost < THIN ? 0 : s.w - lost)), gone = now.filter((w) => !w).length
  return { now, out: { mass: 100 * left, gone, all: STRUTS.length, years: p.years, dig: p.dig, fill: p.fill, change: p.fill - p.dig } }
}
export const strutsSolved = (p: StrutsSetup, vals: Set) => { const set = { ...p.set, ...vals }; return met(p.goal, strutsAt(set).out, set) }
export const strutsGoal = (p: StrutsSetup): Verdict => judge(strutsSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (v) => strutsSolved(p, v)))
