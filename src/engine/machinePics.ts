/*
 * What the pictures of the machine learning unit show, and when their puzzles are solved.
 * The learning methods themselves are in machine.ts.
 */
import { ada, border, crowdOf, farApart, forest, gini, grow, inertia, islandsOf, leaves, mean, near, neighbours, assign, price as cutPrice, recentre, settleDown, share, sigmoid, softmax, spots, spread, treeModel, wrong, type Model, type Node, type P2, type Spot } from './machine'
import { anySetting, bell, judge, starts, within } from './longrun'
import { seaSolved, type Pic } from './sea'
import { seeded } from './filters'

type Set = Record<string, number>
type Window = [number, number]
const goalOf = <P extends Pic>(p: P, run: (p: P, set: Set) => { out: Set }) => judge(seaSolved(p, run, starts(p.sliders)), () => anySetting(p.sliders, (v) => seaSolved(p, run, v)))
/** Keeps the last results: the same settings are asked for again and again. */
function remember<T>(make: (key: string) => T) { const kept = new Map<string, T>(); return (key: string) => { let v = kept.get(key); if (v === undefined) { v = make(key); if (kept.size > 400) kept.clear(); kept.set(key, v) } return v } }

/* ---------- The map of decisions ---------- */
export interface VerdictSetup extends Pic { kind: 'near' | 'line' | 'tree' | 'forest' | 'ada'; shape: number; names: string[]; axes: [string, string]; /** A new patch you can drag. */ you?: P2; /** Lets the learner see patches the model has never met. */ fresh?: boolean }
export const VERDICT = { n: 60, seed: 1, wide: 1, turn: 0, k: 5, stretch: 1, /** The second number is given in units ten times smaller, so many times over. */ unit: 0, depth: 3, leaf: 1, trees: 20, rounds: 10, rate: 1, lambda: 0, power: 1, one: 0, wild: 0, /** Fresh patches come from brighter light: this much is added to their first number. */ shift: 0 }
interface Trained { train: Spot[]; test: Spot[]; model: Model; tree?: Node; heavy?: number[]; more: Set }
const trained = remember((key): Trained => {
  const [kind, shape, classes, s] = JSON.parse(key) as [VerdictSetup['kind'], number, number, typeof VERDICT], train = spots(shape, s.n, s.wide, s.seed, s.turn), test = spots(shape, 400, s.wide, s.seed + 500, s.turn).map((q) => ({ ...q, x: Math.max(0.1, Math.min(9.9, q.x + s.shift)) }))
  if (kind === 'near') return { train, test, model: near(train, classes, s.k, s.stretch * 10 ** s.unit), more: { k: s.k } }
  if (kind === 'line') { const b = border(train, classes, { power: s.power, lambda: s.lambda }); return { train, test, model: b.model, more: { biggest: Math.max(...b.weights.flatMap((r) => r.slice(1).map(Math.abs))) } } }
  if (kind === 'tree') { const t = grow(train, classes, { depth: s.depth, leaf: s.leaf }); return { train, test, model: treeModel(t), tree: t, more: { leaves: leaves(t) } } }
  if (kind === 'forest') { const f = forest(train, classes, { trees: s.trees, depth: s.depth, leaf: s.leaf, seed: s.seed + 3, one: s.one > 0, wild: s.wild > 0 }); return { train, test, model: f.model, more: { bag: 100 * f.out } } }
  const a = ada(train, s.rounds, s.rate)
  return { train, test, model: a.model, heavy: a.w, more: { say: a.team.at(-1)?.say ?? 0, err: 100 * (a.team.at(-1)?.err ?? 0) } }
})
export function verdictAt(p: Pick<VerdictSetup, 'kind' | 'shape' | 'names' | 'set'>, vals: Set, you?: P2) {
  const s = { ...VERDICT, ...p.set, ...vals }, q = trained(JSON.stringify([p.kind, p.shape, p.names.length, s])), here = you && q.model(...you)
  return { s, ...q, here, asked: you && p.kind === 'near' ? neighbours(q.train, you[0], you[1], s.k, s.stretch * 10 ** s.unit) : [], out: { own: 100 * wrong(q.model, q.train), fresh: 100 * wrong(q.model, q.test), ...q.more, ...(here && { here: 100 * Math.max(...here) }) } as Set }
}
export const verdictGoal = (p: VerdictSetup) => goalOf(p, (q, vals) => verdictAt(q, vals, q.you))

