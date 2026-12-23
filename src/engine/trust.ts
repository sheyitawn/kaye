/*
 * What the pictures of the unit on trust show, and when their puzzles are solved:
 * being seen, modes, programs that talk, watchdogs, fault trees, risk, envelopes, stop circuits, thin links, logs.
 * The boat that drives while things break is in drill.ts.
 */
import { anySetting, judge, starts } from './longrun'
import { met, RAD, seaSolved, type Pic } from './sea'
import { seeded } from './filters'
import { bell } from './longrun'
import type { Verdict } from './nearest'

type Set = Record<string, number>
const goalOf = <P extends Pic>(p: P, run: (p: P, set: Set) => { out: Set }) => judge(seaSolved(p, run, starts(p.sliders)), () => anySetting(p.sliders, (v) => seaSolved(p, run, v)))

/* ---------- Would you see her? ---------- */
/** d: metres away. h: how high she stands out of the water. w: height of the waves. eye: height of your eye. v: how fast the gap closes. act: seconds to notice and turn. need: minutes of arc it takes to notice (assumed). */
const SPOTTED = { d: 200, h: 0.3, w: 0.6, eye: 2.5, v: 11, act: 8, need: 3 }
export function spottedAt(p: Pick<Pic, 'set'>, vals: Set) {
  const s = { ...SPOTTED, ...p.set, ...vals }, crest = s.w / 2, gap = 8
  /** Below this height the last crest before her hides everything. */
  const hidden = s.d > gap ? crest - ((s.eye - crest) * gap) / (s.d - gap) : -crest
  const up = (turn: number) => crest * Math.sin(2 * Math.PI * turn), shows = (turn: number) => Math.max(0, Math.min(s.h, up(turn) + s.h - hidden)), arc = (m: number) => (Math.atan(m / s.d) / RAD) * 60
  let seen = 0; for (let i = 0; i < 100; i++) if (arc(shows(i / 100)) >= s.need) seen++
  return { s, hidden, up, shows, arc, out: { arc: arc(s.h), seen, time: s.d / s.v, spare: s.d / s.v - s.act } as Set }
}
export const spottedGoal = (p: Pic) => goalOf(p, spottedAt)

/* ---------- One mode at a time ---------- */
export interface ModesSetup {
  modes: { id: string; label: string; x: number; y: number; kind?: 'work' | 'safe' | 'hand' }[]
  events: { id: string; label: string }[]
  /** from '*': from every mode that has no rule of its own for it. */
  moves: { from: string; on: string; to: string }[]
  start: string
  /** end: the mode to stand in. visit: modes to pass through. most: at most so many events. */
  goal?: { text: string; end?: string; visit?: string[]; most?: number; /** These events have to come up. */ after?: string[] }
}
export const modesNext = (p: Pick<ModesSetup, 'moves'>, mode: string, on: string) => (p.moves.find((m) => m.on === on && m.from === mode) ?? p.moves.find((m) => m.on === on && m.from === '*'))?.to ?? mode
export const modesSolved = (p: ModesSetup, trail: string[], pressed: string[]) => !!p.goal && (!p.goal.end || trail.at(-1) === p.goal.end) && (p.goal.visit ?? []).every((v) => trail.includes(v)) && (p.goal.after ?? []).every((v) => pressed.includes(v)) && pressed.length <= (p.goal.most ?? 9999)
export const modesGoal = (p: ModesSetup): Verdict => judge(modesSolved(p, [p.start], []), () => {
  let front = [{ trail: [p.start], pressed: [] as string[] }]; const seen = new Set<string>()
  for (let n = 0; n < Math.min(12, p.goal?.most ?? 12); n++) {
    const next: typeof front = []
    for (const f of front) for (const e of p.events) {
      const to = modesNext(p, f.trail.at(-1)!, e.id), trail = [...f.trail, to], pressed = [...f.pressed, e.id]
      if (modesSolved(p, trail, pressed)) return true
      const key = `${to}|${(p.goal?.visit ?? []).map((v) => trail.includes(v))}|${(p.goal?.after ?? []).map((v) => pressed.includes(v))}`
      if (!seen.has(key)) { seen.add(key); next.push({ trail, pressed }) }
    }
    front = next
  }
  return false
})

