/*
 * Small neural networks for the robotics unit on vision: made, run, blamed and trained in plain numbers.
 * Written to be read and tested, not to be fast. Fixed dice, so a lesson looks the same every time.
 */
import { seeded } from './filters'
import { bell } from './longrun'
import { spots, type Spot } from './machine'

/* ---------- Bends (activation functions) and their slopes ---------- */
const sig = (z: number) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)))
const Phi = (z: number) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), q = 0.3989422804 * Math.exp((-z * z) / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - q : q }
const SELU: [number, number] = [1.0507009873554805, 1.6732632423543772]
const soft = (z: number) => (z > 30 ? z : Math.log1p(Math.exp(z)))
export const BENDS = {
  line: { f: (z: number) => z, d: () => 1 },
  step: { f: (z: number) => (z >= 0 ? 1 : 0), d: () => 0 },
  sigmoid: { f: sig, d: (z: number) => sig(z) * (1 - sig(z)) },
  tanh: { f: Math.tanh, d: (z: number) => 1 - Math.tanh(z) ** 2 },
  relu: { f: (z: number) => (z > 0 ? z : 0), d: (z: number) => (z > 0 ? 1 : 0) },
  leaky: { f: (z: number) => (z > 0 ? z : 0.1 * z), d: (z: number) => (z > 0 ? 1 : 0.1) },
  elu: { f: (z: number) => (z > 0 ? z : Math.exp(z) - 1), d: (z: number) => (z > 0 ? 1 : Math.exp(z)) },
  selu: { f: (z: number) => SELU[0] * (z > 0 ? z : SELU[1] * (Math.exp(z) - 1)), d: (z: number) => SELU[0] * (z > 0 ? 1 : SELU[1] * Math.exp(z)) },
  gelu: { f: (z: number) => z * Phi(z), d: (z: number) => Phi(z) + z * 0.3989422804 * Math.exp((-z * z) / 2) },
  swish: { f: (z: number) => z * sig(z), d: (z: number) => sig(z) + z * sig(z) * (1 - sig(z)) },
  mish: { f: (z: number) => z * Math.tanh(soft(z)), d: (z: number) => { const t = Math.tanh(soft(z)); return t + z * (1 - t * t) * sig(z) } },
} satisfies Record<string, { f: (z: number) => number; d: (z: number) => number }>
export type Bend = keyof typeof BENDS
export const BEND_NAMES = Object.keys(BENDS) as Bend[]

/* ---------- A stack of layers ---------- */
export interface Net { sizes: number[]; /** One table per layer: from each input to each neuron, row by row. */ w: Float64Array[]; b: Float64Array[]; bend: Bend; /** Adds a layer's input to its output wherever the sizes match. */ skip?: boolean }
/** How the weights start: all alike, tiny, by Glorot, by He, or far too big. */
export const INITS = ['same', 'tiny', 'glorot', 'he', 'big'] as const
export type Init = (typeof INITS)[number]
export const initSize = (how: Init, from: number, to: number) => ({ same: 0, tiny: 0.01, glorot: Math.sqrt(2 / (from + to)), he: Math.sqrt(2 / from), big: 1 })[how]
export function makeNet(sizes: number[], bend: Bend, how: Init, seed = 1, skip = false): Net {
  const dice = seeded(seed), w: Float64Array[] = [], b: Float64Array[] = []
  for (let l = 1; l < sizes.length; l++) { const s = initSize(how, sizes[l - 1], sizes[l]); w.push(Float64Array.from({ length: sizes[l - 1] * sizes[l] }, () => (how === 'same' ? 0.3 : s * bell(dice)))); b.push(new Float64Array(sizes[l])) }
  return { sizes, w, b, bend, skip }
}
export const countWeights = (sizes: number[]) => sizes.slice(1).reduce((s, n, i) => s + n * (sizes[i] + 1), 0)

