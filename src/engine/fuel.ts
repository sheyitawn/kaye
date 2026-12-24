/*
 * The engine, for the nutrition module: little machines you run by hand (glucose split in two, the citric acid cycle, a dam full
 * of protons, a fatty acid cut up, nitrogen turned into urea, a drink taken apart), a road map of the body's fuels with
 * its one-way streets, and a rota that says which organ burns what, and when.
 */
import { judge, within } from './longrun'
import type { Verdict } from './nearest'

type Window = [number, number]
type Stocks = Record<string, number>

/* ---------- Machines you run by hand ---------- */
/** One way a move can go: it needs the stocks in `at` to be within their windows, uses up `take` and leaves `give`. */
interface Way { at?: Record<string, Window>; take?: Stocks; give?: Stocks; say: string }
export interface Move { label: string; ways: Way[] }
interface Works { start: Stocks; most?: Stocks; moves: Record<string, Move>; /** What to say when a stock runs out, or is full. */ out: Record<string, string>; full?: Record<string, string> }
export type Scene = 'split' | 'wheel' | 'dam' | 'chop' | 'urea' | 'drink'
const CARBONS = [4, 6, 5, 4, 4, 4]
/** Carbons in the molecule on the wheel at each stop. */
export const carbonsAt = (stop: number) => CARBONS[stop]
export const WORKS: Record<Scene, Works> = {
  split: {
    start: { glu: 1, atp: 2, nad: 2, nadh: 0, pyr: 0, lac: 0, o: 0, burnt: 0 },
    moves: {
      split: { label: 'Split a glucose', ways: [{ take: { glu: 1, atp: 2, nad: 2 }, give: { atp: 4, nadh: 2, pyr: 2 }, say: 'You paid 2 ATP and got 4 back. Two carriers took electrons, and two pyruvates are left.' }] },
      lac: { label: 'Pyruvate to lactate', ways: [{ take: { pyr: 1, nadh: 1 }, give: { lac: 1, nad: 1 }, say: 'The carrier gave its electrons to pyruvate. That’s lactate now, and the carrier is free again.' }] },
      chain: { label: 'Unload a carrier', ways: [{ at: { o: [1, 99] }, take: { nadh: 1, o: 1 }, give: { nad: 1 }, say: 'In the mitochondrion the electrons went to oxygen. The carrier is free again.' }] },
      burn: { label: 'Pyruvate to the mitochondrion', ways: [{ at: { o: [1, 99] }, take: { pyr: 1 }, give: { burnt: 1 }, say: 'This pyruvate goes on to the wheel, where the rest of its energy is.' }] },
    },
    out: { glu: 'There’s no glucose left.', atp: 'The first steps cost 2 ATP, and you haven’t got them.', nad: 'No empty carrier is left to take the electrons, so the splitting stops.', nadh: 'No carrier is full, so there’s nothing to hand over.', pyr: 'There’s no pyruvate to work on.', o: 'That road needs oxygen, and there’s none.' },
  },
  wheel: {
    start: { ac: 1, at: 0, turns: 0, nad: 6, fad: 2, nadh: 0, fadh: 0, gtp: 0, co2: 0, o: 8 },
    moves: {
      join: { label: 'Join an acetyl-CoA', ways: [{ at: { at: [0, 0] }, take: { ac: 1 }, give: { at: 1 }, say: 'Two carbons joined the four that were waiting. Now there are six.' }, { at: { at: [1, 5] }, take: { never: 1 }, say: '' }] },
      step: {
        label: 'Next step',
        ways: [
          { at: { at: [1, 1] }, take: { nad: 1 }, give: { at: 1, nadh: 1, co2: 1 }, say: 'One carbon left as CO₂, and a carrier took electrons. Five carbons remain.' },
          { at: { at: [2, 2] }, take: { nad: 1 }, give: { at: 1, nadh: 1, co2: 1 }, say: 'A second CO₂ left, and a second carrier was loaded. Four carbons remain.' },
          { at: { at: [3, 3] }, give: { at: 1, gtp: 1 }, say: 'One GTP was made here, on the spot. It’s worth one ATP.' },
          { at: { at: [4, 4] }, take: { fad: 1 }, give: { at: 1, fadh: 1 }, say: 'Another kind of carrier, FAD, took electrons.' },
          { at: { at: [5, 5] }, take: { nad: 1, at: 5 }, give: { nadh: 1, turns: 1 }, say: 'A third NADH, and four carbons are left, as at the start.' },
          { at: { at: [0, 0] }, take: { start: 1 }, say: '' },
        ],
      },
      unload: { label: 'Unload a carrier', ways: [{ at: { nadh: [1, 99] }, take: { nadh: 1, o: 1 }, give: { nad: 1 }, say: 'NADH handed its electrons on, and in the end oxygen took them.' }, { take: { fadh: 1, o: 1 }, give: { fad: 1 }, say: 'FADH₂ handed its electrons on, and in the end oxygen took them.' }] },
    },
    out: { ac: 'No acetyl-CoA is waiting.', nad: 'No empty NAD⁺ is left. The wheel can’t take the next step.', fad: 'No empty FAD is left. The wheel can’t take the next step.', fadh: 'No carrier is full yet.', o: 'There’s no oxygen to take the electrons.', start: 'The four carbons are waiting for two more. Join an acetyl-CoA first.', never: 'The wheel has to come round before the next one can join.' },
  },
  dam: {
    start: { nadh: 1, fadh: 0, o: 9, out: 0, adp: 9, atp: 0, water: 0, heat: 0 }, most: { out: 20 },
    moves: {
      nadh: { label: 'NADH hands over its electrons', ways: [{ take: { nadh: 1, o: 1 }, give: { out: 10, water: 1 }, say: 'Ten protons went up behind the dam. At the end of the chain, oxygen took the electrons and became water.' }] },
      fadh: { label: 'FADH₂ hands over its electrons', ways: [{ take: { fadh: 1, o: 1 }, give: { out: 6, water: 1 }, say: 'FADH₂ joins the chain further along, so only six protons went up.' }] },
      turn: { label: 'Four protons through the turbine', ways: [{ take: { out: 4, adp: 1 }, give: { atp: 1 }, say: 'They turned the wheel on their way down. One ADP became ATP.' }] },
      hole: { label: 'Four protons through a hole', ways: [{ take: { out: 4 }, give: { heat: 1 }, say: 'They ran down without turning anything. All of it became heat.' }] },
    },
    out: { nadh: 'No NADH is waiting.', fadh: 'No FADH₂ is waiting.', o: 'There’s no oxygen at the end of the chain, so the electrons can’t move and nothing is pumped.', out: 'There aren’t four protons behind the dam.', adp: 'There’s no ADP to charge, so the turbine stands still.' },
    full: { out: 'The dam is too full: the pumps can’t push any more protons up.' },
  },
  chop: {
    start: { c: 8, on: 0, atp: 2, ac: 0, nadh: 0, fadh: 0 },
    moves: {
      wake: { label: 'Tie it to CoA (costs 2 ATP)', ways: [{ at: { on: [0, 0] }, take: { atp: 2 }, give: { on: 1 }, say: 'It’s activated now. Only like this can the mitochondrion work on it.' }, { take: { awake: 1 }, say: '' }] },
      cut: { label: 'Cut two carbons off', ways: [{ at: { on: [1, 1], c: [5, 99] }, take: { c: 2 }, give: { ac: 1, nadh: 1, fadh: 1 }, say: 'One acetyl-CoA came off, and two carriers were loaded: one NADH, one FADH₂.' }, { at: { on: [1, 1], c: [4, 4] }, take: { c: 4 }, give: { ac: 2, nadh: 1, fadh: 1 }, say: 'The last cut leaves two pieces of two at once.' }, { at: { on: [0, 0] }, take: { asleep: 1 }, say: '' }, { take: { c: 4 }, say: '' }] },
      burn: { label: 'Acetyl-CoA through the wheel', ways: [{ take: { ac: 1 }, give: { atp: 10 }, say: 'Three NADH, one FADH₂ and one GTP from the wheel make 7.5 + 1.5 + 1 = 10 ATP.' }] },
      cash: { label: 'Cash in an NADH and an FADH₂', ways: [{ take: { nadh: 1, fadh: 1 }, give: { atp: 4 }, say: 'At the dam they’re worth 2.5 + 1.5 = 4 ATP.' }] },
    },
    out: { atp: 'You need 2 ATP for that.', awake: 'It’s activated already.', asleep: 'The chain isn’t activated yet, so the enzymes can’t take it.', c: 'There’s nothing left to cut.', ac: 'No acetyl-CoA is waiting.', nadh: 'No loaded carriers are waiting.', fadh: 'No loaded carriers are waiting.' },
  },
  urea: {
    start: { aa: 4, nh3: 0, urea: 0, passed: 0, skel: 0, glc: 0 }, most: { nh3: 2 },
    moves: {
      strip: { label: 'Take the nitrogen off', ways: [{ take: { aa: 1 }, give: { nh3: 1, skel: 1 }, say: 'The amino acid came apart: a carbon skeleton to use, and ammonia to get rid of.' }] },
      urea: { label: 'Make urea', ways: [{ take: { nh3: 2 }, give: { urea: 1 }, say: 'Two ammonias and one CO₂ became urea, in the liver.' }] },
      pass: { label: 'Through the kidneys', ways: [{ take: { urea: 1 }, give: { passed: 1 }, say: 'The urea left with the urine.' }] },
      build: { label: 'Two skeletons to glucose', ways: [{ take: { skel: 2 }, give: { glc: 1 }, say: 'Two skeletons of three carbons make one glucose of six.' }] },
    },
    out: { aa: 'There are no amino acids left.', nh3: 'You need two ammonias for one urea.', urea: 'There’s no urea to pass out yet.', skel: 'You need two skeletons for one glucose.' },
    full: { nh3: 'Two ammonias are loose already, and more would be dangerous. Get rid of them first.' },
  },
  drink: {
    start: { eth: 3, nad: 2, nadh: 0, ald: 0, acet: 0, o: 9 },
    moves: {
      adh: { label: 'Alcohol to acetaldehyde', ways: [{ take: { eth: 1, nad: 1 }, give: { ald: 1, nadh: 1 }, say: 'ADH took hydrogen from the alcohol. What’s left is acetaldehyde, which is poisonous.' }] },
      aldh: { label: 'Acetaldehyde to acetate', ways: [{ take: { ald: 1, nad: 1 }, give: { acet: 1, nadh: 1 }, say: 'ALDH made acetate of it. That’s harmless, and it can be burnt.' }] },
      unload: { label: 'Unload a carrier', ways: [{ take: { nadh: 1, o: 1 }, give: { nad: 1 }, say: 'The carrier gave its electrons to the chain and is empty again.' }] },
    },
    out: { eth: 'All the alcohol is gone.', nad: 'Both carriers are full, so the enzymes have to wait.', nadh: 'No carrier is full.', ald: 'There’s no acetaldehyde at the moment.', o: 'There’s no oxygen to take the electrons.' },
  },
}
/** start: what differs from the scene's own stocks. use: the moves on offer. limit: a stock that mustn't go above a number, and what happens when it would. */
export interface WorksSetup { scene: Scene; start?: Stocks; use?: string[]; limit?: { stock: string; max: number; say: string }; goal: { text: string; want: Record<string, Window> }; done?: string }
export const worksStart = (p: WorksSetup): Stocks => ({ ...WORKS[p.scene].start, ...p.start })
export const worksMoves = (p: WorksSetup) => p.use ?? Object.keys(WORKS[p.scene].moves)
/** What one move does: the new stocks, or the old ones and the reason it can't be done. */
export function run(p: WorksSetup, have: Stocks, move: string): { have: Stocks; say: string; ok: boolean } {
  const w = WORKS[p.scene], way = w.moves[move].ways.find((x) => Object.entries(x.at ?? {}).every(([k, v]) => within(have[k] ?? 0, v))) ?? w.moves[move].ways[0]
  const short = [...Object.keys(way.at ?? {}).filter((k) => !within(have[k] ?? 0, way.at![k])), ...Object.keys(way.take ?? {}).filter((k) => (have[k] ?? 0) < way.take![k])][0]
  if (short) return { have, say: w.out[short] ?? '', ok: false }
  const next = { ...have }
  for (const [k, n] of Object.entries(way.take ?? {})) next[k] -= n
  for (const [k, n] of Object.entries(way.give ?? {})) next[k] = (next[k] ?? 0) + n
  const over = Object.keys(w.most ?? {}).find((k) => next[k] > w.most![k] && next[k] > have[k])
  if (over) return { have, say: w.full?.[over] ?? '', ok: false }
  if (p.limit && next[p.limit.stock] > p.limit.max) return { have, say: p.limit.say, ok: false }
  return { have: next, say: way.say, ok: true }
}
export const worksSolved = (p: WorksSetup, have: Stocks) => Object.entries(p.goal.want).every(([k, v]) => within(have[k] ?? NaN, v))
/** The fewest moves that reach the goal, by trying them all. */
export function shortest(p: WorksSetup): string[] | null {
  const key = (s: Stocks) => JSON.stringify(s), first = worksStart(p), seen = new Set([key(first)]), line: [Stocks, string[]][] = [[first, []]]
  for (let i = 0; i < line.length && i < 40_000; i++) {
    const [have, way] = line[i]
    if (worksSolved(p, have)) return way
    for (const m of worksMoves(p)) { const r = run(p, have, m); if (r.ok && !seen.has(key(r.have))) { seen.add(key(r.have)); line.push([r.have, [...way, m]]) } }
  }
  return null
}
export const worksGoal = (p: WorksSetup): Verdict => judge(worksSolved(p, worksStart(p)), () => !!shortest(p))

