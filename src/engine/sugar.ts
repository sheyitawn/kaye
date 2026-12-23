/*
 * Sugar, starch and fibre, for the nutrition module: rings in chains with free ends, five enzymes that each cut one kind
 * of link, a pancreas that you run yourself, and rice that is cooked and cooled.
 */
import { anySetting, judge, starts } from './longrun'
import { met, type Quest, type Read } from './sea'
import type { Verdict } from './nearest'

type Set = Record<string, number>
type Range = { param: string; min: number; max: number; step: number; value: number }
interface Live { set?: Set; sliders: Range[]; read?: Read[]; goal?: Quest }

/* ---------- Chains with free ends ---------- */
/** n: rings of glucose. shape: 0 one long chain, 1 a branch every 8 rings, 2 a branch every 4. bond: 0 the link your enzymes cut, 1 the one they can't. cuts: rounds; each round takes one ring off every free end. */
export type StarchSetup = Live
export const EVERY = [0, 8, 4]
export interface Bead { up: number; depth: number; lane: number; /** The round in which it comes off. */ off: number }
export function beads(n: number, every: number) {
  const list: Bead[] = [], kids: number[][] = []
  const add = (up: number) => { list.push({ up, depth: up < 0 ? 0 : list[up].depth + 1, lane: 0, off: 0 }); kids.push([]); if (up >= 0) kids[up].push(list.length - 1); return list.length - 1 }
  // Tips grow in turn, a whole stretch at a time; at its end a stretch splits in two.
  const tips = [-1]
  while (list.length < n) { let at = tips.shift()!; for (let i = 0; i < (every || n) && list.length < n; i++) at = add(at); tips.push(at, at) }
  let lane = 0
  const place = (i: number): number => { const down = kids[i].map(place); return (list[i].lane = down.length ? down.reduce((a, b) => a + b, 0) / down.length : lane++) }
  const last = (i: number): number => (list[i].off = 1 + Math.max(0, ...kids[i].map(last)))
  place(0); last(0)
  return { list, lanes: lane, ends: kids.filter((k) => !k.length).length }
}
export function starchAt(p: Pick<StarchSetup, 'set'>, vals: Set) {
  const s = { n: 12, shape: 0, bond: 0, cuts: 0, ...p.set, ...vals }, b = beads(s.n, EVERY[s.shape]), rounds = Math.max(1, b.list[0].off - 1), free = (i: number) => !s.bond && s.cuts > 0 && (b.list[i].off <= s.cuts || s.cuts >= rounds), loose = b.list.filter((_, i) => free(i)).length
  return { s, ...b, free, out: { n: s.n, ends: b.ends, free: loose, share: (100 * loose) / s.n, left: s.n - loose, rounds: s.bond ? 9999 : rounds, bond: s.bond, shape: s.shape } as Set }
}
export const starchSolved = (p: StarchSetup, vals: Set) => met(p.goal, starchAt(p, vals).out, { ...p.set, ...vals })
export const starchGoal = (p: StarchSetup): Verdict => judge(starchSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (v) => starchSolved(p, v)))

/* ---------- Five enzymes, one kind of link each ---------- */
export const ENZYMES = ['amylase', 'maltase', 'dextrinase', 'sucrase', 'lactase'] as const
type Link = 'long' | 'short' | 'branch' | 'table' | 'milk' | 'beta'
export type Ring = 'glucose' | 'fructose' | 'galactose'
export interface Piece { name: string; rings: { x: number; y: number; ring?: Ring }[]; links: [number, number, Link][] }
const row = (n: number, x: number, y: number, step = 26) => Array.from({ length: n }, (_, i) => ({ x: x + i * step, y }))
export const PLATE: Record<string, Piece> = {
  starch: { name: 'starch', rings: [...row(11, 20, 34), ...row(4, 150, 66)], links: [...Array.from({ length: 10 }, (_, i): [number, number, Link] => [i, i + 1, i % 2 ? 'long' : 'short']), [5, 11, 'branch'], [11, 12, 'short'], [12, 13, 'long'], [13, 14, 'short']] },
  sugar: { name: 'table sugar', rings: [{ x: 20, y: 116 }, { x: 46, y: 116, ring: 'fructose' }], links: [[0, 1, 'table']] },
  milk: { name: 'milk sugar', rings: [{ x: 128, y: 116 }, { x: 154, y: 116, ring: 'galactose' }], links: [[0, 1, 'milk']] },
  fibre: { name: 'cellulose', rings: row(5, 212, 116), links: Array.from({ length: 4 }, (_, i): [number, number, Link] => [i, i + 1, 'beta']) },
}
/** on: 1 or 0 for each enzyme. Maltase and dextrinase wait for the short pieces that amylase leaves. */
export function cutBy(on: number[], link: Link) { const [amy, mal, iso, suc, lac] = on; return link === 'long' ? !!amy : link === 'short' ? !!(amy && mal) : link === 'branch' ? !!(amy && iso) : link === 'table' ? !!suc : link === 'milk' ? !!lac : false }
/** For each food: the rings that ended up alone. */
export function snipAt(foods: string[], on: number[]) {
  const alone = foods.map((id) => { const { rings, links } = PLATE[id], kept = links.filter(([, , l]) => !cutBy(on, l)); return rings.map((_, i) => !kept.some(([a, b]) => a === i || b === i)) })
  const rings = (id: string) => { const i = foods.indexOf(id); return i < 0 ? 0 : alone[i].filter(Boolean).length }, count = (kind: Ring) => foods.reduce((a, id, i) => a + PLATE[id].rings.filter((r, k) => alone[i][k] && (r.ring ?? 'glucose') === kind).length, 0)
  const all = foods.reduce((a, id) => a + PLATE[id].rings.length, 0), free = alone.flat().filter(Boolean).length
  return { alone, out: { free, left: all - free, starch: rings('starch'), glucose: count('glucose'), fructose: count('fructose'), galactose: count('galactose'), used: on.reduce((a, b) => a + b, 0) } as Set }
}
/** patient: the enzymes this patient has. Switch yours until the same pieces are left. */
export interface SnipSetup { foods: string[]; on: number[]; patient?: number[]; goal: Quest }
const looks = (p: SnipSetup, on: number[]) => snipAt(p.foods, on).alone.flat().map(Number).join('') + p.foods.flatMap((id) => PLATE[id].links.map(([, , l]) => Number(cutBy(on, l)))).join('')
export const snipSolved = (p: SnipSetup, on: number[]) => (p.patient ? on.every((v, i) => v === p.patient![i]) : met(p.goal, snipAt(p.foods, on).out, {}))
export const snipGoal = (p: SnipSetup): Verdict => {
  const all = Array.from({ length: 32 }, (_, k) => [0, 1, 2, 3, 4].map((i) => (k >> i) & 1))
  // Two faults that leave the same pieces can't be told apart.
  if (p.patient && all.filter((o) => looks(p, o) === looks(p, p.patient!)).length > 1) return 'impossible'
  return judge(snipSolved(p, p.on), () => all.some((o) => snipSolved(p, o)))
}