/* ---------- Programs that talk ---------- */
export interface ProgramsSetup {
  /** needs: groups of topics; of every group, one has to arrive. */
  nodes: { id: string; label: string; x: number; y: number; needs?: string[][] }[]
  topics: { name: string; from: string[]; to: string[] }[]
  goal?: { text: string; /** These may not work any more. */ quiet?: string[]; /** These must still work. */ alive?: string[]; /** Stop at most so many. */ most?: number }
}
export function programsAt(p: Pick<ProgramsSetup, 'nodes' | 'topics'>, off: string[]) {
  const ok = new Set(p.nodes.map((n) => n.id).filter((id) => !off.includes(id)))
  for (let again = true; again; ) {
    again = false
    for (const n of p.nodes) if (ok.has(n.id) && !(n.needs ?? []).every((group) => group.some((t) => p.topics.find((q) => q.name === t)?.from.some((f) => ok.has(f))))) { ok.delete(n.id); again = true }
  }
  return { ok, starved: p.nodes.map((n) => n.id).filter((id) => !ok.has(id) && !off.includes(id)), flows: (t: ProgramsSetup['topics'][number], from: string) => ok.has(from) && t.from.includes(from) }
}
export const programsSolved = (p: ProgramsSetup, off: string[]) => { if (!p.goal) return false; const { ok } = programsAt(p, off); return off.length <= (p.goal.most ?? 1) && (p.goal.quiet ?? []).every((id) => !ok.has(id) && !off.includes(id)) && (p.goal.alive ?? []).every((id) => ok.has(id)) }
export const programsGoal = (p: ProgramsSetup): Verdict => judge(programsSolved(p, []), () => { const ids = p.nodes.map((n) => n.id); for (let m = 1; m < 2 ** ids.length; m++) if (programsSolved(p, ids.filter((_, i) => m & (1 << i)))) return true; return false })

/* ---------- Two ends of a topic ---------- */
/** pr, sr: sender and receiver, 0 best effort, 1 reliable. pd, sd: 0 only what comes from now on, 1 keeps the last ones for latecomers. pt, st: 0 no promise about the pace, 1 at least one a second, 2 at least ten a second. depth: how many are kept. lossy: percent that get lost. late: the receiver starts at this tick. */
const QOS = { pr: 0, sr: 0, pd: 0, sd: 0, pt: 0, st: 0, depth: 5, lossy: 30, late: 0, n: 24, seed: 4 }
export const QOS_WHY = ['They match.', 'The receiver wants every message, the sender doesn’t promise that.', 'The receiver wants the old messages, the sender doesn’t keep any.', 'The receiver wants a faster pace than the sender promises.']
export function qosAt(p: Pick<Pic, 'set'>, vals: Set) {
  const s = { ...QOS, ...p.set, ...vals }, why = s.sr > s.pr ? 1 : s.sd > s.pd ? 2 : s.st > s.pt ? 3 : 0, dice = seeded(s.seed), keep = Math.min(s.pr, s.sr), lost = Array.from({ length: s.n }, () => { let k = 0; while (dice() < s.lossy / 100 && k < 6) k++; return k })
  const got: { i: number; at: number; old?: boolean }[] = []
  if (!why) {
    if (s.sd) for (let i = Math.max(0, s.late - s.depth); i < s.late; i++) got.push({ i, at: s.late, old: true })
    for (let i = s.late; i < s.n; i++) if (keep) got.push({ i, at: i + lost[i] }); else if (!lost[i]) got.push({ i, at: i })
  }
  const fresh = got.filter((g) => !g.old), since = s.n - s.late
  return { s, why, got, lost, out: { ok: why ? 0 : 1, share: (100 * fresh.length) / since, old: got.length - fresh.length, wait: fresh.length ? Math.max(...fresh.map((g) => g.at - g.i)) : 0 } as Set }
}
export const qosGoal = (p: Pic) => goalOf(p, qosAt)

