/* Counting and belief: the maths behind the pictures of maths unit 6. */
import type { Verdict } from './nearest'

export interface Range { param: string; min: number; max: number; step: number; value: number }

/** Every setting the sliders allow. */
function settings(sliders: Range[] = []): Record<string, number>[] {
  return sliders.reduce<Record<string, number>[]>((all, s) => {
    const n = Math.round((s.max - s.min) / s.step)
    return all.flatMap((set) => Array.from({ length: n + 1 }, (_, i) => ({ ...set, [s.param]: s.min + i * s.step })))
  }, [{}])
}
const starts = (sliders: Range[] = []) => Object.fromEntries(sliders.map((s) => [s.param, s.value]))
/** A share between 0 and 1: written as a number, or set by a slider in percent. */
const share = (v: number | string, set: Record<string, number>) => (typeof v === 'string' ? set[v] / 100 : v)
const judge = (start: boolean, reachable: () => boolean): Verdict => (start ? 'solved at the start' : reachable() ? 'open' : 'impossible')

/* Counting. */
export const fact = (n: number): number => (n < 2 ? 1 : n * fact(n - 1))
/** k things out of n, one after the other: n(n − 1)… */
export const inOrder = (n: number, k: number) => Array.from({ length: k }, (_, i) => n - i).reduce((a, b) => a * b, 1)
export const choose = (n: number, k: number) => (k < 0 || k > n ? 0 : Math.round(Array.from({ length: Math.min(k, n - k) }, (_, i) => (n - i) / (i + 1)).reduce((a, b) => a * b, 1)))

/* Pebbles: outcomes with a mass, events as piles of them, evidence that takes some away. */
export interface PebbleSetup {
  names: string[]
  mass?: number[]
  cols?: number
  start?: number[]
  /** The event is given, tapping changes nothing. */
  fixed?: boolean
  /** What you learn, and the pebbles that it leaves. */
  given?: { text: string; keep: number[] }
  goal?: { text: string; pick?: number[]; chance?: number; learn?: boolean }
}
export const pebbleChance = (p: PebbleSetup, picked: number[], learned: boolean) => {
  const left = p.names.map((_, i) => i).filter((i) => !learned || !p.given || p.given.keep.includes(i))
  const weigh = (is: number[]) => is.reduce((t, i) => t + (p.mass?.[i] ?? 1), 0)
  return { left, hits: left.filter((i) => picked.includes(i)), all: weigh(left), hit: weigh(left.filter((i) => picked.includes(i))) }
}
export function pebblesSolved(p: PebbleSetup, picked: number[], learned: boolean) {
  const g = p.goal
  if (!g || (g.learn && !learned)) return false
  if (g.pick) return picked.length === g.pick.length && g.pick.every((i) => picked.includes(i))
  if (g.chance === undefined) return !!g.learn
  const { hit, all } = pebbleChance(p, picked, learned)
  return Math.abs(hit / all - g.chance) < 1e-9
}
export const pebblesGoal = (p: PebbleSetup): Verdict =>
  judge(pebblesSolved(p, p.start ?? [], false), () => {
    if (p.goal?.learn && !p.given) return false
    const learned = !!p.goal?.learn
    if (p.fixed) return pebblesSolved(p, p.start ?? [], learned)
    if (p.goal?.pick) return p.goal.pick.every((i) => i >= 0 && i < p.names.length) && pebblesSolved(p, p.goal.pick, learned)
    return p.names.length <= 14 && Array.from({ length: 2 ** p.names.length }, (_, k) => p.names.map((_, i) => i).filter((i) => k & (1 << i))).some((s) => pebblesSolved(p, s, learned))
  })

/* A crowd with an alarm: who sets it off rightly, who wrongly. */
export interface CrowdSetup {
  n?: number
  /** Shares: a number from 0 to 1, or the name of a slider in percent. */
  prior: number | string
  hit: number | string
  wrong: number | string
  goal?: { text: string; real?: [number, number]; only?: boolean }
}
export const crowdOf = (p: CrowdSetup, set: Record<string, number>) => {
  const n = p.n ?? 1000
  const [a, h, w] = [share(p.prior, set), share(p.hit, set), share(p.wrong, set)]
  const [hits, falses] = [n * a * h, n * (1 - a) * w]
  return { n, hits, misses: n * a * (1 - h), falses, quiet: n * (1 - a) * (1 - w), real: hits / (hits + falses) }
}
export const crowdSolved = (p: CrowdSetup, set: Record<string, number>, only: boolean) => {
  if (!p.goal || (p.goal.only && !only)) return false
  const { real } = crowdOf(p, set)
  return !p.goal.real || (real >= p.goal.real[0] - 1e-9 && real <= p.goal.real[1] + 1e-9)
}
export const crowdGoal = (p: CrowdSetup & { sliders?: Range[] }): Verdict => judge(crowdSolved(p, starts(p.sliders), false), () => settings(p.sliders).some((s) => crowdSolved(p, s, true)))