/* ---------- You are the pancreas ---------- */
/** Milligrams of glucose in a decilitre of blood, a quarter of an hour per turn. The numbers are made up; the delays are the point. */
export const ACTS = ['wait', 'some', 'lots', 'glucagon'] as const
export type Act = (typeof ACTS)[number]
const DOSE: Record<Act, number> = { wait: 12, some: 55, lots: 130, glucagon: 4 }
/** meals: minute and grams. walk: from which minute to which, and how hard. band: where the level should stay. acts: the buttons on offer. */
export interface PancreasSetup { meals: [number, number][]; walk?: [number, number, number]; turns: number; band: [number, number]; acts?: Act[]; goal: { text: string } }
export interface Blood { G: number; X: number; Y: number; k: number; high: number; low: number; line: number[] }
export const bloodStart = (): Blood => ({ G: 90, X: 12, Y: 0, k: 0, high: 0, low: 0, line: [90] })
/** Grams a minute that come out of the gut. */
export const arriving = (meals: [number, number][], t: number) => meals.reduce((a, [at, g]) => { const u = t - at; return u > 0 ? a + (g * u * Math.exp(-u / 30)) / 900 : a }, 0)
export function bloodTurn(s: Blood, act: Act, p: PancreasSetup): Blood {
  let { G, X, Y, high, low } = s
  const line = [...s.line]
  for (let i = 0; i < 15; i++) {
    const t = s.k * 15 + i, walk = p.walk && t >= p.walk[0] && t < p.walk[1] ? p.walk[2] : 0
    X += (DOSE[act] - X) / 25; Y += ((act === 'glucagon' ? 1 : 0) - Y) / 12
    G += 5.2 * arriving(p.meals, t) + 2.3 * Math.exp(-0.035 * X) + 2.2 * Y - (0.0085 + 0.00075 * X + 0.012 * walk) * G
    if (G > p.band[1]) high++
    if (G < p.band[0]) low++
    if (i % 5 === 4) line.push(G)
  }
  return { G, X, Y, k: s.k + 1, high, low, line }
}
export const bloodSolved = (p: PancreasSetup, s: Blood) => s.k >= p.turns && !s.high && !s.low
/** Is there a row of taps that keeps the level inside? Keeps one state for every small patch, so it stays quick. */
export function bloodWay(p: PancreasSetup, acts: readonly Act[] = p.acts ?? ACTS) {
  let level = [bloodStart()]
  for (let k = 0; k < p.turns; k++) { const seen = new Map<string, Blood>(); for (const s of level) for (const a of acts) { const n = bloodTurn(s, a, p); if (!n.high && !n.low) { const key = `${Math.round(n.G / 2)} ${Math.round(n.X / 4)} ${Math.round(n.Y * 8)}`; if (!seen.has(key)) seen.set(key, n) } } level = [...seen.values()] }
  return level.length > 0
}
export const pancreasGoal = (p: PancreasSetup): Verdict => judge(false, () => bloodWay(p))

/* ---------- Rice, cooked and cooled ---------- */
/** cook: minutes in boiling water. cold: hours in the fridge afterwards. hot: 1 if it's heated again. Fresh and after 24 hours cold (0.64 and 1.65 g in 100 g) are measured; the way between them is drawn by us. */
export type GranuleSetup = Live
const setIn = (h: number) => (1 - Math.exp(-h / 9)) / (1 - Math.exp(-24 / 9))
export function granuleAt(p: Pick<GranuleSetup, 'set'>, vals: Set) {
  const s = { cook: 0, cold: 0, hot: 0, ...p.set, ...vals }, melted = Math.min(1, s.cook / 15), back = melted * setIn(s.cold), order = 1 - melted + 0.35 * back
  return { s, melted, order, out: { soft: 100 * melted, hidden: melted >= 1 ? 0.64 + 1.01 * back : 9999, cold: s.cold, hot: s.hot, cook: s.cook } as Set }
}
export const granuleSolved = (p: GranuleSetup, vals: Set) => met(p.goal, granuleAt(p, vals).out, { ...p.set, ...vals })
export const granuleGoal = (p: GranuleSetup): Verdict => judge(granuleSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (v) => granuleSolved(p, v)))