/* ---------- The dog that has to be fed ---------- */
/** beat: seconds between signs of life. shake: how unevenly they come. lose: percent that get lost. wait: silence after which the dog barks. dies: when the program stops. v: speed of the boat. */
const DOG = { beat: 0.5, shake: 0.08, lose: 5, wait: 0.7, dies: 14, T: 20, v: 1.5, seed: 3 }
function beats(s: typeof DOG, until: number, seed: number) { const dice = seeded(seed), l: number[] = [0]; for (let i = 1; i * s.beat <= until; i++) { const t = i * s.beat + Math.abs(s.shake * bell(dice)), gone = dice() < s.lose / 100; if (!gone && t <= until) l.push(Math.max(t, l.at(-1)! + 0.001)) } return l }
const dogYears = new Map<string, number>()
export function watchdogAt(p: Pick<Pic, 'set'>, vals: Set) {
  const s = { ...DOG, ...p.set, ...vals }, heard = beats(s, s.dies, s.seed), last = heard.at(-1)!, barks: number[] = []
  heard.forEach((t, i) => { const next = heard[i + 1]; if (next !== undefined && next - t > s.wait) barks.push(t + s.wait) })
  const real = last + s.wait
  const key = JSON.stringify([s.beat, s.shake, s.lose, s.wait])
  if (!dogYears.has(key)) { const long = beats(s, 3600, 77); let n = 0; for (let i = 1; i < long.length; i++) if (long[i] - long[i - 1] > s.wait) n++; if (dogYears.size > 500) dogYears.clear(); dogYears.set(key, n) }
  /** The program dies at any moment between two beats: on average half a beat has passed. */
  const late = s.wait - s.beat / 2
  return { s, heard, barks, real, out: { hour: dogYears.get(key)!, late, most: s.wait, way: s.v * s.wait, here: barks.length } as Set }
}
export const watchdogGoal = (p: Pic) => goalOf(p, watchdogAt)

/* ---------- What has to go wrong together? ---------- */
export type Fault = { gate: 'or' | 'and'; name: string; kids: Fault[] } | { id: string; name: string; /** Chance per trip. */ p?: number }
export interface FaultTreeSetup { tree: Fault; /** Shows the chance of the top event. */ chance?: boolean; goal?: { text: string; /** How many smallest sets to find. */ find: number; /** Only sets of this size count. */ size?: number } }
export const leaves = (t: Fault): Extract<Fault, { id: string }>[] => ('gate' in t ? t.kids.flatMap(leaves) : [t]).filter((l, i, a) => a.findIndex((q) => q.id === l.id) === i)
export const fails = (t: Fault, broken: string[]): boolean => ('gate' in t ? (t.gate === 'or' ? t.kids.some((k) => fails(k, broken)) : t.kids.every((k) => fails(k, broken))) : broken.includes(t.id))
/** The smallest sets of faults that bring the top down. */
export function cutSets(t: Fault): string[][] {
  const small = (l: string[][]) => { const u = l.map((s) => [...new Set(s)].sort()); return u.filter((s, i) => !u.some((q, j) => (q.length < s.length || (q.length === s.length && j < i)) && q.every((x) => s.includes(x)))) }
  if (!('gate' in t)) return [[t.id]]
  const parts = t.kids.map(cutSets)
  return small(t.gate === 'or' ? parts.flat() : parts.reduce((a, b) => a.flatMap((x) => b.map((y) => [...x, ...y]))))
}
export const cutCounts = (p: Pick<FaultTreeSetup, 'goal'>, set: string[]) => !p.goal?.size || set.length === p.goal.size
export function topChance(t: Fault) { const l = leaves(t); let sum = 0; for (let m = 0; m < 2 ** l.length; m++) { const down = l.filter((_, i) => m & (1 << i)).map((q) => q.id); if (fails(t, down)) sum += l.reduce((a, q) => a * (down.includes(q.id) ? (q.p ?? 0) : 1 - (q.p ?? 0)), 1) } return sum }
export const faulttreeGoal = (p: FaultTreeSetup): Verdict => judge(!p.goal || p.goal.find < 1, () => cutSets(p.tree).filter((c) => cutCounts(p, c)).length >= p.goal!.find)