/* ---------- Cut the picture into boxes ---------- */
export interface Cut { on: number; by: 0 | 1; at: number }
export interface Room { x0: number; x1: number; y0: number; y1: number; spots: Spot[] }
export interface CutsSetup { shape: number; n: number; seed: number; wide?: number; names: string[]; axes: [string, string]; cuts?: Cut[]; /** Only counts mistakes, says nothing about mess. */ plain?: boolean; goal?: { text: string; cuts: number; wrong: number } }
export const cutSpots = (p: CutsSetup) => spots(p.shape, p.n, p.wide ?? 1, p.seed)
export function roomsOf(list: Spot[], cuts: Cut[]): Room[] {
  const rooms: Room[] = [{ x0: 0, x1: 10, y0: 0, y1: 10, spots: list }]
  for (const c of cuts) {
    const r = rooms[c.on], low = r.spots.filter((q) => (c.by ? q.y : q.x) <= c.at), high = r.spots.filter((q) => (c.by ? q.y : q.x) > c.at)
    rooms[c.on] = { ...r, spots: low, ...(c.by ? { y1: c.at } : { x1: c.at }) }
    rooms.push({ ...r, spots: high, ...(c.by ? { y0: c.at } : { x0: c.at }) })
  }
  return rooms
}
export const lost = (r: Room, classes: number) => (r.spots.length ? Math.round(r.spots.length * (1 - Math.max(...share(r.spots, classes)))) : 0)
export const cutPriceOf = (r: Room, classes: number, by: 0 | 1, at: number) => cutPrice(r.spots, classes, by, at)
export const messOf = (r: Room, classes: number) => (r.spots.length ? gini(share(r.spots, classes)) : 0)
export const cutsSolved = (p: CutsSetup, cuts: Cut[]) => !!p.goal && cuts.length <= p.goal.cuts && roomsOf(cutSpots(p), cuts).reduce((s, r) => s + lost(r, p.names.length), 0) <= p.goal.wrong
export function cutsGoal(p: CutsSetup) {
  const list = cutSpots(p), first = p.cuts ?? [], bad = (cuts: Cut[]) => roomsOf(list, cuts).reduce((s, r) => s + lost(r, p.names.length), 0)
  const more = (cuts: Cut[]) => roomsOf(list, cuts).flatMap((r, on) => ([0, 1] as const).flatMap((by) => Array.from({ length: 39 }, (_, i) => (i + 1) / 4).filter((at) => at > (by ? r.y0 : r.x0) && at < (by ? r.y1 : r.x1)).map((at): Cut => ({ on, by, at }))))
  const search = (cuts: Cut[]): boolean => bad(cuts) <= p.goal!.wrong || (cuts.length < p.goal!.cuts && more(cuts).map((c) => ({ c, b: bad([...cuts, c]) })).sort((a, b) => a.b - b.b).slice(0, 40).some((q) => search([...cuts, q.c])))
  return judge(cutsSolved(p, first), () => search(first))
}

