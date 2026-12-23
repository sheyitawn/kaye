/* Live plots for the robotics unit on vision: bends, learning rates, fading signals, rounding, lost time. All data are made up, with fixed dice; the networks behind the curves are really trained. */
import { bell } from './longrun'
import { seeded } from './filters'
import { BEND_NAMES, BENDS, backward, dots, forward, INITS, lossOf, makeNet, missed, pairsOf, STEPS, train, type Bend, type Net, type TrainSet } from './net'
import type { PlotModel, Pt } from './plotModels'

const flat = (label: string, a: number, b: number, y: number, more: { near?: number; below?: boolean } = {}) => ({ label, points: [[a, y], ...(more.near === undefined ? [] : [[more.near, y]]), [b, y]] as Pt[], ...more })
const across = (a: number, b: number, f: (x: number) => number, n = 200) => Array.from({ length: n + 1 }, (_, i): Pt => { const x = a + ((b - a) * i) / n; return [x, f(x)] })
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / (l.length || 1)
/** Remembers what took long to work out. */
const kept = new Map<string, unknown>()
const once = <T>(key: string, make: () => T): T => { if (!kept.has(key)) { if (kept.size > 600) kept.clear(); kept.set(key, make()) } return kept.get(key) as T }
const cap = (v: number, most: number) => (Number.isFinite(v) ? Math.min(v, most) : most)

/* ---------- Bends and prices ---------- */
/** A bend, or its slope. */
const bendline: PlotModel = (input) => {
  const p = { bend: 4, slope: 0, z: 1, ...input }, b = BENDS[BEND_NAMES[p.bend]], f = p.slope ? b.d : b.f
  return { line: across(-6, 6, f, 480), second: across(-6, 6, b.d, 480), dot: [p.z, f(p.z)], out: { y: b.f(p.z), slope: b.d(p.z) } }
}
/** What an error costs: 0 half the square, 1 its size, 2 Huber, 3 a slope that is always gentle (log cosh). */
const errprice: PlotModel = (input) => {
  const p = { kind: 0, e: 2, d: 1, slope: 0, ...input }, f = (e: number) => [e * e / 2, Math.abs(e), Math.abs(e) <= p.d ? e * e / 2 : p.d * (Math.abs(e) - p.d / 2), Math.log(Math.cosh(e))][p.kind], g = (e: number) => [e, Math.sign(e), Math.max(-p.d, Math.min(p.d, e)), Math.tanh(e)][p.kind]
  return { line: across(-6, 6, p.slope ? g : f, 240), dot: [p.e, (p.slope ? g : f)(p.e)], out: { price: f(p.e), slope: g(p.e) } }
}
/** The wrongness of a slope found by trying a tiny step, for steps from one down to almost nothing. way 0 one-sided, 1 both sides; bits 64 or 32. */
const tinystep: PlotModel = (input) => {
  const p = { way: 0, bits: 64, e: -3, ...input }, r = p.bits === 32 ? Math.fround : (v: number) => v, f = (x: number, y: number) => r(r(r(x * x) * y) + r(y + 2)), true_ = 24
  const err = (e: number) => { const h = r(10 ** e), g = p.way ? r(r(f(r(3 + h), 4) - f(r(3 - h), 4)) / r(2 * h)) : r(r(f(r(3 + h), 4) - f(3, 4)) / h); return Math.log10(Math.max(1e-13, Math.abs(g - true_))) }
  const line = across(-15, 0, err, 150), low = line.reduce((b, q) => (q[1] < b[1] ? q : b))
  return { line, dot: [p.e, err(p.e)], out: { wrong: 10 ** err(p.e), power: err(p.e), best: low[0], found: true_ + 10 ** err(p.e) } }
}