/* ---------- A road map of the body's fuels ---------- */
export type Tissue = 'liver' | 'muscle' | 'brain' | 'red' | 'fat'
export const TISSUES: Record<Tissue, string> = { liver: 'liver', muscle: 'muscle', brain: 'brain', red: 'red blood cells', fat: 'fat tissue' }
export const PLACES: Record<string, { name: string; x: number; y: number }> = {
  blood: { name: 'blood sugar', x: 56, y: 22 }, cell: { name: 'glucose in the cell', x: 56, y: 92 }, glycogen: { name: 'glycogen', x: 160, y: 40 }, pyr: { name: 'pyruvate', x: 56, y: 170 }, lac: { name: 'lactate', x: 56, y: 246 },
  aa: { name: 'amino acids', x: 170, y: 114 }, ac: { name: 'acetyl-CoA', x: 170, y: 170 }, burnt: { name: 'burnt to CO₂', x: 170, y: 246 },
  store: { name: 'stored fat', x: 288, y: 22 }, gly: { name: 'glycerol', x: 236, y: 72 }, fa: { name: 'fatty acids', x: 288, y: 114 }, ket: { name: 'ketones', x: 288, y: 170 }, alc: { name: 'alcohol', x: 288, y: 246 },
}
/** Every road runs one way. A street with two directions is two roads. */
export const ROADS: { from: string; to: string; in: Tissue[] }[] = [
  { from: 'blood', to: 'cell', in: ['liver', 'muscle', 'brain', 'red', 'fat'] },
  { from: 'cell', to: 'blood', in: ['liver'] },
  { from: 'cell', to: 'glycogen', in: ['liver', 'muscle'] },
  { from: 'glycogen', to: 'cell', in: ['liver', 'muscle'] },
  { from: 'cell', to: 'pyr', in: ['liver', 'muscle', 'brain', 'red', 'fat'] },
  { from: 'pyr', to: 'cell', in: ['liver'] },
  { from: 'pyr', to: 'lac', in: ['muscle', 'red'] },
  { from: 'lac', to: 'pyr', in: ['liver', 'muscle'] },
  { from: 'pyr', to: 'ac', in: ['liver', 'muscle', 'brain', 'fat'] },
  { from: 'ac', to: 'burnt', in: ['liver', 'muscle', 'brain', 'fat'] },
  { from: 'ac', to: 'fa', in: ['liver', 'fat'] },
  { from: 'fa', to: 'ac', in: ['liver', 'muscle'] },
  { from: 'fa', to: 'store', in: ['liver', 'fat'] },
  { from: 'store', to: 'fa', in: ['liver', 'fat'] },
  { from: 'store', to: 'gly', in: ['liver', 'fat'] },
  { from: 'gly', to: 'cell', in: ['liver'] },
  { from: 'ac', to: 'ket', in: ['liver'] },
  { from: 'ket', to: 'ac', in: ['muscle', 'brain'] },
  { from: 'aa', to: 'pyr', in: ['liver'] },
  { from: 'aa', to: 'ac', in: ['liver', 'muscle'] },
  { from: 'alc', to: 'ac', in: ['liver'] },
]
/** none: the right answer is that there's no such road. through: a place the way has to pass. */
export interface RoadsSetup { from: string; to: string; where: Tissue; through?: string; none?: boolean; goal: { text: string }; done?: string }
const open = (from: string, to: string, where: Tissue) => ROADS.find((r) => r.from === from && r.to === to && r.in.includes(where))
/** The places next to this one: open roads first, then the closed ones and why. A fatty acid that was put into a stored fat doesn't come out as its glycerol, so `before` matters. */
export function signs(at: string, where: Tissue, before?: string): { to: string; ok: boolean; why: string }[] {
  const near = [...new Set(ROADS.flatMap((r) => (r.from === at ? [r.to] : r.to === at ? [r.from] : [])))]
  return near.map((to) => {
    if (at === 'store' && to === 'gly' && before === 'fa') return { to, ok: false, why: 'The glycerol in a stored fat was never part of the fatty acids. What went in as a fatty acid comes out as one.' }
    const ok = !!open(at, to, where), elsewhere = ROADS.find((r) => r.from === at && r.to === to)
    return { to, ok, why: ok ? '' : elsewhere ? `That road isn’t open in ${where === 'red' ? TISSUES.red : `the ${TISSUES[where]}`}.` : `It’s a one-way street: ${PLACES[to].name} can become ${PLACES[at].name}, but not the other way round.` }
  })
}
/** The shortest open way, or null. */
export function route(from: string, to: string, where: Tissue): string[] | null {
  const line = [[from]], seen = new Set([from])
  for (const way of line) { const at = way.at(-1)!; if (at === to) return way; for (const s of signs(at, where, way.at(-2))) if (s.ok && !seen.has(s.to)) { seen.add(s.to); line.push([...way, s.to]) } }
  return null
}
const whole = (p: RoadsSetup) => { if (!p.through) return route(p.from, p.to, p.where); const a = route(p.from, p.through, p.where), b = route(p.through, p.to, p.where); return a && b ? [...a, ...b.slice(1)] : null }
export const roadsSolved = (p: RoadsSetup, way: string[], gaveUp: boolean) => (p.none ? gaveUp : way.at(-1) === p.to && (!p.through || way.includes(p.through)))
export const roadsGoal = (p: RoadsSetup): Verdict => judge(p.from === p.to, () => (whole(p) !== null) === !p.none)

/* ---------- A rota: who burns what, and when ---------- */
/** right: for every column, the number of the entry in `kinds`. given: cells that are filled in already. */
export interface RotaSetup { kinds: string[]; cols: string[]; rows: { label: string; right: number[]; given?: number[]; why: string }[]; goal: { text: string }; done?: string }
export const rotaStart = (p: RotaSetup) => p.rows.map((r) => r.right.map((v, c) => (r.given?.includes(c) ? v : -1)))
export const rotaWrong = (p: RotaSetup, cells: number[][]) => p.rows.flatMap((r, i) => r.right.flatMap((v, c) => (cells[i][c] === v ? [] : [[i, c] as const])))
export const rotaGoal = (p: RotaSetup): Verdict => judge(!rotaWrong(p, rotaStart(p)).length, () => p.rows.every((r) => r.right.length === p.cols.length && r.right.every((v) => v >= 0 && v < p.kinds.length)))
