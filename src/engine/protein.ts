/*
 * Protein, for the nutrition module: a chain that folds so that its water-hating parts end up inside, enzymes that wake each
 * other and cut a chain at certain letters, a barrel whose shortest stave says how much protein you can use, and the band
 * round a child's arm.
 */
import { anySetting, judge, starts } from './longrun'
import { met, type Quest, type Read } from './sea'
import type { Verdict } from './nearest'

type Set = Record<string, number>

/* ---------- One chain that folds ---------- */
/** beads: H hates water, P likes it. turns: at every bead but the two ends, 0 straight on, 1 left, -1 right. */
export interface FoldSetup {
  beads: string
  turns?: number[]
  /** How many pairs of water-hating beads have to touch. */
  goal: { text: string; pairs: number }
  /** Then heat it: the shape goes, the chain stays. */
  heat?: { ask: string; done: string }
}
export const straight = (p: Pick<FoldSetup, 'beads' | 'turns'>) => p.turns ?? Array.from({ length: p.beads.length - 2 }, () => 0)
export function foldAt(beads: string, turns: number[]) {
  const spots: [number, number][] = [[0, 0], [1, 0]]
  let dx = 1, dy = 0
  for (const t of turns) { if (t) [dx, dy] = t > 0 ? [dy, -dx] : [-dy, dx]; const [x, y] = spots.at(-1)!; spots.push([x + dx, y + dy]) }
  const key = (x: number, y: number) => `${x},${y}`, at = new Map(spots.map(([x, y], i) => [key(x, y), i])), around = (i: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => at.get(key(spots[i][0] + a, spots[i][1] + b)))
  const pairs: [number, number][] = [], wet = new Set<number>()
  spots.forEach((_, i) => { if (beads[i] !== 'H') return; for (const j of around(i)) { if (j === undefined) wet.add(i); else if (j > i + 1 && beads[j] === 'H') pairs.push([i, j]) } })
  return { spots, clash: at.size < spots.length, pairs, wet }
}
/** The next way the chain can turn at one bead without running into itself. */
export function turnAt(beads: string, turns: number[], i: number) {
  for (const step of [1, 2]) { const next = turns.map((t, k) => (k === i ? ((t + 1 + step) % 3) - 1 : t)); if (!foldAt(beads, next).clash) return next }
  return turns
}
export const foldSolved = (p: FoldSetup, turns: number[]) => foldAt(p.beads, turns).pairs.length >= p.goal.pairs
/** The most pairs that any fold of this chain can reach, by trying them all. */
export function bestFold(beads: string) {
  let best = 0, way: number[] = []
  const n = beads.length, taken = new Map<string, number>([['0,0', 0], ['1,0', 1]]), turns: number[] = []
  const go = (x: number, y: number, dx: number, dy: number, i: number, pairs: number, bent: boolean) => {
    if (i === n) { if (pairs > best) { best = pairs; way = [...turns] } return }
    for (const t of bent ? [0, 1, -1] : [0, 1]) {
      const [ex, ey] = t ? (t > 0 ? [dy, -dx] : [-dy, dx]) : [dx, dy], u = x + ex, v = y + ey, k = `${u},${v}`
      if (taken.has(k)) continue
      let more = 0
      if (beads[i] === 'H') for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = taken.get(`${u + a},${v + b}`); if (j !== undefined && j < i - 1 && beads[j] === 'H') more++ }
      taken.set(k, i); turns.push(t); go(u, v, ex, ey, i + 1, pairs + more, bent || !!t); turns.pop(); taken.delete(k)
    }
  }
  go(1, 0, 1, 0, 2, 0, false)
  return { best, way }
}
export const foldGoal = (p: FoldSetup): Verdict => judge(foldSolved(p, straight(p)), () => bestFold(p.beads).best >= p.goal.pairs)

