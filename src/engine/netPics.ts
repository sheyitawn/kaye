/*
 * What the pictures of the neural network lessons show, and when their puzzles are solved.
 * The networks themselves are in net.ts.
 */
import { anySetting, judge, starts, within } from './longrun'
import { BEND_NAMES, blame, copyNet, countWeights, dots, forward, INITS, lossOf, makeNet, missed, nudge, pairsOf, shares, stepper, STEPS, throwOut, train, type Bend, type Knot, type Line, type Net, type Pair, type Stepper } from './net'
import type { P2, Spot } from './machine'
import { met, seaSolved, type Pic } from './sea'
import { seeded } from './filters'

type Set = Record<string, number>
const goalOf = <P extends Pic>(p: P, run: (p: P, set: Set) => { out: Set }) => judge(seaSolved(p, run, starts(p.sliders)), () => anySetting(p.sliders, (v) => seaSolved(p, run, v)))
/** Keeps the last results: the same settings are asked for again and again. */
function remember<T>(make: (key: string) => T) { const kept = new Map<string, T>(); return (key: string) => { let v = kept.get(key); if (v === undefined) { v = make(key); if (kept.size > 300) kept.clear(); kept.set(key, v) } return v } }

/* ---------- One neuron, or three ---------- */
/** The four answers wanted for nothing, only the second, only the first, both. */
export interface NeuronSetup extends Pic { names: [string, string]; says: string; want: number[]; two?: boolean }
export const CASES: P2[] = [[0, 0], [0, 1], [1, 0], [1, 1]]
const NEURON = { w1: 0, w2: 0, b: 0, a1: 1, a2: 1, ab: 0, c1: 1, c2: 1, cb: 0, v1: 1, v2: 1, vb: 0 }
const fires = (z: number) => (z > -1e-9 ? 1 : 0)
export function neuronAt(p: Pick<NeuronSetup, 'want' | 'two' | 'set'>, vals: Set) {
  const s = { ...NEURON, ...p.set, ...vals }
  const say = (x: P2) => { if (!p.two) { const z = s.w1 * x[0] + s.w2 * x[1] + s.b; return { z, h: [] as number[], hz: [] as number[], y: fires(z) } } const hz = [s.a1 * x[0] + s.a2 * x[1] + s.ab, s.c1 * x[0] + s.c2 * x[1] + s.cb], h = hz.map(fires), z = s.v1 * h[0] + s.v2 * h[1] + s.vb; return { z, h, hz, y: fires(z) } }
  const rows = CASES.map((x, i) => ({ x, ...say(x), want: p.want[i] })), right = rows.filter((r) => r.y === r.want).length
  return { s, say, rows, out: { right } as Set }
}
export const neuronGoal = (p: NeuronSetup) => goalOf(p, neuronAt)

/* ---------- The line that moves when it's wrong ---------- */
export interface NudgeSetup { shape: number; n: number; seed?: number; wide?: number; names: [string, string]; axes: [string, string]; line?: Line; goal?: { text: string } }
export interface Nudged { line: Line; at: number; moves: number; seen: number; last?: { i: number; wrong: boolean } }
export const nudgeSpots = (p: NudgeSetup) => dots(p.shape, p.n, p.wide ?? 0.6, p.seed ?? 1)
export const nudgeStart = (p: NudgeSetup): Nudged => ({ line: p.line ?? [1, -1, 0], at: 0, moves: 0, seen: 0 })
export const nudgeWrong = (pts: Pair[], line: Line) => pts.filter((q) => nudge(line, q as { x: number[]; y: number }).wrong).length
export function nudgeNext(pts: Pair[], s: Nudged, rate = 0.5): Nudged {
  const q = nudge(s.line, pts[s.at] as { x: number[]; y: number }, rate)
  return { line: q.line, at: (s.at + 1) % pts.length, moves: s.moves + (q.wrong ? 1 : 0), seen: s.seen + 1, last: { i: s.at, wrong: q.wrong } }
}
export const nudgeGoal = (p: NudgeSetup) => {
  const pts = pairsOf(nudgeSpots(p)); let s = nudgeStart(p)
  return judge(!nudgeWrong(pts, s.line), () => { for (let i = 0; i < 300 * pts.length; i++) { s = nudgeNext(pts, s); if (!nudgeWrong(pts, s.line)) return true } return false })
}