/** Every layer's sums z and outputs a; the last layer has no bend. `keep` switches neurons off and scales the rest. */
export function forward(net: Net, x: ArrayLike<number>, keep?: (Float64Array | null)[]) {
  const a: Float64Array[] = [Float64Array.from(x as number[])], z: Float64Array[] = [a[0]], f = BENDS[net.bend].f, last = net.w.length
  for (let l = 0; l < last; l++) {
    const from = net.sizes[l], to = net.sizes[l + 1], w = net.w[l], q = Float64Array.from(net.b[l]), inn = a[l]
    for (let i = 0; i < from; i++) { const v = inn[i]; if (v !== 0) for (let j = 0; j < to; j++) q[j] += v * w[i * to + j] }
    const o = new Float64Array(to), through = net.skip && from === to && l < last - 1, k = keep?.[l + 1]
    for (let j = 0; j < to; j++) { o[j] = l === last - 1 ? q[j] : f(q[j]); if (through) o[j] += inn[j]; if (k) o[j] *= k[j] }
    z.push(q); a.push(o)
  }
  return { z, a, out: a[last] }
}
/** Who is to blame: walks back from the slope of the loss at the output and adds up the slope of every weight. */
export function backward(net: Net, run: ReturnType<typeof forward>, top: ArrayLike<number>, gw: Float64Array[], gb: Float64Array[], keep?: (Float64Array | null)[]) {
  const d = BENDS[net.bend].d, last = net.w.length
  let g = Float64Array.from(top as number[])
  for (let l = last - 1; l >= 0; l--) {
    const from = net.sizes[l], to = net.sizes[l + 1], w = net.w[l], inn = run.a[l], q = run.z[l + 1], k = keep?.[l + 1], blame = new Float64Array(to), through = net.skip && from === to && l < last - 1
    for (let j = 0; j < to; j++) { const e = k ? g[j] * k[j] : g[j]; blame[j] = l === last - 1 ? e : e * d(q[j]); if (k) g[j] = e; gb[l][j] += blame[j] }
    const back = new Float64Array(from)
    for (let i = 0; i < from; i++) { let s = through ? g[i] : 0; const v = inn[i]; for (let j = 0; j < to; j++) { s += w[i * to + j] * blame[j]; gw[l][i * to + j] += v * blame[j] } back[i] = s }
    g = back
  }
  return g
}
export const shares = (scores: ArrayLike<number>) => { const l = Array.from(scores as number[]), m = Math.max(...l), e = l.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s) }

/* ---------- Steps downhill, each kind in its own way ---------- */
export const STEPS = ['sgd', 'momentum', 'nesterov', 'adagrad', 'rmsprop', 'adam', 'adamw'] as const
export type Stepper = (typeof STEPS)[number]
export interface StepSet { rate: number; beta?: number; beta2?: number; decay?: number }
/** Keeps what a stepper remembers about one list of weights and moves them. */
export function stepper(how: Stepper, n: number, s: StepSet) {
  const m = new Float64Array(n), v = new Float64Array(n), beta = s.beta ?? 0.9, beta2 = s.beta2 ?? (how === 'rmsprop' ? 0.9 : 0.999), eps = 1e-8
  let t = 0
  return (w: Float64Array, g: Float64Array, rate = s.rate) => {
    t++
    for (let i = 0; i < n; i++) {
      const q = g[i] + (how !== 'adamw' && s.decay ? s.decay * w[i] : 0)
      if (how === 'sgd') w[i] -= rate * q
      else if (how === 'momentum') { m[i] = beta * m[i] - rate * q; w[i] += m[i] }
      else if (how === 'nesterov') { m[i] = beta * m[i] - rate * q; w[i] += beta * m[i] - rate * q }
      else if (how === 'adagrad') { v[i] += q * q; w[i] -= (rate * q) / (Math.sqrt(v[i]) + eps) }
      else if (how === 'rmsprop') { v[i] = beta2 * v[i] + (1 - beta2) * q * q; w[i] -= (rate * q) / (Math.sqrt(v[i]) + eps) }
      else {
        m[i] = beta * m[i] + (1 - beta) * q; v[i] = beta2 * v[i] + (1 - beta2) * q * q
        if (how === 'adamw' && s.decay) w[i] -= rate * s.decay * w[i]
        w[i] -= (rate * (m[i] / (1 - beta ** t))) / (Math.sqrt(v[i] / (1 - beta2 ** t)) + eps)
      }
    }
  }
}