/* A tree: what can happen, step by step. */
export interface Branch { name: string; p?: number; show?: string; then?: Branch[] }
export interface TreeSetup { branches: Branch[]; heads?: string[]; start?: string[]; counted?: boolean; goal?: { text: string; leaves: string[] } }
export interface Leaf { path: string; names: string[]; p: number; shows: string[] }
export const leavesOf = (branches: Branch[], names: string[] = [], p = 1, shows: string[] = []): Leaf[] =>
  branches.flatMap((b) => {
    const [n, q, s] = [[...names, b.name], p * (b.p ?? 1), [...shows, b.show ?? String(b.p ?? '')]]
    return b.then ? leavesOf(b.then, n, q, s) : [{ path: n.join('/'), names: n, p: q, shows: s }]
  })
export const treeSolved = (p: TreeSetup, picked: string[]) => !!p.goal && picked.length === p.goal.leaves.length && p.goal.leaves.every((l) => picked.includes(l))
export const treeGoal = (p: TreeSetup): Verdict => {
  const all = leavesOf(p.branches).map((l) => l.path)
  return judge(treeSolved(p, p.start ?? []), () => (p.goal?.leaves ?? []).every((l) => all.includes(l)) && !!p.goal?.leaves.length)
}
/** At every fork the chances add up to 1. */
export const treeSound = (branches: Branch[]): boolean => (branches.every((b) => b.p === undefined) || Math.abs(branches.reduce((t, b) => t + (b.p ?? 0), 0) - 1) < 1e-9) && branches.every((b) => !b.then || treeSound(b.then))

/* A square of mass 1, cut into cases: how wide each case is, and how much of it is filled. */
export interface Column { name: string; width?: number | string; height: number | string }
export interface MosaicSetup {
  panels: { name?: string; columns: Column[] }[]
  /** The case asked about when we look backwards. */
  back?: number
  goal?: { text: string; total?: number; back?: number; within?: number; flat?: boolean; flip?: boolean }
}
export const cut = (columns: Column[], set: Record<string, number>) => {
  const known = columns.reduce((t, c) => t + (c.width === undefined ? 0 : share(c.width, set)), 0)
  return columns.map((c) => ({ name: c.name, w: c.width === undefined ? 1 - known : share(c.width, set), h: share(c.height, set) }))
}
export const filled = (cols: { w: number; h: number }[]) => cols.reduce((t, c) => t + c.w * c.h, 0)
export function mosaicSolved(p: MosaicSetup, set: Record<string, number>) {
  const g = p.goal
  if (!g) return false
  const panels = p.panels.map((x) => cut(x.columns, set))
  const [a, b] = panels
  const near = (v: number, to: number) => Math.abs(v - to) <= (g.within ?? 0.005) + 1e-9
  if (g.flat) return a.every((c) => near(c.h, a[0].h))
  if (g.flip) return a.every((c, i) => c.h > b[i].h) && filled(a) < filled(b) - 1e-9
  if (g.total !== undefined && !near(filled(a), g.total)) return false
  const i = p.back ?? 0
  return g.back === undefined || near((a[i].w * a[i].h) / filled(a), g.back)
}
export const mosaicGoal = (p: MosaicSetup & { sliders?: Range[] }): Verdict => judge(mosaicSolved(p, starts(p.sliders)), () => settings(p.sliders).some((s) => mosaicSolved(p, s)))

/* A belief that is pushed by one piece of evidence after the other. */
export interface Signal { name: string; yes: number; no: number }
export interface BeliefSetup {
  prior: number
  what: string
  signals: Signal[]
  /** Which axis to show first. */
  log?: boolean
  goal?: { text: string; above?: number; below?: number; home?: boolean; presses?: number }
}
export const update = (p: number, s: Signal) => (p * s.yes) / (p * s.yes + (1 - p) * s.no)
export const beliefs = (p: BeliefSetup, heard: number[]) => heard.reduce((path, i) => [...path, update(path.at(-1)!, p.signals[i])], [p.prior])
export function beliefSolved(p: BeliefSetup, heard: number[]) {
  const g = p.goal
  if (!g || !heard.length || heard.length > (g.presses ?? 99)) return false
  const now = beliefs(p, heard).at(-1)!
  if (g.home) return heard.length > 1 && Math.abs(now - p.prior) < 0.005
  return (g.above === undefined || now > g.above) && (g.below === undefined || now < g.below)
}
/** The order doesn't matter, so it's enough to try how often each signal is heard. */
export const beliefGoal = (p: BeliefSetup): Verdict => {
  const most = p.goal?.presses ?? 10
  const mixes = (k: number, left: number): number[][] => (k === p.signals.length ? [[]] : Array.from({ length: left + 1 }, (_, n) => mixes(k + 1, left - n).map((m) => [...Array<number>(n).fill(k), ...m])).flat())
  return judge(false, () => mixes(0, most).some((m) => beliefSolved(p, m)))
}