/* ---------- How bad, how often, how well caught? ---------- */
/** The three tables of the RBAT method (EMSA/DNV): rows low to extremely high effect of the safeguards, columns negligible to catastrophic. 0 low, 1 medium, 2 high. */
export const RISKS = [
  ['01122', '00112', '00011', '00001', '00000', '00000'],
  ['01222', '01122', '00112', '00011', '00001', '00000'],
  ['12222', '01222', '01122', '00112', '00011', '00001'],
].map((t) => t.map((r) => [...r].map(Number)))
export const RISK_NAMES = { how: ['low', 'moderate', 'medium', 'high', 'very high', 'extremely high'], bad: ['negligible', 'minor', 'significant', 'severe', 'catastrophic'], often: ['rarely', 'now and then', 'often'], level: ['low', 'medium', 'high'] }
export function riskAt(p: Pick<Pic, 'set'>, vals: Set) { const s = { often: 2, bad: 3, how: 1, ...p.set, ...vals }; return { s, table: RISKS[s.often], out: { risk: RISKS[s.often][s.how][s.bad] } as Set } }
export const riskGoal = (p: Pic) => goalOf(p, riskAt)

/* ---------- Inside, degraded, fallback ---------- */
/** Every part with the weather it was made for: up to this wind (m/s), from this sight on (m). */
export interface EnvelopeSetup extends Pic { parts?: { name: string; wind: number; sight: number }[]; /** The envelope of the boat, and the wind up to which her fallback works. */ boat?: { wind: number; sight: number; fallback: number } }
export const PARTS = [{ name: 'steering', wind: 11, sight: 0 }, { name: 'camera', wind: 7, sight: 150 }, { name: 'laser', wind: 9, sight: 50 }]
export const BOAT = { wind: 9, sight: 50, fallback: 11 }
export const STATES = ['normal', 'degraded', 'fallback', 'contingency']
export function envelopeAt(p: Pick<EnvelopeSetup, 'set' | 'parts' | 'boat'>, vals: Set) {
  const s = { wind: 4, sight: 400, broken: 0, ...p.set, ...vals }, parts = p.parts ?? PARTS, boat = p.boat ?? BOAT, lost = parts.map((q, i) => s.wind > q.wind || s.sight < q.sight || s.broken === i + 1), n = lost.filter(Boolean).length
  /** Without steering, or with both lookouts gone, she can't stay inside. */
  const inside = s.wind <= boat.wind && s.sight >= boat.sight && !lost[0] && !(parts.length > 2 && lost[1] && lost[2]), state = inside ? (n ? 1 : 0) : s.wind <= boat.fallback && !lost[0] ? 2 : 3
  return { s, parts, boat, lost, inside, state, out: { state, lost: n } as Set }
}
export const envelopeGoal = (p: EnvelopeSetup) => goalOf(p, envelopeAt)

/* ---------- The stop button ---------- */
/** how: 0 a message to the computer, 1 a relay that opens on a signal, 2 a relay that a signal holds closed. Faults: hang the computer, gone the radio, cut the wire to the relay. */
export function stopperAt(p: Pick<Pic, 'set'>, vals: Set) {
  const s = { how: 0, press: 0, hang: 0, gone: 0, cut: 0, ...p.set, ...vals }, heard = !!s.press && !s.gone
  const open = s.how === 0 ? false : s.how === 1 ? heard && !s.cut : !!s.press || !!s.gone || !!s.cut, obeys = s.how === 0 && heard && !s.hang
  const run = !open && !obeys
  return { s, open, obeys, out: { run: run ? 1 : 0, faults: s.hang + s.gone + s.cut } as Set }
}
export const stopperGoal = (p: Pic) => goalOf(p, stopperAt)