/* ---------- Training curves of small networks ---------- */
const PLAIN = { shape: 1, n: 80, wide: 1.2, seed: 3, layers: 1, units: 8, bend: 4, rate: 0.02, how: 5, batch: 16, epochs: 100, init: 3, drop: 0, decay: 0, skip: 0, pile: 0, clip: 0 }
const runOf = (s: typeof PLAIN, plan?: TrainSet['plan'], key = '') => once(`run ${JSON.stringify(s)} ${key}`, () => {
  const data = pairsOf(dots(s.shape, s.n, s.wide, s.seed)), fresh = pairsOf(dots(s.shape, 300, s.wide, s.seed + 500)), net = makeNet([2, ...Array(s.layers).fill(s.units), 2], BEND_NAMES[s.bend], INITS[s.init], s.seed, !!s.skip), own: Pt[] = [], other: Pt[] = []
  train(net, data, { how: STEPS[s.how], rate: s.rate, epochs: s.epochs, batch: s.batch, drop: s.drop, decay: s.decay, clip: s.clip, pile: !!s.pile, seed: s.seed, plan }, (e, n) => { own.push([e, cap(lossOf(n, data), 9)]); other.push([e, cap(lossOf(n, fresh), 9)]) })
  return { own, other, net, missed: 100 * missed(net, fresh), missedOwn: 100 * missed(net, data) }
})
/** Forgetting to empty the slopes: every step repeats all the old ones. */
const forgot: PlotModel = (input) => { const p = { pile: 0, rate: 0.1, ...input }, r = runOf({ ...PLAIN, how: 0, rate: p.rate, pile: p.pile, epochs: 60 }); return { line: r.own, out: { loss: r.own.at(-1)![1], wrong: r.missed } } }
/** Six patients: what the two curves look like. new 1 shows the loss on pictures it has never seen. */
const CASES: Partial<typeof PLAIN>[] = [{}, { how: 0, rate: 3, units: 12 }, { how: 0, rate: 0.002 }, { n: 24, wide: 2, layers: 3, units: 24, rate: 0.02, epochs: 100 }, { units: 1, bend: 0, wide: 1 }, { units: 24, layers: 2, drop: 0.5, rate: 0.01 }]
const patient: PlotModel = (input) => { const p = { which: 0, new: 0, ...input }, s = { ...PLAIN, ...CASES[p.which] }, r = runOf(s); return { line: p.new ? r.other : r.own, out: { own: r.own.at(-1)![1], other: r.other.at(-1)![1], low: r.other.reduce((b, q) => (q[1] < b[1] ? q : b))[0], miss: r.missed } } }
/** The same network as a tower, with and without shortcuts: the mean of three starts. */
const tower: PlotModel = (input) => { const p = { deep: 4, skip: 0, ...input }, l = [1, 2, 3].map((seed) => runOf({ ...PLAIN, wide: 0.9, layers: p.deep, units: 4, skip: p.skip, how: 0, rate: 0.05, epochs: 60, bend: 3, init: 2, seed })), line = l[0].own.map((q, i): Pt => [q[0], mean(l.map((r) => r.own[i]?.[1] ?? 9))]); return { line, out: { loss: line.at(-1)![1], miss: mean(l.map((r) => r.missed)) } } }