/* ---------- Where to put the bar ---------- */
export interface CutoffSetup extends Pic { /** What you look for, and the rest. */ names: [string, string]; unit?: string }
export const CUTOFF = { n: 60, part: 0.3, sep: 1.8, seed: 2, bar: 50, miss: 1, alarm: 1 }
export function scoresOf(s: Pick<typeof CUTOFF, 'n' | 'part' | 'sep' | 'seed'>) {
  const dice = seeded(s.seed), yes = Math.round(s.n * s.part), draw = (m: number) => 100 * sigmoid(1.1 * (m + bell(dice)))
  return { yes: Array.from({ length: yes }, () => draw(s.sep / 2)).sort((a, b) => a - b), no: Array.from({ length: s.n - yes }, () => draw(-s.sep / 2)).sort((a, b) => a - b) }
}
export function cutoffAt(p: Pick<CutoffSetup, 'set'>, vals: Set) {
  const s = { ...CUTOFF, ...p.set, ...vals }, { yes, no } = scoresOf(s), tp = yes.filter((v) => v >= s.bar).length, fp = no.filter((v) => v >= s.bar).length, fn = yes.length - tp, tn = no.length - fp
  return { s, yes, no, out: { tp, fp, fn, tn, precision: tp + fp ? (100 * tp) / (tp + fp) : NaN, recall: (100 * tp) / yes.length, f1: (200 * tp) / (2 * tp + fp + fn), right: (100 * (tp + tn)) / s.n, cost: s.miss * fn + s.alarm * fp, lazy: (100 * no.length) / s.n, fpr: (100 * fp) / no.length } as Set }
}
export const cutoffGoal = (p: CutoffSetup) => goalOf(p, cutoffAt)

/* ---------- Who is taken for whom ---------- */
export interface MixupsSetup { names: string[]; /** Rows: what it really is. Columns: what the model said. */ m: number[][]; view?: number; goal?: { text: string; cell: [number, number]; view: number } }
/** 0 counts, 1 share of the row, 2 share of the column, 3 share of the row without the right ones. */
export function mixupsAt(m: number[][], view: number) {
  const rows = m.map((r) => r.reduce((a, b) => a + b, 0)), cols = m[0].map((_, j) => m.reduce((a, r) => a + r[j], 0))
  return m.map((r, i) => r.map((v, j) => (view === 0 ? v : view === 2 ? (100 * v) / cols[j] : view === 3 && i === j ? 0 : (100 * v) / rows[i])))
}
export const mixupsGoal = (p: MixupsSetup) => {
  const t = mixupsAt(p.m, p.goal!.view), [i, j] = p.goal!.cell, worst = Math.max(...t.flatMap((r, a) => r.filter((_, b) => b !== a)))
  return judge(false, () => i !== j && t[i][j] === worst)
}

/* ---------- Scores into shares ---------- */
export interface SoftmaxSetup extends Pic { names: string[]; /** Which one it really is: then the price of the answer is shown. */ truth?: number }
export function softmaxAt(p: Pick<SoftmaxSetup, 'names' | 'truth' | 'set'>, vals: Set) {
  const s: Set = { heat: 1, ...p.set, ...vals }, scores = p.names.map((_, i) => s[`s${i}`] ?? 0), shares = softmax(scores, s.heat), out: Set = Object.fromEntries(shares.map((v, i) => [`p${i}`, 100 * v]))
  if (p.truth !== undefined) out.loss = -Math.log(shares[p.truth])
  out.top = 100 * Math.max(...shares)
  return { s, scores, shares, out }
}
export const softmaxGoal = (p: SoftmaxSetup) => goalOf(p, softmaxAt)

/* ---------- Everybody sits the exam once ---------- */
export interface FoldsSetup extends Pic { shape: number; /** One or two rivals. */ names: string[] }
export const FOLDS = { n: 60, K: 5, turn: 1, k1: 1, k2: 15, seed: 4, wide: 1.2 }
const folded = remember((key) => {
  const [shape, classes, s] = JSON.parse(key) as [number, number, typeof FOLDS], dice = seeded(s.seed + 77), list = spots(shape, s.n, s.wide, s.seed).map((v) => ({ v, d: dice() })).sort((a, b) => a.d - b.d).map((q) => q.v)
  const err = (k: number) => Array.from({ length: s.K }, (_, j) => { const cut = (i: number) => Math.floor((i * s.n) / s.K), a = cut(j), b = cut(j + 1); return 100 * wrong(near([...list.slice(0, a), ...list.slice(b)], classes, k), list.slice(a, b)) })
  return { list, a: err(s.k1), b: err(s.k2) }
})
export function foldsAt(p: Pick<FoldsSetup, 'shape' | 'names' | 'set'>, vals: Set) {
  const s = { ...FOLDS, ...p.set, ...vals }, classes = p.shape === 2 ? 3 : 2, q = folded(JSON.stringify([p.shape, classes, { ...s, turn: 0 }])), two = p.names.length > 1
  return { s, ...q, out: { a: mean(q.a), sa: spread(q.a), ...(two && { b: mean(q.b), sb: spread(q.b), gap: mean(q.a) - mean(q.b), wins: q.a.filter((v, i) => v > q.b[i]).length }), fits: s.K * p.names.length, per: s.n - s.n / s.K, low: Math.min(...q.a), high: Math.max(...q.a) } as Set }
}
export const foldsGoal = (p: FoldsSetup) => goalOf(p, foldsAt)