/* ---------- A thin link ---------- */
export interface NarrowSetup extends Pic { /** need: kilobits a second. */ streams: { name: string; need: number }[]; goal?: Pic['goal'] }
export function narrowAt(p: Pick<NarrowSetup, 'streams' | 'set'>, order: number[], vals: Set) {
  const s = { link: 100, rank: 1, ...p.set, ...vals }, all = p.streams.reduce((a, q) => a + q.need, 0), got = p.streams.map((q) => (all <= s.link ? q.need : (q.need * s.link) / all))
  if (s.rank) { let left = s.link; for (const i of order) { got[i] = Math.min(p.streams[i].need, left); left -= got[i] } }
  const share = got.map((g, i) => (100 * g) / p.streams[i].need)
  return { s, got, share, out: { ...Object.fromEntries(share.map((v, i) => [`s${i}`, v])), all } as Set }
}
export const narrowSolved = (p: NarrowSetup, order: number[], vals: Set) => met(p.goal, narrowAt(p, order, vals).out, { ...p.set, ...vals })
const orders = (n: number): number[][] => (n < 2 ? [Array.from({ length: n }, (_, i) => i)] : orders(n - 1).flatMap((o) => Array.from({ length: n }, (_, at) => [...o.slice(0, at), n - 1, ...o.slice(at)])))
export const narrowGoal = (p: NarrowSetup): Verdict => { const start = p.streams.map((_, i) => i); return judge(narrowSolved(p, start, starts(p.sliders)), () => orders(p.streams.length).some((o) => anySetting(p.sliders, (v) => narrowSolved(p, o, v)))) }

/* ---------- What does the log say? ---------- */
/** Every scene: signals over 120 seconds, and which one went wrong first, and when. */
export interface LogScene { names: string[]; units: string[]; range: [number, number][]; lines: number[][]; first: number; at: number }
export const LOG_T = 120
const scene = (seed: number, first: number, at: number, names: string[], units: string[], range: [number, number][], noise: number[], f: (t: number) => number[]): LogScene => { const dice = seeded(seed); return { names, units, range, first, at, lines: names.map((_, i) => Array.from({ length: LOG_T + 1 }, (_, t) => f(t)[i] + noise[i] * bell(dice))) } }
const after = (t: number, from: number, long: number) => Math.max(0, Math.min(1, (t - from) / long))
export const LOGS: LogScene[] = [
  // The compass turns by 25 degrees; she leaves the line, and the left motor works harder to bring her back.
  scene(3, 1, 52, ['off the line', 'compass − GNSS course', 'left motor', 'battery'], ['m', '°', '%', 'V'], [[-2, 8], [-10, 40], [30, 90], [22, 26]], [0.15, 1.5, 1.2, 0.03], (t) => [5 * after(t, 58, 22), 25 * (t >= 52 ? 1 : 0), 52 + 14 * after(t, 64, 12), 25.4 - 0.006 * t]),
  // A weak battery contact: the voltage dips, the receiver starts anew, the place freezes, she drifts off.
  scene(5, 3, 37, ['off the line', 'satellites', 'left motor', 'battery'], ['m', '', '%', 'V'], [[-2, 8], [0, 16], [0, 90], [18, 26]], [0.15, 0.3, 1.2, 0.05], (t) => [6 * after(t, 47, 30), t >= 41 && t < 86 ? 0 : 12, 52 + 5 * after(t, 60, 20), t >= 37 && t < 41 ? 20.4 : 25.2 - 0.006 * t]),
  // Weed in the left propeller: more current for less push, she turns, the heading error follows, then the line.
  scene(8, 2, 64, ['off the line', 'heading error', 'current, left motor', 'battery'], ['m', '°', 'A', 'V'], [[-2, 8], [-10, 30], [0, 16], [22, 26]], [0.15, 1, 0.25, 0.03], (t) => [4.5 * after(t, 76, 25), 12 * after(t, 68, 6) - 5 * after(t, 80, 15), 5 + 6.5 * after(t, 64, 3), 25.3 - 0.006 * t - 0.5 * after(t, 65, 4)]),
]
export interface LogbookSetup { scene: number; goal?: { text: string }; /** Seconds the mark may be off. */ slack?: number }
export const logbookSolved = (p: LogbookSetup, which: number, t: number) => { const s = LOGS[p.scene]; return !!p.goal && which === s.first && Math.abs(t - s.at) <= (p.slack ?? 2) }
export const logbookGoal = (p: LogbookSetup): Verdict => judge(logbookSolved(p, -1, 0), () => logbookSolved(p, LOGS[p.scene].first, LOGS[p.scene].at))