/** How a learning rate changes over a run, and what comes of it. 0 fixed, 1 falls by the same factor, 2 in steps, 3 half a wave down, 4 up and down, 5 with new starts, 6 warm-up, then down. */
export const PLANS: ((t: number, keep: number) => number)[] = [() => 1, (t, k) => k ** (10 * t), (t, k) => (k ** 3) ** Math.floor(4 * t), (t) => 0.02 + 0.98 * (0.5 + 0.5 * Math.cos(Math.PI * t)), (t) => (t < 0.45 ? 0.1 + (0.9 * t) / 0.45 : t < 0.9 ? 1 - (0.9 * (t - 0.45)) / 0.45 : 0.1 * (1 - (t - 0.9) / 0.1) + 0.001), (t) => 0.02 + 0.98 * (0.5 + 0.5 * Math.cos(Math.PI * ((3 * t) % 1))), (t) => (t < 0.1 ? 0.05 + 9.5 * t : 0.02 + 0.98 * (0.5 + 0.5 * Math.cos((Math.PI * (t - 0.1)) / 0.9)))]
const cooling: PlotModel = (input) => {
  const p = { plan: 0, rate: 0.6, keep: 0.8, ...input }, f = (t: number) => PLANS[p.plan](t, p.keep), r = runOf({ ...PLAIN, how: 0, rate: p.rate, epochs: 60, batch: 4, units: 12 }, f, `${p.plan} ${p.keep}`)
  return { line: across(0, 60, (e) => p.rate * f(Math.min(0.9999, e / 60)), 300), second: r.own, out: { loss: r.own.at(-1)![1], end: p.rate * f(0.9999), rest: 100 * f(0.9999), wrong: r.missed } }
}
/** Lets the rate climb from tiny to huge within one short run and watches the loss. */
const ramp: PlotModel = (input) => {
  const p = { pick: -4, bend: 4, ...input }, make = (): Net => makeNet([2, 12, 12, 2], BEND_NAMES[p.bend], 'he', 5), data = pairsOf(dots(1, 200, 1.2, 3)), line = once(`ramp ${p.bend}`, () => {
    const net = make(), n = 240, out: Pt[] = [], dice = seeded(7), gw = net.w.map((x) => new Float64Array(x.length)), gb = net.b.map((x) => new Float64Array(x.length)); let soft = 0, first = 0
    for (let i = 0; i < n; i++) {
      const e = -4 + (5.5 * i) / (n - 1), rate = 10 ** e; for (const g of [...gw, ...gb]) g.fill(0)
      let loss = 0; for (let k = 0; k < 16; k++) { const q = data[Math.floor(dice() * data.length)], run = forward(net, q.x), l = Array.from(run.out), m = Math.max(...l), ex = l.map((v) => Math.exp(v - m)), s = ex[0] + ex[1]; loss += (m - l[q.y as number] + Math.log(s)) / 16; backward(net, run, ex.map((v, j) => (v / s - (j === q.y ? 1 : 0)) / 16), gw, gb) }
      soft = i ? 0.93 * soft + 0.07 * cap(loss, 5) : loss; first ||= soft; out.push([e, Math.min(2.2, soft)]); if (soft > 4 * first || !Number.isFinite(loss)) break
      net.w.forEach((w, l) => { for (let j = 0; j < w.length; j++) w[j] -= rate * gw[l][j] }); net.b.forEach((b, l) => { for (let j = 0; j < b.length; j++) b[j] -= rate * gb[l][j] })
    }
    return out
  }), low = line.reduce((b, q) => (q[1] < b[1] ? q : b)), then = once(`ramp ${p.bend} ${p.pick}`, () => { const net = make(); train(net, data, { how: 'sgd', rate: 10 ** p.pick, epochs: 12, batch: 16, seed: 2 }); return cap(lossOf(net, data), 9) }), near = line.reduce((b, q) => (Math.abs(q[0] - p.pick) < Math.abs(b[0] - p.pick) ? q : b))
  return { line, dot: [near[0], near[1]], out: { low: 10 ** low[0], at: low[0], rate: 10 ** p.pick, then } }
}