/* ---------- Enzymes that wake each other ---------- */
/** What each one is called when it's let out, what it's called once it's awake, and who wakes it. */
export const CUTTERS: { name: string; awake: string; by?: number; after?: string[] }[] = [
  { name: 'pepsin and acid', awake: 'pepsin', after: ['Phe', 'Tyr', 'Trp'] },
  { name: 'enteropeptidase', awake: 'enteropeptidase' },
  { name: 'trypsinogen', awake: 'trypsin', by: 1, after: ['Lys', 'Arg'] },
  { name: 'chymotrypsinogen', awake: 'chymotrypsin', by: 2, after: ['Phe', 'Tyr', 'Trp', 'Leu', 'Met'] },
  { name: 'procarboxypeptidase', awake: 'carboxypeptidase', by: 2 },
]
/** chain: three-letter names. on: 1 for every cutter that's there. patient: what a patient has; then yours should give the same pieces, with exactly the cutters in goal.on. */
export interface CleaveSetup { chain: string[]; on: number[]; show?: number[]; patient?: number[]; goal: { text: string; ready?: number; on?: number[]; most?: number }; done?: string }
export const awake = (on: number[], k: number): boolean => !!on[k] && (CUTTERS[k].by === undefined || awake(on, CUTTERS[k].by!))
export function cleaveAt(chain: string[], on: number[]) {
  const cut = new Set<number>()
  chain.forEach((a, i) => { if (i < chain.length - 1 && CUTTERS.some((c, k) => c.after?.includes(a) && awake(on, k))) cut.add(i) })
  const group = () => { const out: number[][] = [[]]; chain.forEach((_, i) => { out.at(-1)!.push(i); if (cut.has(i) && i < chain.length - 1) out.push([]) }); return out }
  // Carboxypeptidase takes letters off the tail, one by one, until three are left.
  if (awake(on, 4)) for (const g of group()) for (let k = g.length - 1; k > 2; k--) cut.add(g[k - 1])
  const pieces = group(), ready = pieces.filter((g) => g.length <= 3).reduce((a, g) => a + g.length, 0)
  return { cut, pieces, out: { pieces: pieces.length, longest: Math.max(...pieces.map((g) => g.length)), ready: (100 * ready) / chain.length, used: on.filter(Boolean).length } }
}
export function cleaveSolved(p: CleaveSetup, on: number[]) {
  const now = cleaveAt(p.chain, on)
  if (p.patient && [...now.cut].sort().join() !== [...cleaveAt(p.chain, p.patient).cut].sort().join()) return false
  return (!p.goal.on || p.goal.on.join() === on.join()) && now.out.ready >= (p.goal.ready ?? 0) - 1e-9 && now.out.used <= (p.goal.most ?? 99)
}
export const cleaveGoal = (p: CleaveSetup): Verdict => {
  const show = p.show ?? CUTTERS.map((_, k) => k)
  return judge(cleaveSolved(p, p.on), () => Array.from({ length: 2 ** show.length }, (_, m) => p.on.map((v, k) => (show.includes(k) ? (m >> show.indexOf(k)) & 1 : v))).some((on) => cleaveSolved(p, on)))
}

/* ---------- The band round the arm ---------- */
/** The rule for children of 6 to 59 months: under 115 mm, or a dent that stays in both feet, goes to a treatment centre; from 115 to under 125 mm is moderate. */
export interface TapeSetup { kids: { name: string; mm: number; dent?: boolean; note?: string }[]; goal: { text: string }; done?: string }
export const SENT = ['treatment centre, now', 'extra food, and check again', 'no sign of wasting here']
export const tapeRule = (k: { mm: number; dent?: boolean }) => (k.dent || k.mm < 115 ? 0 : k.mm < 125 ? 1 : 2)
export const tapeRight = (p: TapeSetup, picks: (number | undefined)[]) => p.kids.filter((k, i) => picks[i] === tapeRule(k)).length
export const tapeSolved = (p: TapeSetup, picks: (number | undefined)[]) => tapeRight(p, picks) === p.kids.length
/** Worth doing only if a dent matters for somebody whose arm looks fine. */
export const tapeGoal = (p: TapeSetup): Verdict => judge(p.kids.length < 2, () => p.kids.some((k) => k.dent && k.mm >= 115) && new Set(p.kids.map(tapeRule)).size > 1)