/* ---------- Three piles ---------- */
export interface Trip { name: string; tag: string; n: number }
/** The number of a pile: 0 to learn from, 1 to choose with, 2 the exam, 3 shuffled over all three. */
export interface PilesSetup { trips: Trip[]; start?: number[]; seed?: number; goal: { text: string; shares: [Window, Window, Window] } }
/** Every trip films a few things, many times. Pictures of one thing look nearly the same. */
function film(trip: number, n: number, seed: number) {
  const dice = seeded(seed * 100 + trip), light: P2 = [0.9 * bell(dice), 0.9 * bell(dice)], things = Array.from({ length: 4 }, (_, i) => ({ c: i % 2, at: [light[0] + 0.95 * bell(dice), light[1] + (i % 2 ? 0.95 : -0.95) + 0.95 * bell(dice)] as P2 }))
  return Array.from({ length: n }, (_, i) => { const q = things[i % 4]; return { x: q.at[0] + 0.05 * bell(dice), y: q.at[1] + 0.05 * bell(dice), c: q.c } })
}
export function pilesAt(p: PilesSetup, pile: number[]) {
  const seed = p.seed ?? 1, sets: Spot[][] = [[], [], []]
  p.trips.forEach((t, i) => film(i, t.n, seed).forEach((s, j) => sets[pile[i] === 3 ? (j % 10 < 6 ? 0 : j % 10 < 8 ? 1 : 2) : pile[i]].push(s)))
  const all = sets.reduce((a, l) => a + l.length, 0), shares = sets.map((l) => (100 * l.length) / all), tags = [...new Set(p.trips.map((t) => t.tag))], learn = near(sets[0], 2, 1)
  const lacks = [0, 2].map((k) => tags.filter((g) => !p.trips.some((t, i) => t.tag === g && (pile[i] === k || pile[i] === 3))))
  const fresh = Array.from({ length: 60 }, (_, i) => film(1000 + i, 8, seed)).flat(), score = (l: Spot[]) => (sets[0].length && l.length ? 100 * (1 - wrong(learn, l)) : NaN)
  return { shares, leak: pile.filter((v) => v === 3).length, lacks, exam: score(sets[2]), real: score(fresh) }
}
export const pilesSolved = (p: PilesSetup, pile: number[]) => { const q = pilesAt(p, pile); return !q.leak && q.lacks.every((l) => !l.length) && q.shares.every((v, i) => within(v, p.goal.shares[i])) }
export const pilesGoal = (p: PilesSetup) => {
  const n = p.trips.length, start = p.start ?? p.trips.map(() => 3)
  return judge(pilesSolved(p, start), () => { for (let c = 0; c < 3 ** n; c++) { const pile = p.trips.map((_, i) => Math.floor(c / 3 ** i) % 3), n3 = [0, 1, 2].map((k) => p.trips.reduce((s, t, i) => s + (pile[i] === k ? t.n : 0), 0)), all = n3[0] + n3[1] + n3[2]; if (n3.every((v, i) => within((100 * v) / all, p.goal.shares[i])) && pilesSolved(p, pile)) return true } return false })
}