/* ---------- A curve out of hinges ---------- */
export const CURVES: { name: string; f: (x: number) => number }[] = [
  { name: 'push of the motor', f: (x) => (x < 1.5 ? 0.6 : 0.6 + 8.4 * (1 - Math.exp(-0.42 * (x - 1.5)))) },
  { name: 'drag of the hull', f: (x) => 0.7 + 0.083 * x * x },
  { name: 'depth along a track', f: (x) => 5 + 2.6 * Math.sin(0.75 * x) + 0.9 * Math.sin(1.9 * x + 1) },
]
export interface HingesSetup { curve: number; knots: P2[]; /** How many hinges you may use. */ most: number; goal?: { text: string; gap: number } }
/** The corners as a line plus hinges: each inner corner is one neuron, its knee and how much the slope changes there. */
export function hingesOf(knots: P2[]) {
  const slope = knots.slice(1).map((k, i) => (k[1] - knots[i][1]) / (k[0] - knots[i][0]))
  return { start: knots[0][1], slope: slope[0], hinges: slope.slice(1).map((s, i) => ({ knee: knots[i + 1][0], turn: s - slope[i] })) }
}
export const hingeSum = (h: ReturnType<typeof hingesOf>, x: number) => h.start + h.slope * x + h.hinges.reduce((s, q) => s + q.turn * Math.max(0, x - q.knee), 0)
export function hingeGap(p: Pick<HingesSetup, 'curve'>, knots: P2[]) { const h = hingesOf(knots), n = 100; let s = 0; for (let i = 0; i <= n; i++) s += Math.abs(hingeSum(h, i / 10) - CURVES[p.curve].f(i / 10)); return s / (n + 1) }
/** Moves one corner; the outer ones only up and down, the inner ones never past their neighbours. */
export function hingeMove(knots: P2[], i: number, [x, y]: P2): P2[] {
  const last = knots.length - 1, at = i === 0 ? 0 : i === last ? 10 : Math.max(knots[i - 1][0] + 0.5, Math.min(knots[i + 1][0] - 0.5, x))
  return knots.map((k, j) => (j === i ? [at, y] : k))
}
/** One more corner in the widest gap. */
export function hingeMore(knots: P2[]): P2[] {
  let w = 0; knots.slice(1).forEach((k, i) => { if (k[0] - knots[i][0] > knots[w + 1][0] - knots[w][0] + 1e-9) w = i })
  const x = Math.round(knots[w][0] + knots[w + 1][0]) / 2, h = hingesOf(knots)
  return [...knots.slice(0, w + 1), [x, Math.round(hingeSum(h, x) * 4) / 4], ...knots.slice(w + 1)]
}
export const hingesGoal = (p: HingesSetup) => {
  const goal = p.goal!, start = hingeGap(p, p.knots) <= goal.gap
  return judge(start, () => {
    let k = p.knots
    while (k.length < p.most + 2) k = hingeMore(k)
    for (let round = 0; round < 60; round++) { let moved = false; for (let i = 0; i < k.length; i++) for (const [dx, dy] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25], [0.25, 0.25], [-0.25, -0.25]]) { const t = hingeMove(k, i, [k[i][0] + dx, k[i][1] + dy]); if (hingeGap(p, t) < hingeGap(p, k) - 1e-9) { k = t; moved = true } } if (hingeGap(p, k) <= goal.gap) return true; if (!moved) break }
    return false
  })
}

/* ---------- Forwards the values, backwards the blame ---------- */
export interface BlameSetup { knots: (Knot & { label?: string; at: P2 })[]; rate?: number; /** Everything is shown from the start. */ open?: boolean; goal?: { text: string; id: string; range: [number, number]; steps?: number } }
export const blameStart = (p: BlameSetup): Set => Object.fromEntries(p.knots.filter((k) => k.op === 'in').map((k) => [k.id, k.value ?? 0]))
export function blameStep(p: BlameSetup, values: Set): Set { const { g } = blame(p.knots, values); return Object.fromEntries(Object.entries(values).map(([id, v]) => [id, p.knots.find((k) => k.id === id)!.weight ? v - (p.rate ?? 0.1) * g[id] : v])) }
export const blameSolved = (p: BlameSetup, values: Set, steps: number) => !!p.goal && within(blame(p.knots, values).v[p.goal.id], p.goal.range) && steps <= (p.goal.steps ?? 99)
export const blameGoal = (p: BlameSetup) => { let v = blameStart(p); return judge(blameSolved(p, v, 0), () => { for (let i = 1; i < 100; i++) { v = blameStep(p, v); if (blameSolved(p, v, i)) return true } return false }) }