/* ---------- The shortest stave ---------- */
export const STAVES = ['his', 'ile', 'leu', 'lys', 'saa', 'aaa', 'thr', 'trp', 'val'] as const
export type Stave = (typeof STAVES)[number]
/** Milligrams in each gram of the protein that a body older than three can use to the last bit (FAO 2013). */
export const PATTERN: Record<Stave, number> = { his: 16, ile: 30, leu: 61, lys: 48, saa: 23, aaa: 41, thr: 25, trp: 6.6, val: 40 }
export const STAVE_NAMES: Record<Stave, string> = { his: 'histidine', ile: 'isoleucine', leu: 'leucine', lys: 'lysine', saa: 'methionine and cysteine', aaa: 'phenylalanine and tyrosine', thr: 'threonine', trp: 'tryptophan', val: 'valine' }
/** Per 100 g: energy, grams of protein, and milligrams of the nine in the order of STAVES (USDA). */
export interface Amino { name: string; kcal: number; p: number; mg: number[] }
export const AMINO: Record<string, Amino> = {
  rice: { name: 'Rice, boiled', kcal: 130, p: 2.69, mg: [63, 116, 222, 97, 118, 234, 96, 31, 164] }, // 168878
  beans: { name: 'Beans, boiled', kcal: 116, p: 7.73, mg: [240, 314, 592, 523, 195, 701, 294, 95, 368] }, // 173759, cowpeas
  maize: { name: 'Maize meal, dry', kcal: 362, p: 8.12, mg: [248, 291, 996, 228, 316, 729, 305, 57, 411] }, // 169750
  yam: { name: 'Yam, boiled', kcal: 116, p: 1.49, mg: [33, 50, 94, 58, 38, 108, 52, 12, 60] }, // 170072
  cassava: { name: 'Cassava', kcal: 160, p: 1.36, mg: [20, 27, 39, 44, 39, 43, 28, 19, 35] }, // 169985, raw
  egg: { name: 'Egg, boiled', kcal: 155, p: 12.6, mg: [298, 686, 1080, 904, 684, 1181, 604, 153, 767] }, // 173424
  groundnuts: { name: 'Groundnuts, roasted', kcal: 587, p: 24.4, mg: [599, 833, 1540, 850, 595, 2193, 811, 230, 993] }, // 173806
  melon: { name: 'Melon seeds', kcal: 557, p: 28.3, mg: [775, 1340, 2150, 887, 1272, 3050, 1110, 390, 1560] }, // 169407, watermelon seed kernels, close to egusi
  fish: { name: 'Mackerel', kcal: 205, p: 18.6, mg: [548, 857, 1510, 1710, 750, 1354, 815, 208, 958] }, // 175119, raw weight
  milk: { name: 'Milk, whole', kcal: 61, p: 3.15, mg: [95, 163, 299, 264, 102, 322, 134, 40, 206] }, // 171265
  soya: { name: 'Soya beans, roasted', kcal: 449, p: 43.3, mg: [1070, 1920, 3220, 2630, 1172, 3570, 1720, 575, 1980] }, // 172441
  chicken: { name: 'Chicken, roasted', kcal: 197, p: 29.8, mg: [897, 1520, 2200, 2470, 1197, 2150, 1240, 340, 1460] }, // 171075, breast with skin
  bread: { name: 'White bread', kcal: 266, p: 8.85, mg: [198, 307, 610, 196, 345, 715, 241, 109, 357] }, // 174924, amino acids of white flour, 168894
}
/** The part of each amino acid that is taken up by the end of the small bowel, measured in people (FAO figures, as printed by de Vries-ten Have 2020). */
export const GUT: Record<string, number[]> = { rice: [0.99, 0.75, 0.81, 0.92, 0.92, 0.83, 0.82, 0.89, 0.88], beans: [0.81, 0.77, 0.77, 0.81, 0.74, 0.77, 0.74, 0.69, 0.74] }
/** Portions on the plate; with gut set, only what's taken up counts; with kg set, the staves are measured against a day's need instead of against the protein eaten. */
export interface BarrelSetup { rows: { id: string; unit: string; g: number; n?: number; max: number; name?: string }[]; kg?: number; gut?: boolean; read?: Read[]; goal?: Quest }
/** Grams of protein a day for each kilogram, the amount that covers nearly every healthy adult. */
export const DAY = 0.83
export function barrelAt(p: BarrelSetup, vals: Set) {
  const rows = p.rows.map((r) => { const n = vals[r.id] ?? r.n ?? 0; return { ...r, n, food: AMINO[r.id], amount: (n * r.g) / 100 } }), sum = (f: (r: (typeof rows)[number]) => number) => rows.reduce((a, r) => a + r.amount * f(r), 0)
  const protein = sum((r) => r.food.p), kcal = sum((r) => r.food.kcal), base = p.kg ? p.kg * DAY : protein
  const staves = STAVES.map((id, k) => ({ id, name: STAVE_NAMES[id], mg: sum((r) => r.food.mg[k] * (p.gut ? GUT[r.id][k] : 1)), need: PATTERN[id] * base })).map((s) => ({ ...s, part: s.need ? (100 * s.mg) / s.need : 0 }))
  const low = staves.reduce((a, b) => (b.part < a.part ? b : a)), usable = (protein * Math.min(100, low.part)) / 100
  return { rows, staves, low, out: { p: protein, kcal, low: low.part, lowest: STAVES.indexOf(low.id), usable: p.kg ? NaN : usable, lys: staves[3].mg, foods: rows.filter((r) => r.n > 0).length, g: rows.reduce((a, r) => a + r.n * r.g, 0), ...Object.fromEntries(staves.map((s) => [s.id, s.part])) } as Set }
}
const steps = (p: BarrelSetup) => p.rows.map((r) => ({ param: r.id, min: 0, max: r.max, step: 1, value: r.n ?? 0 }))
export const barrelSolved = (p: BarrelSetup, vals: Set) => met(p.goal, barrelAt(p, vals).out, vals)
export const barrelGoal = (p: BarrelSetup): Verdict => judge(barrelSolved(p, starts(steps(p))), () => anySetting(steps(p), (v) => barrelSolved(p, v)))