/* ---------- Downhill ---------- */
export interface DescentSetup extends Pic { land: 'bowl' | 'two'; names: [string, string]; from: P2; /** The start can be dragged. */ drag?: boolean }
export const DESCENT = { rate: 0.1, steps: 20, ratio: 1, tilt: 0, batch: 0, rough: 3, cool: 0, seed: 1 }
export const REACH = 5
const HOLES: [number, number, number, number][] = [[2.4, -2.2, -0.6, 2.4], [1.3, 2.2, 1, 1.3]]
export function landAt(p: Pick<DescentSetup, 'land'>, s: Pick<typeof DESCENT, 'ratio' | 'tilt'>, a: number, b: number): { loss: number; slope: P2 } {
  if (p.land === 'bowl') { const c = Math.cos((s.tilt * Math.PI) / 180), q = Math.sin((s.tilt * Math.PI) / 180), u = c * a + q * b, v = -q * a + c * b; return { loss: (u * u + s.ratio * v * v) / 2, slope: [c * u - q * s.ratio * v, q * u + c * s.ratio * v] } }
  let loss = 2.6 + 0.004 * (a * a + b * b), sa = 0.008 * a, sb = 0.008 * b
  for (const [deep, x, y, wide] of HOLES) { const e = deep * Math.exp(-((a - x) ** 2 + (b - y) ** 2) / (2 * wide)); loss -= e; sa += (e * (a - x)) / wide; sb += (e * (b - y)) / wide }
  return { loss, slope: [sa, sb] }
}
export function descentAt(p: Pick<DescentSetup, 'land' | 'from' | 'set'>, vals: Set, from = p.from) {
  const s = { ...DESCENT, ...p.set, ...vals }, dice = seeded(s.seed), path: P2[] = [from], most = 400
  let [a, b] = from, need = Infinity
  for (let i = 0; i < most; i++) {
    const { slope } = landAt(p, s, a, b), eta = s.rate / (1 + s.cool * i), jolt = s.batch > 0 ? s.rough / Math.sqrt(s.batch) : 0
    a -= eta * (slope[0] + jolt * bell(dice)); b -= eta * (slope[1] + jolt * bell(dice))
    if (Math.abs(a) > 1e6 || Math.abs(b) > 1e6) { a = Math.sign(a) * 1e6; b = Math.sign(b) * 1e6 }
    path.push([a, b])
    if (need === Infinity && Math.hypot(a, b) < 0.1) need = i + 1
  }
  const end = path[s.steps], far = Math.hypot(...end), last = path.slice(Math.max(1, s.steps - 20), s.steps + 1).map((q) => Math.hypot(...q))
  return { s, path: path.slice(0, s.steps + 1), out: { loss: landAt(p, s, ...end).loss, first: landAt(p, s, ...from).loss, far, need, trembles: Math.sqrt(mean(last.map((v) => v * v))), away: far > Math.hypot(...from) ? 1 : 0, left: end[0] < 0 ? 1 : 0, seen: s.steps * (s.batch || 1000), steps: s.steps } as Set }
}
const places = (r: number, snap: number) => { const k = Math.floor(r / snap), l = Array.from({ length: 2 * k + 1 }, (_, i) => (i - k) * snap); return l.flatMap((x) => l.map((y): P2 => [x, y])) }
export const descentSolved = (p: DescentSetup, from: P2, vals: Set) => seaSolved(p, (q, v) => descentAt(q, v, from), vals)
export const descentGoal = (p: DescentSetup) => judge(descentSolved(p, p.from, starts(p.sliders)), () => anySetting(p.sliders, (v) => descentSolved(p, p.from, v)) || (!!p.drag && places(REACH, 1).some((f) => descentSolved(p, f, starts(p.sliders)))))