/* ---------- A network that learns while you watch ---------- */
export interface PlaygroundSetup extends Pic { shape: number; names: string[]; axes: [string, string]; /** Shows the price after each round, too. */ curve?: boolean }
export const RATES = [0.0003, 0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 1, 3]
export const PLAY = { n: 80, wide: 1, seed: 1, layers: 1, units: 4, bend: 4, lr: 4, how: 5, batch: 16, epochs: 200, init: 3, drop: 0, decay: 0, dice: 1 }
export interface Lesson { train: Spot[]; test: Spot[]; film: { epoch: number; net: Net; loss: number; fresh: number }[]; out: Set }
const learned = remember((key): Lesson => {
  const [shape, s] = JSON.parse(key) as [number, typeof PLAY], own = dots(shape, s.n, s.wide, s.seed), test = dots(shape, 400, s.wide, s.seed + 500), data = pairsOf(own), fresh = pairsOf(test)
  const sizes = [2, ...Array(s.layers).fill(s.units), 2], net = makeNet(sizes, BEND_NAMES[s.bend], INITS[s.init], s.dice), film: Lesson['film'] = [], every = Math.max(1, Math.round(s.epochs / 40))
  train(net, data, { how: STEPS[s.how], rate: RATES[s.lr], epochs: s.epochs, batch: s.batch, drop: s.drop / 100, decay: s.decay, seed: s.dice }, (epoch, n) => { if (epoch % every === 0 || epoch === s.epochs || epoch < 5) film.push({ epoch, net: copyNet(n), loss: lossOf(n, data), fresh: lossOf(n, fresh) }) })
  const last = film.at(-1)!.net, runs = data.map((d) => forward(last, d.x)); let dead = 0, all = 0
  for (let l = 1; l < sizes.length - 1; l++) for (let j = 0; j < sizes[l]; j++) { all++; if (runs.every((r) => Math.abs(r.a[l][j]) < 1e-9)) dead++ }
  const lost = !Number.isFinite(film.at(-1)!.loss)
  return { train: own, test, film, out: { own: lost ? 50 : 100 * missed(last, data), fresh: lost ? 50 : 100 * missed(last, fresh), loss: film.at(-1)!.loss, gap: film.at(-1)!.fresh - film.at(-1)!.loss, weights: countWeights(sizes), dead, neurons: all } }
})
export function playgroundAt(p: Pick<PlaygroundSetup, 'shape' | 'set'>, vals: Set) { const s = { ...PLAY, ...p.set, ...vals }; return { s, ...learned(JSON.stringify([p.shape, s])) } }
export const playgroundGoal = (p: PlaygroundSetup) => goalOf(p, playgroundAt)
/** What a trained network says at a place of the picture: the shares of the classes. */
export const askNet = (net: Net, x: number, y: number) => shares(forward(net, [(x - 5) / 2.5, (y - 5) / 2.5]).out)

/* ---------- A race down the valley ---------- */
export interface RaceSetup extends Pic { land: 'valley' | 'bend' | 'dip' | 'cliff'; from: P2; who: Stepper[]; steps: number }
export const RACE = { ratio: 20, tilt: 30, beta: 0.9, beta2: 0.999, clip: 0, pace: 1, sgd: 0.09, momentum: 0.02, nesterov: 0.02, adagrad: 0.9, rmsprop: 0.12, adam: 0.35, adamw: 0.35 }
export function raceLand(land: RaceSetup['land'], a: number, b: number, s: Pick<typeof RACE, 'ratio' | 'tilt'> = RACE): { loss: number; slope: P2 } {
  if (land === 'valley') { const t = (s.tilt * Math.PI) / 180, c = Math.cos(t), q = Math.sin(t), u = c * a + q * b, v = -q * a + c * b; return { loss: (u * u + s.ratio * v * v) / 2, slope: [c * u - q * s.ratio * v, q * u + c * s.ratio * v] } }
  if (land === 'bend') { const k = b - 0.22 * a * a + 2.5, u = a - 1.5; return { loss: 0.12 * u * u + 0.9 * k * k, slope: [0.24 * u - 1.8 * k * 0.44 * a, 1.8 * k] } }
  if (land === 'dip') { let loss = 0.045 * (a * a + b * b) + 2, sa = 0.09 * a, sb = 0.09 * b; for (const [deep, x, y, w] of [[0.55, -1.9, 1.7, 0.35], [2.2, 1.5, -1.2, 2.2]]) { const e = deep * Math.exp(-((a - x) ** 2 + (b - y) ** 2) / (2 * w)); loss -= e; sa += (e * (a - x)) / w; sb += (e * (b - y)) / w } return { loss, slope: [sa, sb] } }
  const wall = 12 / (1 + Math.exp(-6 * (a - 1.2))), d = wall * 6 * (1 - wall / 12); return { loss: 0.12 * (a + 1.5) ** 2 + 0.12 * b * b + wall, slope: [0.24 * (a + 1.5) + d, 0.24 * b] }
}
const LOW: Record<RaceSetup['land'], P2> = { valley: [0, 0], bend: [1.5, 0.22 * 2.25 - 2.5], dip: [1.42, -1.14], cliff: [-1.5, 0] }
export function raceAt(p: Pick<RaceSetup, 'land' | 'from' | 'who' | 'steps' | 'set'>, vals: Set) {
  const s = { ...RACE, ...p.set, ...vals }, out: Set = {}
  const paths = p.who.map((how) => {
    const w = Float64Array.from(p.from), move = stepper(how, 2, { rate: s[how] * s.pace, beta: s.beta, beta2: how === 'rmsprop' ? 0.9 : s.beta2 }), path: P2[] = [[...p.from]], low = LOW[p.land]
    let there = 9999
    for (let i = 1; i <= p.steps; i++) {
      const g = Float64Array.from(raceLand(p.land, w[0], w[1], s).slope), size = Math.hypot(g[0], g[1])
      if (s.clip && size > s.clip) { g[0] *= s.clip / size; g[1] *= s.clip / size }
      move(w, g); if (!Number.isFinite(w[0] + w[1]) || Math.hypot(w[0], w[1]) > 1e4) { w[0] = 1e4; w[1] = 1e4 }
      path.push([w[0], w[1]])
      if (Math.hypot(w[0] - low[0], w[1] - low[1]) > 0.3) there = 9999; else if (there === 9999) there = i
    }
    out[how] = there; out[`far_${how}`] = Math.min(9999, Math.hypot(w[0] - low[0], w[1] - low[1])); out[`wild_${how}`] = Math.min(9999, Math.max(...path.map((q) => Math.max(Math.abs(q[0]), Math.abs(q[1])))))
    return { how, path }
  })
  return { s, paths, low: LOW[p.land], out }
}
export const raceGoal = (p: RaceSetup) => goalOf(p, raceAt)