/* ---------- Training ---------- */
export interface Pair { x: number[]; /** A class number, or the wanted numbers. */ y: number | number[] }
export interface TrainSet extends StepSet { how: Stepper; epochs: number; batch: number; drop?: number; clip?: number; seed?: number; /** The learning rate over the whole run, 0 to 1, as a factor. */ plan?: (part: number) => number; /** Forgets to set the slopes back to zero. */ pile?: boolean; /** So many layers at the bottom stay as they are. */ freeze?: number }
/** The price of one answer and its slope at the output: surprise for classes, half the square for numbers. */
export function priceOf(out: ArrayLike<number>, y: number | number[]) {
  if (typeof y === 'number') { const s = shares(out); return { loss: -Math.log(Math.max(1e-12, s[y])), top: s.map((v, i) => v - (i === y ? 1 : 0)) } }
  const e = y.map((v, i) => out[i] - v)
  return { loss: e.reduce((s, v) => s + v * v, 0) / 2, top: e }
}
export const lossOf = (net: Net, data: Pair[]) => data.reduce((s, p) => s + priceOf(forward(net, p.x).out, p.y).loss, 0) / (data.length || 1)
export const missed = (net: Net, data: Pair[]) => data.filter((p) => { const o = forward(net, p.x).out; return o.indexOf(Math.max(...o)) !== p.y }).length / (data.length || 1)
export const copyNet = (n: Net): Net => ({ ...n, w: n.w.map((x) => x.slice()), b: n.b.map((x) => x.slice()) })
/** Which neurons sit out: 0 for those, and the rest a little louder, so the sum stays the same on average. */
export const throwOut = (sizes: number[], drop: number, dice: () => number) => sizes.map((n, l) => (l === 0 || l === sizes.length - 1 || !drop ? null : Float64Array.from({ length: n }, () => (dice() < drop ? 0 : 1 / (1 - drop)))))
/** Trains in place. `watch` is called before the first epoch and after each one. */
export function train(net: Net, data: Pair[], s: TrainSet, watch?: (epoch: number, net: Net) => void) {
  const dice = seeded((s.seed ?? 1) + 900), order = data.map((_, i) => i), gw = net.w.map((x) => new Float64Array(x.length)), gb = net.b.map((x) => new Float64Array(x.length))
  const moveW = net.w.map((x) => stepper(s.how, x.length, s)), moveB = net.b.map((x) => stepper(s.how, x.length, { ...s, decay: 0 })), rounds = Math.ceil(data.length / s.batch) * s.epochs
  let at = 0
  watch?.(0, net)
  for (let e = 1; e <= s.epochs; e++) {
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
    for (let from = 0; from < order.length; from += s.batch) {
      const some = order.slice(from, from + s.batch)
      if (!s.pile) for (const g of [...gw, ...gb]) g.fill(0)
      for (const i of some) { const keep = s.drop ? throwOut(net.sizes, s.drop, dice) : undefined, run = forward(net, data[i].x, keep); backward(net, run, priceOf(run.out, data[i].y).top.map((v) => v / some.length), gw, gb, keep) }
      if (s.clip) { const size = Math.sqrt([...gw, ...gb].reduce((q, g) => q + g.reduce((r, v) => r + v * v, 0), 0)); if (size > s.clip) for (const g of [...gw, ...gb]) for (let i = 0; i < g.length; i++) g[i] *= s.clip / size }
      const rate = s.rate * (s.plan?.(at++ / rounds) ?? 1)
      net.w.forEach((w, l) => { if (l >= (s.freeze ?? 0)) { moveW[l](w, gw[l], rate); moveB[l](net.b[l], gb[l], rate) } })
    }
    watch?.(e, net)
    if (!Number.isFinite(net.w[0][0]) || Math.abs(net.w[0][0]) > 1e6) break
  }
  return net
}
/** Spots of unit 14 as pairs for a network: measurements around zero, about one wide. */
export const pairsOf = (list: Spot[]): Pair[] => list.map((s) => ({ x: [(s.x - 5) / 2.5, (s.y - 5) / 2.5], y: s.c }))