/* ---------- A price on large numbers ---------- */
export interface PriceSetup extends Pic { names: [string, string]; /** Where the misfit alone is smallest. */ best: P2; /** How steep the misfit rises: along, both, across. */ H: [number, number, number] }
/** The cheapest pair for misfit plus price. `mix`: 0 squares (ridge), 1 plain sizes (lasso). */
export function cheapest(best: P2, [a, c, b]: [number, number, number], price: number, mix: number): P2 {
  const l1 = price * mix, l2 = price * (1 - mix), shrink = (v: number) => Math.sign(v) * Math.max(0, Math.abs(v) - l1)
  let [x, y] = best
  for (let i = 0; i < 400; i++) { x = shrink(a * best[0] + c * (best[1] - y)) / (a + l2); y = shrink(b * best[1] + c * (best[0] - x)) / (b + l2) }
  return [x + 0, y + 0]
}
export function priceAt(p: Pick<PriceSetup, 'best' | 'H' | 'set'>, vals: Set) {
  const s = { price: 0, mix: 1, ...p.set, ...vals }, at = cheapest(p.best, p.H, s.price, s.mix), [u, v] = [at[0] - p.best[0], at[1] - p.best[1]], [a, c, b] = p.H
  return { s, at, path: Array.from({ length: 61 }, (_, i) => cheapest(p.best, p.H, (i / 60) ** 2 * 12, s.mix)), out: { w1: at[0], w2: at[1], zeros: at.filter((q) => Math.abs(q) < 1e-6).length, misfit: (a * u * u + 2 * c * u * v + b * v * v) / 2, size: Math.abs(at[0]) + Math.abs(at[1]) } as Set }
}
export const priceGoal = (p: PriceSetup) => goalOf(p, priceAt)

/* ---------- Groups that find themselves ---------- */
export interface HuddleSetup { shape: number; n: number; seed: number; k: number; /** Where the centres stand at first; they can be dragged. */ start?: P2[]; /** Buttons for another number of groups. */ choose?: boolean; /** No sums of squares. */ plain?: boolean; axes?: [string, string]; goal?: { text: string; inertia?: Window; k?: Window; rounds?: Window } }
export const huddleSpots = (p: Pick<HuddleSetup, 'shape' | 'n' | 'seed'>) => crowdOf(p.shape, p.n, p.seed)
export const huddleStart = (p: Pick<HuddleSetup, 'shape' | 'n' | 'seed'>, k: number, go: number): P2[] => { const dice = seeded(p.seed * 31 + go + 9), pts = huddleSpots(p), at = new Set<number>(); while (at.size < k) at.add(Math.floor(dice() * pts.length)); return [...at].map((i) => pts[i].map((v) => Math.round(v * 2) / 2) as P2) }
export interface Huddle { mids: P2[]; of: number[] | null; rounds: number; still: boolean }
export const huddleStep = (pts: P2[], h: Huddle): Huddle => {
  if (!h.of) return { ...h, of: assign(pts, h.mids) }
  const mids = recentre(pts, h.of, h.mids), of = assign(pts, mids)
  return { mids, of, rounds: h.rounds + 1, still: of.every((v, i) => v === h.of![i]) }
}
export const huddleSolved = (p: HuddleSetup, h: Huddle) => !!p.goal && h.still && within(inertia(huddleSpots(p), h.mids), p.goal.inertia) && within(h.mids.length, p.goal.k) && within(h.rounds, p.goal.rounds)
export const huddleGoal = (p: HuddleSetup) => {
  const pts = huddleSpots(p), ks = p.choose ? [1, 2, 3, 4, 5, 6, 7, 8] : [p.k]
  return judge(false, () => ks.some((k) => Array.from({ length: 60 }, (_, i) => (i % 2 ? farApart(pts, k, seeded(i + 1)) : huddleStart(p, k, i))).some((start) => { const q = settleDown(pts, start.map((m) => m.map((v) => Math.round(v * 2) / 2) as P2)); return huddleSolved(p, { mids: q.mids, of: q.of, rounds: q.rounds, still: true }) })))
}