/* ---------- Signals on their way through many layers ---------- */
/** How strong the signal is after each layer (powers of ten), and how strong the blame is on its way back. */
const dimming: PlotModel = (input) => {
  const p = { layers: 20, wide: 64, bend: 2, init: 1, scale: 1, norm: 0, ...input }
  const r = once(`dimming ${JSON.stringify(p)}`, () => {
    const dice = seeded(4), n = p.wide, f = BENDS[BEND_NAMES[p.bend] as Bend], many = 12, size = [0, 1, Math.sqrt(1 / n), Math.sqrt(2 / n)][p.init] * p.scale || p.scale
    let x = Array.from({ length: many }, () => Float64Array.from({ length: n }, () => bell(dice)))
    const fwd: Pt[] = [[0, 0]], ws: Float64Array[] = [], ds: Float64Array[][] = [], shrink: number[] = [], spread = (l: Float64Array[]) => { let s = 0, m = 0, c = 0; for (const v of l) for (const q of v) { m += q; c++ } m /= c; for (const v of l) for (const q of v) s += (q - m) ** 2; return Math.sqrt(s / c) }
    for (let l = 1; l <= p.layers; l++) {
      const w = Float64Array.from({ length: n * n }, () => size * bell(dice)); ws.push(w)
      let z = x.map((v) => { const q = new Float64Array(n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) q[j] += v[i] * w[i * n + j]; return q })
      const s = p.norm ? 1 / (spread(z) || 1) : 1; shrink.push(s); if (p.norm) { z = z.map((v) => v.map((q) => q * s)) }
      ds.push(z.map((v) => v.map(f.d))); x = z.map((v) => v.map(f.f)); fwd.push([l, Math.log10(Math.max(1e-12, Math.min(1e12, spread(x) || 1e-12)))])
    }
    let g = x.map(() => Float64Array.from({ length: n }, () => bell(dice)))
    const back: Pt[] = [[p.layers, 0]], size0 = (l: Float64Array[]) => Math.sqrt(mean(l.map((v) => mean([...v].map((q) => q * q)))))
    for (let l = p.layers; l >= 1; l--) { const w = ws[l - 1]; g = g.map((v, k) => { const b = v.map((q, j) => q * ds[l - 1][k][j] * shrink[l - 1]), o = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++) s += w[i * n + j] * b[j]; o[i] = s } return o }); back.unshift([l - 1, Math.log10(Math.max(1e-12, Math.min(1e12, size0(g) || 1e-12)))]) }
    return { fwd, back }
  })
  return { line: r.fwd, second: r.back, out: { end: r.fwd.at(-1)![1], first: r.back[0][1], times: 10 ** r.fwd.at(-1)![1], left: 10 ** r.back[0][1] } }
}
/** A heap of sums before a layer is levelled, and after: middle and width as the network likes them. */
const levelled: PlotModel = (input) => {
  const p = { m: 3, s: 2.5, gamma: 1, beta: 0, on: 1, ...input }, mid = p.on ? p.beta : p.m, wide = p.on ? Math.abs(p.gamma) : p.s, w = Math.max(0.05, wide)
  let dead = 0, all = 0; for (let i = -400; i <= 400; i++) { const z = i / 100, q = Math.exp((-z * z) / 2); all += q; if (mid + w * z < 0) dead += q }
  return { line: across(-10, 14, (x) => Math.exp(-(((x - mid) / w) ** 2) / 2) / (w * Math.sqrt(2 * Math.PI)), 480), out: { mid, wide: w, off: (100 * dead) / all } }
}
/** The kept average of a layer's input, batch by batch. part: how much of the newest batch goes in. */
const keeping: PlotModel = (input) => { const p = { part: 0.1, batch: 16, ...input }, dice = seeded(8); let m = 0; const dotted: Pt[] = [], line: Pt[] = [[0, 0]]; for (let i = 1; i <= 60; i++) { const v = 3 + (2 * bell(dice)) / Math.sqrt(p.batch); dotted.push([i, v]); m = (1 - p.part) * m + p.part * v; line.push([i, m]) } const late = line.slice(-25).map((q) => q[1]), c = mean(late); return { line, dots: dotted, refs: [flat('the true mean', 0, 60, 3)], out: { end: m, off: Math.abs(line[20][1] - 3), shaky: Math.sqrt(mean(late.map((v) => (v - c) ** 2))) } } }
/** A ball on a long even slope: friction against push. */
const rolling2: PlotModel = (input) => { const p = { beta: 0.9, rate: 0.1, ...input }; let v = 0; const line: Pt[] = [[0, 0]]; for (let i = 1; i <= 60; i++) { v = p.beta * v + p.rate; line.push([i, v / p.rate]) } const top = 1 / (1 - p.beta); return { line, refs: [flat('top speed', 0, 60, top)], out: { top, now: line[10][1], half: line.findIndex((q) => q[1] >= top / 2) } } }
/** One number that a memory cell keeps: what is left of a first jolt after so many moments. tie 0 plain, 1 through tanh. */
const holding: PlotModel = (input) => { const p = { w: 0.8, tie: 0, noise: 0, at: 20, ...input }, dice = seeded(3); let h = 0; const line: Pt[] = []; for (let t = 0; t <= 60; t++) { const x = t === 0 ? 1 : p.noise * bell(dice); h = p.tie ? Math.tanh(p.w * h + x) : p.w * h + x; line.push([t, cap(Math.abs(h) > 9 ? 9 * Math.sign(h) : h, 9)]) } return { line, stems: true, dot: line[p.at], out: { left: 100 * line[p.at][1], half: p.w < 1 && p.w > 0 ? Math.log(0.5) / Math.log(p.w) : 9999 } } }