/* ---------- Somebody always sits out ---------- */
export interface DropoutSetup extends Pic { sizes?: number[]; /** Asks a trained network many times instead: the spot can be dragged. */ ask?: { shape: number; names: string[]; axes: [string, string]; you: P2 } }
export const DROP = { rate: 30, times: 100, seed: 1 }
export const sitOut = (sizes: number[], rate: number, seed: number) => throwOut(sizes, rate / 100, seeded(seed * 31 + 7))
const asked = remember((key) => { const [shape, rate] = JSON.parse(key) as [number, number], own = dots(shape, 80, 1, 2), net = makeNet([2, 16, 16, 2], 'relu', 'he', 2); train(net, pairsOf(own), { how: 'adam', rate: 0.01, epochs: 220, batch: 16, drop: rate / 100, seed: 2 }); return { own, net } })
export function dropoutAt(p: DropoutSetup, vals: Set, you?: P2) {
  const s = { ...DROP, ...p.set, ...vals }
  if (!p.ask) { const sizes = p.sizes ?? [2, 6, 6, 2], keep = sitOut(sizes, s.rate, s.seed), hidden = sizes.slice(1, -1).reduce((a, b) => a + b, 0); return { s, sizes, keep, out: { out: keep.reduce((n, k) => n + (k ? k.filter((v) => v === 0).length : 0), 0), hidden, louder: 1 / (1 - s.rate / 100) } as Set } }
  const { own, net } = asked(JSON.stringify([p.ask.shape, s.rate])), at = you ?? p.ask.you, x = [(at[0] - 5) / 2.5, (at[1] - 5) / 2.5], dice = seeded(s.seed * 17 + 3)
  const says = Array.from({ length: s.times }, () => 100 * shares(forward(net, x, throwOut(net.sizes, s.rate / 100, dice)).out)[1]), mid = says.reduce((a, b) => a + b, 0) / says.length, plain = 100 * shares(forward(net, x).out)[1]
  return { s, own, net, says, out: { plain, sure: Math.max(plain, 100 - plain), mean: mid, spread: Math.sqrt(says.reduce((a, v) => a + (v - mid) ** 2, 0) / says.length) } as Set }
}
export const dropoutSolved = (p: DropoutSetup, vals: Set, you?: P2) => met(p.goal, dropoutAt(p, vals, you).out, { ...p.set, ...vals })
export const dropoutGoal = (p: DropoutSetup) => judge(dropoutSolved(p, starts(p.sliders)), () => (p.ask ? Array.from({ length: 441 }, (_, i): P2 => [(i % 21) / 2, Math.floor(i / 21) / 2]).some((q) => dropoutSolved(p, starts(p.sliders), q)) : anySetting(p.sliders, (v) => dropoutSolved(p, v))))
export type { Bend }