/* ---------- Islands ---------- */
export interface IslandsSetup extends Pic { shape: number; n: number; seed: number; /** Loners, strewn anywhere. */ strays?: number }
export const islandSpots = (p: Pick<IslandsSetup, 'shape' | 'n' | 'seed' | 'strays'>) => { const dice = seeded(p.seed + 40); return [...crowdOf(p.shape, p.n, p.seed), ...Array.from({ length: p.strays ?? 0 }, (): P2 => [0.3 + 9.4 * dice(), 0.3 + 9.4 * dice()])] }
export function islandsAt(p: IslandsSetup, vals: Set) {
  const s = { eps: 0.6, min: 5, ...p.set, ...vals }, pts = islandSpots(p), q = islandsOf(pts, s.eps, s.min), sizes = Array.from({ length: q.groups }, (_, k) => q.of.filter((v) => v === k).length).sort((a, b) => b - a)
  return { s, pts, ...q, out: { groups: q.groups, odd: q.odd, cores: q.cores, large: sizes[0] ?? 0, second: sizes[1] ?? 0 } as Set }
}
export const islandsGoal = (p: IslandsSetup) => goalOf(p, islandsAt)

/* ---------- Unroll it, or press it flat ---------- */
export type UnrollSetup = Pic
const ROLL = Array.from({ length: 90 }, (_, i) => { const t = 1.5 * Math.PI * (1 + (2 * (i + 0.5)) / 90), arc = (u: number) => (u * Math.sqrt(1 + u * u) + Math.asinh(u)) / 2; return { t, long: arc(t) } })
/** way 0: press flat onto a line at `angle`; way 1: unroll, `open` percent of the way. */
export function unrollAt(p: UnrollSetup, vals: Set) {
  const s = { way: 0, angle: 0, open: 0, ...p.set, ...vals }, a = (s.angle * Math.PI) / 180, f = s.way ? s.open / 100 : 0, [lo, hi] = [ROLL[0].long, ROLL.at(-1)!.long]
  // Unrolling: the spiral turns into a straight line of the same length, bit by bit.
  const at = ROLL.map(({ t, long }): P2 => { const [x, y] = [(4.6 * t * Math.cos(t)) / 14.2, (4.6 * t * Math.sin(t)) / 14.2], line = 4.6 * (2 * ((long - lo) / (hi - lo)) - 1); return [x * (1 - f) + line * f, y * (1 - f) - 0 * f] })
  const flat = at.map(([x, y]) => (s.way ? x : x * Math.cos(a) + y * Math.sin(a))), order = (v: number[]) => v.map((_, i) => v.map((w, j) => ({ j, d: Math.abs(w - v[i]) })).filter((q) => q.j !== i).sort((q, r) => q.d - r.d).slice(0, 6).map((q) => q.j)), truth = order(ROLL.map((r) => r.long)), now = order(flat)
  return { s, at, flat, along: ROLL.map((r) => (r.long - lo) / (hi - lo)), out: { kept: (100 * truth.reduce((n, l, i) => n + l.filter((j) => now[i].includes(j)).length, 0)) / (6 * ROLL.length) } as Set }
}
export const unrollGoal = (p: UnrollSetup) => goalOf(p, unrollAt)