/* ---------- One neuron and the rule of 1957 ---------- */
export type Line = [number, number, number]
/** One look at one point: right, and nothing moves; wrong, and the line moves towards it or away from it. */
export function nudge([w1, w2, b]: Line, p: { x: number[]; y: number }, rate = 1): { line: Line; said: number; wrong: boolean } {
  const said = w1 * p.x[0] + w2 * p.x[1] + b >= 0 ? 1 : 0, e = p.y - said
  return { line: [w1 + rate * e * p.x[0], w2 + rate * e * p.x[1], b + rate * e], said, wrong: e !== 0 }
}

/* ---------- A sum as a graph: forwards the values, backwards the blame ---------- */
export type Op = 'in' | '+' | '*' | '-' | 'square' | 'half' | 'relu' | 'sigmoid' | 'exp'
export interface Knot { id: string; op: Op; of?: string[]; /** For inputs. */ value?: number; /** Moves when you take a step. */ weight?: boolean }
const OPS: Record<Exclude<Op, 'in'>, { f: (v: number[]) => number; d: (v: number[]) => number[] }> = {
  '+': { f: (v) => v.reduce((a, b) => a + b, 0), d: (v) => v.map(() => 1) },
  '-': { f: ([a, b]) => a - b, d: () => [1, -1] },
  '*': { f: (v) => v.reduce((a, b) => a * b, 1), d: (v) => v.map((_, i) => v.reduce((a, b, j) => (i === j ? a : a * b), 1)) },
  square: { f: ([a]) => a * a, d: ([a]) => [2 * a] },
  half: { f: ([a]) => a / 2, d: () => [0.5] },
  relu: { f: ([a]) => Math.max(0, a), d: ([a]) => [a > 0 ? 1 : 0] },
  sigmoid: { f: ([a]) => sig(a), d: ([a]) => [sig(a) * (1 - sig(a))] },
  exp: { f: ([a]) => Math.exp(a), d: ([a]) => [Math.exp(a)] },
}
/** The knots must stand in the order in which they're worked out; the last one is the result. */
export function blame(knots: Knot[], values: Record<string, number> = {}) {
  const v: Record<string, number> = {}, g: Record<string, number> = {}, share: Record<string, number[]> = {}
  for (const k of knots) v[k.id] = k.op === 'in' ? (values[k.id] ?? k.value ?? 0) : OPS[k.op].f(k.of!.map((i) => v[i]))
  for (const k of knots) g[k.id] = 0
  g[knots.at(-1)!.id] = 1
  for (const k of [...knots].reverse()) if (k.op !== 'in') { share[k.id] = OPS[k.op].d(k.of!.map((i) => v[i])); k.of!.forEach((i, n) => { g[i] += g[k.id] * share[k.id][n] }) }
  return { v, g, share }
}

/* ---------- More made-up measurements: what one straight line can't split ---------- */
/** 5 a ring around a heap, 6 opposite corners, 7 two spirals; the others are those of unit 14. */
export function dots(shape: number, n: number, wide = 1, seed = 1): Spot[] {
  if (shape < 5) return spots(shape, n, wide, seed)
  const dice = seeded(seed), clip = (v: number) => Math.max(0.1, Math.min(9.9, v))
  return Array.from({ length: n }, (_, i) => {
    const c = i % 2
    let x = 0, y = 0
    if (shape === 5) { const r = c ? 3.7 + 0.45 * wide * bell(dice) : 1.9 * Math.sqrt(dice()) + 0.2 * wide * bell(dice), t = 2 * Math.PI * dice(); x = r * Math.cos(t); y = r * Math.sin(t) }
    else if (shape === 6) { const up = dice() < 0.5 ? 1 : -1; x = 2.4 * up + 0.85 * wide * bell(dice); y = 2.4 * (c ? -up : up) + 0.85 * wide * bell(dice) }
    else { const t = 0.4 + 0.6 * dice() * 5.6 + (i / n) * 0.3, r = 0.95 * t + 0.1; x = r * Math.cos(1.35 * t + c * Math.PI) + 0.18 * wide * bell(dice); y = r * Math.sin(1.35 * t + c * Math.PI) + 0.18 * wide * bell(dice) }
    return { x: clip(5 + x), y: clip(5 + y), c }
  })
}