/* Choosing k from n: find every way. */
export interface ChooseSetup { items: string[]; k: number; order?: boolean; goal?: { text: string } }
export const picks = (n: number, k: number, order?: boolean): number[][] =>
  k === 0 ? [[]] : picks(n, k - 1, order).flatMap((s) => Array.from({ length: n }, (_, i) => i).filter((i) => (order ? !s.includes(i) : i > (s.at(-1) ?? -1))).map((i) => [...s, i]))
export const chooseGoal = (p: ChooseSetup): Verdict => judge(false, () => p.k > 0 && p.k <= p.items.length && picks(p.items.length, p.k, p.order).length <= 24)

/* Pascal's triangle. */
export interface PascalSetup { rows: number; start?: [number, number]; goal?: { text: string; n: number; k: number } }
export const pascalSolved = (p: PascalSetup, at?: [number, number]) => !!p.goal && !!at && at[0] === p.goal.n && (at[1] === p.goal.k || at[1] === p.goal.n - p.goal.k)
export const pascalGoal = (p: PascalSetup): Verdict => judge(pascalSolved(p, p.start), () => !!p.goal && p.goal.n <= p.rows && p.goal.k >= 0 && p.goal.k <= p.goal.n)

/* Same day: k people, so many days. */
export interface RoomsSetup { days: number; start: number; max: number; goal?: { text: string; chance: number } }
/** The chance that at least two of k share a day. */
export const clash = (k: number, days: number) => 1 - Array.from({ length: k }, (_, i) => Math.max(0, 1 - i / days)).reduce((a, b) => a * b, 1)
/** The smallest number that gets there. */
export const roomsSolved = (p: RoomsSetup, k: number) => !!p.goal && clash(k, p.days) >= p.goal.chance && clash(k - 1, p.days) < p.goal.chance
export const roomsGoal = (p: RoomsSetup): Verdict => judge(roomsSolved(p, p.start), () => Array.from({ length: p.max - 1 }, (_, i) => i + 2).some((k) => roomsSolved(p, k)))

/* The game with the closed crates. */
export interface DoorsSetup { crates: number; vary?: boolean; thing: string; goal?: { text: string; games: number } }
export type Random = () => number
const pick = (r: Random, n: number) => Math.floor(r() * n)
/** The host leaves shut the crate you chose and one more, and never shows the prize. */
export const leftShut = (r: Random, n: number, prize: number, mine: number) => {
  if (prize !== mine) return prize
  const other = pick(r, n - 1)
  return other >= mine ? other + 1 : other
}
/** How often staying and switching win, out of `games` each. */
export function playDoors(r: Random, n: number, games: number) {
  let [stay, swap] = [0, 0]
  for (let i = 0; i < games; i++) {
    if (pick(r, n) === pick(r, n)) stay++
    const [prize, mine] = [pick(r, n), pick(r, n)]
    if (leftShut(r, n, prize, mine) === prize) swap++
  }
  return { stay, swap }
}
export const doorsGoal = (p: DoorsSetup): Verdict => judge(!!p.goal && p.goal.games <= 0, () => p.crates >= 3)