/* ---------- Searching, waiting, copying ---------- */
/** Twenty-odd tries for two knobs, of which only the learning rate matters much. how 0 grid, 1 dice, 2 looks near the good ones. log 0: the dice fall evenly between 0 and 1, not over the powers of ten. */
const tryouts: PlotModel = (input) => {
  const p = { how: 1, log: 1, n: 25, seed: 1, ...input }, score = (e: number, u: number) => 94 - 5 * (e + 2.4) ** 2 - 3 * (u - 0.6) ** 2, spots: Pt[] = []
  let sum = 0
  const runs = p.how === 0 ? 1 : 20
  let first: Pt[] = []
  for (let g = 0; g < runs; g++) {
    const dice = seeded(p.seed * 50 + g), seen: [number, number, number][] = [], side = Math.max(1, Math.round(Math.sqrt(p.n)))
    for (let i = 0; i < (p.how === 0 ? side * side : p.n); i++) {
      let e = p.log ? -5 + 5 * dice() : Math.log10(Math.max(1e-5, dice())), u = dice()
      if (p.how === 0) { e = p.log ? -5 + (5 * ((i % side) + 0.5)) / side : Math.log10(((i % side) + 0.5) / side); u = (Math.floor(i / side) + 0.5) / side }
      else if (p.how === 2 && seen.length >= 6 && dice() < 0.8) { const good = [...seen].sort((a, b) => b[2] - a[2]).slice(0, 3)[Math.floor(3 * dice())]; e = Math.max(-5, Math.min(0, good[0] + 0.45 * bell(dice))); u = Math.max(0, Math.min(1, good[1] + 0.15 * bell(dice))) }
      seen.push([e, u, score(e, u)])
    }
    if (!g) first = seen.map((q): Pt => [q[0], Math.max(40, q[2])]); sum += Math.max(...seen.map((q) => q[2]))
  }
  spots.push(...first)
  return { line: across(-5, 0, (e) => Math.max(40, score(e, 0.6))), dots: spots, out: { best: sum / runs, tries: first.length, useful: first.filter((q) => q[1] > 90).length } }
}
/** Seconds for one round through the pictures: helpers fetch, the graphics card computes, and the slower of the two sets the pace. */
const fetching: PlotModel = (input) => { const p = { helpers: 1, load: 12, card: 3, pictures: 4000, ...input }, t = (n: number) => (p.pictures / 1000) * Math.max(p.load / n, p.card); return { line: Array.from({ length: 12 }, (_, i): Pt => [i + 1, t(i + 1)]), stems: true, dot: [p.helpers, t(p.helpers)], refs: [flat('the card alone', 1, 12, (p.pictures / 1000) * p.card, { near: 5, below: true })], out: { time: t(p.helpers), busy: 100 * Math.min(1, p.card / (p.load / p.helpers)) } } }
/** Bottles per hour past a bridge: the tide brings them, twice a day and a little later every day. Copying an old value is the forecast to beat. */
const TIDE = once('tide', () => { const dice = seeded(12); return Array.from({ length: 480 }, (_, h) => Math.max(0, 20 + 11 * Math.sin((2 * Math.PI * h) / 12.42) + 5 * Math.sin((2 * Math.PI * (h - 9)) / 24) + 2 * bell(dice))) })
const copying: PlotModel = (input) => { const p = { lag: 1, show: 0, ...input }, err = (lag: number) => mean(TIDE.slice(100).map((v, i) => Math.abs(v - TIDE[100 + i - lag]))); return { line: p.show ? Array.from({ length: 60 }, (_, i): Pt => [i + 1, err(i + 1)]) : TIDE.slice(100, 172).map((v, i): Pt => [i, v]), refs: p.show ? undefined : [{ label: 'the copy', points: TIDE.slice(100 - p.lag, 172 - p.lag).map((v, i): Pt => [i, v]) }], dot: p.show ? [p.lag, err(p.lag)] : undefined, out: { off: err(p.lag), lag: p.lag } } }

/* ---------- Borrowed eyes ---------- */
/** Error on new water after so many labelled patches from there, each the mean of twelve runs; worked out once with these small networks, see tests/net.test.ts. */
export const BORROW = { sizes: [4, 8, 16, 32, 64, 128], scratch: [16.8, 16.9, 12, 8.9, 5.3, 3], frozen: [19.5, 15.8, 12.4, 10.4, 8.1, 6.3], tuned: [12.6, 12, 9.9, 7, 5.5, 3.3], zero: 22.1, home: 2.6 }
const borrowed: PlotModel = (input) => { const p = { way: 0, n: 4, ...input }, row = [BORROW.scratch, BORROW.frozen, BORROW.tuned][p.way], i = Math.max(0, Math.min(5, p.n)); return { line: BORROW.sizes.map((s, k): Pt => [Math.log2(s), row[k]]), dot: [Math.log2(BORROW.sizes[i]), row[i]], refs: [flat('as it came', 2, 7, BORROW.zero), flat('on its own water', 2, 7, BORROW.home)], out: { miss: row[i], labels: BORROW.sizes[i] } } }