/* ---------- A picture in a few colours ---------- */
export type TintSetup = Pic
export const WIDE = 34, TALL = 22
type RGB = [number, number, number]
/** The lagoon in 34 by 22 dots: sky, water, water hyacinth, a canoe, and one small red bottle. */
export const SCENE = (() => {
  const dice = seeded(12), dots: { c: RGB; what: number }[] = []
  for (let y = 0; y < TALL; y++) for (let x = 0; x < WIDE; x++) {
    const green = ((x - 7) / 6.5) ** 2 + ((y - 14) / 4) ** 2 < 1 || ((x - 2) / 4) ** 2 + ((y - 20) / 2.6) ** 2 < 1, wood = y > 8 && y < 12 && Math.abs(x - 23) < 7 - (y - 9) * 1.4, red = y > 15 && y < 18 && x > 24 && x < 28
    const [what, base]: [number, RGB] = red ? [4, [214, 52, 40]] : wood ? [3, [96, 62, 38]] : green ? [2, [82, 138, 58]] : y < 7 ? [0, [186, 208, 224]] : [1, [104, 122, 116]], shade = what === 1 ? 14 * Math.sin(1.3 * y + 0.4 * x) : what === 0 ? -2.2 * y : 0
    dots.push({ what, c: base.map((v) => Math.round(Math.max(0, Math.min(255, v + shade + 9 * bell(dice))))) as RGB })
  }
  return dots
})()
const gap = (a: RGB, b: RGB) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
const tinted = remember((key) => {
  const [k, seed] = JSON.parse(key) as [number, number], px = SCENE.map((d) => d.c)
  let best: { mids: RGB[]; of: number[]; sum: number } | undefined
  for (let go = 0; go < 6; go++) {
    const dice = seeded(seed * 50 + go), mids: RGB[] = [px[Math.floor(dice() * px.length)]]
    while (mids.length < k) { const d = px.map((c) => Math.min(...mids.map((m) => gap(c, m)))), all = d.reduce((a, b) => a + b, 0); let u = dice() * all, i = 0; while (i < px.length - 1 && (u -= d[i]) > 0) i++; mids.push(px[i]) }
    let of: number[] = []
    for (let r = 0; r < 40; r++) {
      const next = px.map((c) => mids.reduce((b, m, i) => (gap(c, m) < gap(c, mids[b]) ? i : b), 0)), same = next.every((v, i) => v === of[i])
      of = next
      if (same) break
      const sums = mids.map(() => [0, 0, 0, 0]); px.forEach((c, i) => { const q = sums[of[i]]; q[0] += c[0]; q[1] += c[1]; q[2] += c[2]; q[3]++ }); sums.forEach((q, i) => { if (q[3]) mids[i] = [q[0] / q[3], q[1] / q[3], q[2] / q[3]] })
    }
    const sum = px.reduce((a, c, i) => a + gap(c, mids[of[i]]), 0)
    if (!best || sum < best.sum - 1e-6) best = { mids: [...mids], of, sum }
  }
  return best!
})
export function tintAt(p: TintSetup, vals: Set) {
  const s = { k: 3, seed: 1, ...p.set, ...vals }, q = tinted(JSON.stringify([s.k, s.seed])), red = SCENE.flatMap((d, i) => (d.what === 4 ? [q.of[i]] : [])), votes = q.mids.map((_, i) => red.filter((v) => v === i).length), own = votes.indexOf(Math.max(...votes)), size = q.of.filter((v) => v === own).length
  return { s, ...q, out: { k: s.k, own: (100 * votes[own]) / size, off: Math.sqrt(q.sum / (3 * SCENE.length)), bottle: red.length } as Set }
}
export const tintGoal = (p: TintSetup) => goalOf(p, tintAt)

/* ---------- Which harbour today? ---------- */
export interface BanditSetup { places: { name: string; p: number }[]; trips: number; seed: number; goal?: { text: string; finds: number } }
/** What each visit will bring is fixed beforehand, so the order of the visits doesn't change the luck. */
export const luck = (p: BanditSetup) => p.places.map((q, i) => { const dice = seeded(p.seed * 10 + i); return Array.from({ length: p.trips }, () => dice() < q.p) })
export function banditAt(p: BanditSetup, visits: number[]) {
  const l = luck(p), tries = p.places.map(() => 0), hits = p.places.map(() => 0), log = visits.map((v) => { const ok = l[v][tries[v]]; tries[v]++; if (ok) hits[v]++; return ok })
  return { tries, hits, log, finds: hits.reduce((a, b) => a + b, 0), left: p.trips - visits.length }
}
/** Tries every place m times, then stays with the best one. */
export function tryFirst(p: BanditSetup, m: number) { const visits: number[] = []; while (visits.length < p.trips) { if (visits.length < m * p.places.length) visits.push(visits.length % p.places.length); else { const q = banditAt(p, visits), rate = q.hits.map((h, i) => h / q.tries[i]); visits.push(rate.indexOf(Math.max(...rate))) } } return visits }
export const banditSolved = (p: BanditSetup, visits: number[]) => !!p.goal && visits.length === p.trips && banditAt(p, visits).finds >= p.goal.finds
export const banditGoal = (p: BanditSetup) => judge(false, () => Array.from({ length: Math.floor(p.trips / p.places.length) }, (_, i) => tryFirst(p, i + 1)).some((v) => banditSolved(p, v)))