/* Try it many times. */
type With = Record<string, number>
export interface Experiment {
  events: string[]
  /** One try: which events happened (null: this try doesn't count for it), and what it looked like. */
  run: (r: Random, w: With) => { hits: (boolean | null)[]; show: string }
  truth: (w: With) => number[]
}
const shuffle = (r: Random, n: number) => {
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) { const j = pick(r, i + 1); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
export const EXPERIMENTS = {
  /** Two coins at once. */
  coins: {
    events: ['two heads', 'one of each', 'two tails'],
    run: (r) => { const c = [r() < 0.5, r() < 0.5]; const h = c.filter(Boolean).length; return { hits: [h === 2, h === 1, h === 0], show: c.map((x) => (x ? 'H' : 'T')).join(' ') } },
    truth: () => [0.25, 0.5, 0.25],
  },
  /** n tries that each work with a chance of 1 in n. */
  once: {
    events: ['at least one worked'],
    run: (r, { n = 6 }) => { const c = Array.from({ length: n }, () => r() < 1 / n); return { hits: [c.some(Boolean)], show: c.map((x) => (x ? '●' : '○')).join(' ') } },
    truth: ({ n = 6 }) => [1 - (1 - 1 / n) ** n],
  },
  /** n keys, hung on n hooks at random. */
  match: {
    events: ['at least one key is right'],
    run: (r, { n = 6 }) => { const a = shuffle(r, n); return { hits: [a.some((x, i) => x === i)], show: a.map((x) => x + 1).join(' ') } },
    truth: ({ n = 6 }) => [1 - Array.from({ length: n + 1 }, (_, k) => (-1) ** k / fact(k)).reduce((a, b) => a + b, 0)],
  },
  /** Two boats, each leaks with chance ½. How often do both leak, if we know one does? */
  twins: {
    events: ['both leak, given the first one does', 'both leak, given at least one does', 'both leak, given the one you looked at does'],
    run: (r) => { const b = [r() < 0.5, r() < 0.5]; const seen = pick(r, 2); const both = b[0] && b[1]; return { hits: [b[0] ? both : null, b[0] || b[1] ? both : null, b[seen] ? both : null], show: b.map((x) => (x ? 'leaks' : 'tight')).join(', ') } },
    truth: () => [1 / 2, 1 / 3, 1 / 2],
  },
  /** Up with chance p, else down, from `start` until 0 or `top`. */
  walk: {
    events: ['reached the top'],
    run: (r, { p = 0.5, start = 5, top = 10 }) => { let x = start; let n = 0; while (x > 0 && x < top && n < 100000) { x += r() < p ? 1 : -1; n++ } return { hits: [x === top], show: `${x === top ? 'top' : 'empty'} after ${n} steps` } },
    truth: ({ p = 0.5, start = 5, top = 10 }) => { const q = (1 - p) / p; return [Math.abs(q - 1) < 1e-9 ? start / top : (1 - q ** start) / (1 - q ** top)] },
  },
  /** Each plant doubles with chance p, else dies. Does the last one die? */
  split: {
    events: ['all gone in the end'],
    run: (r, { p = 0.6 }) => { let x = 1; let n = 0; while (x > 0 && x < 200) { let next = 0; for (let i = 0; i < x; i++) next += r() < p ? 2 : 0; x = next; n++ } return { hits: [x === 0], show: x ? 'still growing' : `gone after ${n} ${n === 1 ? 'week' : 'weeks'}` } },
    truth: ({ p = 0.6 }) => [Math.min(1, (1 - p) / p)],
  },
} satisfies Record<string, Experiment>
export type ExperimentName = keyof typeof EXPERIMENTS
export interface TriesSetup { kind: ExperimentName; with?: With; labels?: string[]; truth?: boolean; goal?: { text: string; n: number } }
/** Run it n times and count: how often each event happened, out of the tries that count for it. */
export function repeat(kind: ExperimentName, r: Random, n: number, w: With = {}) {
  const e: Experiment = EXPERIMENTS[kind]
  const count = e.events.map(() => ({ hit: 0, of: 0 }))
  let show = ''
  for (let i = 0; i < n; i++) {
    const t = e.run(r, w)
    show = t.show
    t.hits.forEach((h, k) => { if (h !== null) { count[k].of++; if (h) count[k].hit++ } })
  }
  return { count, show }
}
export const triesGoal = (p: TriesSetup): Verdict => judge(!!p.goal && p.goal.n <= 0, () => p.kind in EXPERIMENTS)

/* Counted once each: terms with a plus or a minus, and how often every piece of the sets gets counted. */
export interface TallySetup { names: string[]; goal?: { text: string } }
export const terms = (names: string[]) => Array.from({ length: 2 ** names.length - 1 }, (_, k) => names.filter((_, i) => (k + 1) & (1 << i)).join('')).sort((a, b) => a.length - b.length || (a < b ? -1 : 1))
/** How often a piece is counted: once for each term that contains it, with the term's sign. */
export const counted = (piece: string, signs: Record<string, number>) => Object.entries(signs).reduce((t, [term, s]) => t + ([...term].every((c) => piece.includes(c)) ? s : 0), 0)
export const tallySolved = (p: TallySetup, signs: Record<string, number>) => terms(p.names).every((piece) => counted(piece, signs) === 1)
export const tallyGoal = (p: TallySetup): Verdict => judge(tallySolved(p, {}), () => tallySolved(p, Object.fromEntries(terms(p.names).map((t) => [t, t.length % 2 ? 1 : -1]))))