/* ---------- Sizes, rounding, lost time ---------- */
/** Size of the map that comes out, for pictures of every size. */
const outsize: PlotModel = (input) => { const p = { k: 3, stride: 1, pad: 0, n: 12, ...input }, f = (n: number) => Math.max(0, Math.floor((n + 2 * p.pad - p.k) / p.stride + 1)); return { line: Array.from({ length: 28 }, (_, i): Pt => [i + 5, f(i + 5)]), stems: true, dot: [p.n, f(p.n)], refs: [{ label: 'as big as before', points: [[5, 5], [32, 32]] }], out: { size: f(p.n), change: f(p.n) - p.n } } }
/** Numbers on a ruler with 2^bits marks between low and high. */
const ruler: PlotModel = (input) => { const p = { bits: 3, low: -1, high: 1.5, x: 0.4, ...input }, step = (p.high - p.low) / (2 ** p.bits - 1), zero = Math.round(-p.low / step), code = (x: number) => Math.max(0, Math.min(2 ** p.bits - 1, Math.round(x / step) + zero)), back = (x: number) => (code(x) - zero) * step; return { line: across(-2, 2, back, 800), refs: [{ label: 'exact', points: [[-2, -2], [2, 2]] }], dot: [p.x, back(p.x)], out: { step, code: code(p.x), back: back(p.x), wrong: Math.abs(back(p.x) - p.x), zero } } }
/** How far the boat goes between the light hitting the camera and the first push of the motors. */
const lagway: PlotModel = (input) => { const p = { speed: 1.5, ms: 200, fps: 10, tracks: 3, act: 300, ...input }, t = (ms: number) => (ms + 1000 / p.fps * p.tracks + p.act) / 1000; return { line: across(0, 1000, (ms) => p.speed * t(ms), 100), dot: [p.ms, p.speed * t(p.ms)], out: { way: p.speed * t(p.ms), time: t(p.ms), per: p.speed / p.fps } } }
/** Two pictures of how sure a detector is: scores of real bottles and of reflections, before and after a change of water. */
const scores: PlotModel = (input) => { const p = { bar: 0.5, glare: 0, new: 0, ...input }, b = (x: number, m: number, s: number) => Math.exp(-(((x - m) / s) ** 2) / 2) / (s * Math.sqrt(2 * Math.PI)), real: [number, number] = [0.72 - 0.22 * p.glare, 0.13], fake: [number, number] = [0.22 + 0.2 * p.glare, 0.11], [m, s] = p.new ? fake : real, over = (q: [number, number]) => { let a = 0, n = 0; for (let i = 0; i <= 200; i++) { const x = i / 200, v = b(x, q[0], q[1]); n += v; if (x >= p.bar) a += v } return (100 * a) / n }; return { line: across(0, 1, (x) => b(x, m, s), 200), out: { found: over(real), fooled: over(fake) } } }

/** News that starts at the first of eight buoys in a row: in every round each one mixes its own value with the mean of its neighbours. */
const gossip: PlotModel = (input) => { const p = { rounds: 0, listen: 0.5, ...input }; let v = [100, 0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < Math.round(p.rounds); i++) v = v.map((x, n) => { const near = [v[n - 1], v[n + 1]].filter((y) => y !== undefined); return (1 - p.listen) * x + (p.listen * near.reduce((a, b) => a + b, 0)) / near.length }); return { line: v.map((y, n) => [n + 1, y]), out: { heard: v.filter((y) => y > 0).length, spread: Math.max(...v) - Math.min(...v), last: v[7] } } }
/** One bell pushed apart by a bend that can be undone, x = z + a·tanh(b·z), with its density worked out exactly. */
const pushed: PlotModel = (input) => { const p = { push: 0, steep: 1, ...input }, slope = (z: number) => 1 + p.push * p.steep * (1 - Math.tanh(p.steep * z) ** 2), line = Array.from({ length: 321 }, (_, i): [number, number] => { const z = -4 + i / 40; return [z + p.push * Math.tanh(p.steep * z), Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) / slope(z)] }), top = line.reduce((a, b) => (b[1] > a[1] ? b : a)), mid = line[160][1]; return { line, out: { apart: 2 * Math.abs(top[0]), dip: (100 * mid) / top[1], area: line.slice(1).reduce((t, [x, y], i) => t + ((x - line[i][0]) * (y + line[i][1])) / 2, 0) } } }
export const NET_MODELS = { gossip, pushed, bendline, errprice, tinystep, forgot, patient, tower, cooling, ramp, dimming, levelled, keeping, topspeed: rolling2, holding, tryouts, fetching, copying, borrowed, outsize, ruler, lagway, scores } satisfies Record<string, PlotModel>
