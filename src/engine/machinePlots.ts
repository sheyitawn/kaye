/* Live plots for the robotics unit on machine learning. All data are made up, with fixed dice. */
import { bellAt, currents, days, em, emStep, hauls, huddleBest, crowdOf, inertia, leftovers, loglik, mean, mixAt, pca, plates, rms, silhouette, spread, washed, wiggle, type Mix } from './machine'
import { bell } from './longrun'
import type { PlotModel, Pt } from './plotModels'
import { seeded } from './filters'

const flat = (label: string, a: number, b: number, y: number, more: { near?: number; below?: boolean } = {}) => ({ label, points: [[a, y], ...(more.near === undefined ? [] : [[more.near, y]]), [b, y]] as Pt[], ...more })
const across = (a: number, b: number, f: (x: number) => number, n = 200) => Array.from({ length: n + 1 }, (_, i): Pt => { const x = a + ((b - a) * i) / n; return [x, f(x)] })
const Phi = (z: number) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), q = 0.3989422804 * Math.exp((-z * z) / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - q : q }
/** Remembers what took long to work out. */
const kept = new Map<string, unknown>()
const once = <T>(key: string, make: () => T): T => { if (!kept.has(key)) { if (kept.size > 900) kept.clear(); kept.set(key, make()) } return kept.get(key) as T }

/* ---------- How wrong is wrong ---------- */
/** Six errors in kilos; the last one grows. Squares against plain sizes. */
const misses: PlotModel = (input) => {
  const p = { last: 4, ...input }, base = [3, -2, 4, -5, 2], all = (v: number) => [...base, v], mae = (v: number) => mean(all(v).map(Math.abs))
  return { line: across(0, 40, (v) => rms(all(v))), refs: [{ label: 'average size', points: across(0, 40, mae) }], dot: [p.last, rms(all(p.last))], out: { rmse: rms(all(p.last)), mae: mae(p.last), last: p.last, ratio: rms(all(p.last)) / mae(p.last) } }
}
/** A straight guess for the kilos after so much rain. Two sliders, twelve days. */
const guessline: PlotModel = (input) => {
  const p = { a: 20, b: 0, n: 12, noise: 4, seed: 3, to: 20, ...input }, dots = days(200, p.noise, p.seed).filter((d) => d[0] < p.to).slice(0, p.n), f = (x: number) => p.a + p.b * x, mx = mean(dots.map((d) => d[0])), my = mean(dots.map((d) => d[1])), slope = mean(dots.map((d) => (d[0] - mx) * (d[1] - my))) / mean(dots.map((d) => (d[0] - mx) ** 2)), best = rms(dots.map((d) => d[1] - (my + slope * (d[0] - mx))))
  const now = rms(dots.map((d) => d[1] - f(d[0])))
  return { line: across(0, p.to, f), dots, out: { rmse: now, mse: now * now, best, above: now - best, slope, level: my - slope * mx } }
}

/* ---------- Drawing a sample ---------- */
/** How many of a class land in a random exam pile of n, if its true share is `part` percent. */
const offshare: PlotModel = (input) => {
  const p = { n: 50, part: 10, band: 3, ...input }, q = p.part / 100, line: Pt[] = []
  let c = Math.exp(p.n * Math.log(1 - q)), bad = 0
  for (let k = 0; k <= p.n; k++) { const s = (100 * k) / p.n; if (s <= 40) line.push([s, 100 * c]); if (Math.abs(s - p.part) > p.band + 1e-9) bad += c; c *= ((p.n - k) / (k + 1)) * (q / (1 - q)) }
  return { line, stems: true, out: { bad: 100 * bad, n: p.n, expect: p.n * q } }
}
/** Dots with a tie of some kind, and what the correlation says about it. shape 0 straight, 1 a bowl, 2 levels off, 3 nothing. */
const lookalike: PlotModel = (input) => {
  const p = { shape: 0, noise: 1, steep: 1, n: 60, seed: 5, ...input }, dice = seeded(p.seed), dots = Array.from({ length: p.n }, (_, i): Pt => { const x = (10 * (i + 0.5)) / p.n, u = x - 5, y = [5 + 0.8 * p.steep * u, 1.5 + 0.28 * p.steep * u * u, 1 + 7 * p.steep * (1 - Math.exp(-x / 1.5)), 5][p.shape]; return [x, y + p.noise * bell(dice)] })
  const [mx, my] = [mean(dots.map((d) => d[0])), mean(dots.map((d) => d[1]))], r = mean(dots.map((d) => (d[0] - mx) * (d[1] - my))) / (spread(dots.map((d) => d[0])) * spread(dots.map((d) => d[1])))
  const b = (r * spread(dots.map((d) => d[1]))) / spread(dots.map((d) => d[0]))
  return { line: across(0, 10, (x) => my + b * (x - mx)), dots, out: { r, slope: b } }
}
/** Weights of finds: a long tail. way 0 as they are, 1 the root, 2 the logarithm. */
const skewed: PlotModel = (input) => {
  const p = { way: 0, seed: 2, n: 400, ...input }, dice = seeded(p.seed), v = Array.from({ length: p.n }, () => Math.exp(0.4 + 0.95 * bell(dice))).map((x) => (p.way === 2 ? Math.log10(x) : p.way === 1 ? Math.sqrt(x) : x)), lo = Math.min(...v), hi = Math.max(...v), bins = Array(20).fill(0) as number[]
  v.forEach((x) => bins[Math.min(19, Math.floor((20 * (x - lo)) / (hi - lo)))]++)
  const m = mean(v), s = spread(v)
  return { line: bins.map((b, i): Pt => [5 * i + 2.5, (100 * b) / p.n]), stems: true, out: { skew: mean(v.map((x) => ((x - m) / s) ** 3)), below: (100 * v.filter((x) => x < lo + (hi - lo) / 4).length) / p.n } }
}
/** Close to a place or not: a hill instead of a number. */
const nearness: PlotModel = (input) => {
  const p = { at: 3, wide: 0.5, x: 5, ...input }, f = (x: number) => Math.exp(-p.wide * (x - p.at) ** 2)
  return { line: across(0, 10, f), dot: [p.x, f(p.x)], out: { y: f(p.x), half: Math.sqrt(Math.log(2) / p.wide) } }
}

/** Useless measurements, thrown like dice: the five that fit the labels best are kept. early 1: chosen with all patches, 0: only with those to learn from. The truth is always 50 percent. */
const leaking: PlotModel = (input) => {
  const p = { early: 1, tried: 100, n: 40, ...input }, best = 5, counts = [5, 10, 20, 50, 100, 200, 400]
  const curve = once(`leaking ${p.early} ${p.n}`, () => counts.map((m): Pt => {
    let good = 0, all = 0
    for (let go = 0; go < 24; go++) {
      const dice = seeded(500 + go), half = p.n / 2, c = Array.from({ length: p.n }, (_, i) => i % 2), rows = Array.from({ length: p.n }, () => Array.from({ length: m }, () => bell(dice)))
      const gapOf = (j: number, to: number) => { let s = 0; for (let i = 0; i < to; i++) s += (c[i] ? 1 : -1) * rows[i][j]; return s / (to / 2) }, use = Array.from({ length: m }, (_, j) => ({ j, g: gapOf(j, p.early ? p.n : half) })).sort((a, b) => Math.abs(b.g) - Math.abs(a.g)).slice(0, best).map((q) => q.j), way = use.map((j) => gapOf(j, half))
      for (let i = half; i < p.n; i++) { const s = use.reduce((a, j, k) => a + way[k] * rows[i][j], 0); if (s > 0 === (c[i] === 1)) good++; all++ }
    }
    return [m, (100 * good) / all]
  })), at = (m: number) => { const i = Math.max(1, counts.findIndex((v) => v >= m)), [a, b] = [curve[i - 1], curve[i]]; return a[1] + ((b[1] - a[1]) * (m - a[0])) / (b[0] - a[0]) }
  return { line: curve, refs: [flat('what they’re really worth', 0, 400, 50, { near: 150, below: true })], dot: [p.tried, at(p.tried)], out: { exam: at(p.tried), more: at(p.tried) - 50, tried: p.tried } }
}

/* ---------- Two knobs, a few tries ---------- */
/** One knob matters, the other hardly does. way 0: a grid, 1: at random. */
const search: PlotModel = (input) => {
  const p = { way: 0, side: 3, seed: 1, ...input }, dice = seeded(p.seed), n = p.side * p.side, score = (a: number, b: number) => 92 - 1.4 * (a - 6.4) ** 2 - 0.04 * (b - 3) ** 2
  const dots = Array.from({ length: n }, (_, i): Pt => (p.way ? [10 * dice(), 10 * dice()] : [(10 * ((i % p.side) + 0.5)) / p.side, (10 * (Math.floor(i / p.side) + 0.5)) / p.side])), best = dots.reduce((a, b) => (score(...b) > score(...a) ? b : a))
  return { line: [[0, -5], [10, -5]], dots, dot: best, out: { best: Math.max(0, score(...best)), tries: n, values: new Set(dots.map((d) => d[0].toFixed(6))).size, at: best[0] } }
}

/* ---------- On the water, models age ---------- */
/** How often the model is right, week by week, while the season changes. Retrained every so many weeks (0: never). */
const drifting: PlotModel = (input) => {
  const p = { every: 0, alarm: 80, weeks: 52, fade: 0.4, jump: 30, ...input }, base = 92, line: Pt[] = []
  let age = 0, low = 100, first = Infinity, runs = 0
  for (let w = 0; w <= p.weeks; w++) {
    if (p.every > 0 && w > 0 && w % p.every === 0) { age = 0; runs++ }
    // At week `jump` the camera is replaced: what was learnt before is worth less.
    const swap = p.jump > 0 && w >= p.jump && w - age < p.jump ? 14 : 0, v = Math.max(50, base - p.fade * age - swap)
    line.push([w, v]); low = Math.min(low, v); if (v < p.alarm && first === Infinity) first = w; age++
  }
  return { line, refs: [flat('alarm', 0, p.weeks, p.alarm)], out: { mean: mean(line.map((q) => q[1])), low, first, runs } }
}

/** Learning from every day: a number that follows what it sees. From day 40 the world is another; from day 80 to 90 the camera is broken. */
const everyday: PlotModel = (input) => {
  const p = { rate: 0.1, guard: 0, noise: 4, seed: 7, days: 120, ...input }, dice = seeded(p.seed), real = (d: number) => (d < 40 ? 30 : 60), line: Pt[] = [[0, 30]]
  let g = 30, back = Infinity, harm = 0
  for (let d = 1; d <= p.days; d++) {
    const seen = d >= 80 && d < 90 ? 0 : real(d) + p.noise * bell(dice)
    // The guard doesn't learn from what lies absurdly far off.
    if (!(p.guard && Math.abs(seen - g) > 40)) g += p.rate * (seen - g)
    line.push([d, g]); if (d >= 40 && d < 80 && back === Infinity && g > 57) back = d - 40; if (d >= 80) harm = Math.max(harm, real(d) - g)
  }
  const calm = line.filter((q) => q[0] > 10 && q[0] < 40).map((q) => q[1])
  return { line, refs: [{ label: 'really', points: [[0, 30], [39.9, 30], [40, 60], [100, 60], [p.days, 60]], near: 118 }], out: { back, harm, tremble: spread(calm) } }
}

/* ---------- Thresholds ---------- */
/** Two bells of scores, `sep` apart, a bar at z. Hit rate against false alarm rate. */
const roc: PlotModel = (input) => {
  const p = { sep: 1.5, bar: 0, rare: 10, ...input }, tpr = (z: number) => 100 * (1 - Phi(z - p.sep / 2)), fpr = (z: number) => 100 * (1 - Phi(z + p.sep / 2)), line = across(-5, 5, (z) => z).map(([z]): Pt => [fpr(z), tpr(z)]).reverse(), q = p.rare / 100, [t, f] = [tpr(p.bar), fpr(p.bar)]
  return { line: [[0, 0], ...line, [100, 100]], refs: [{ label: 'pure guessing', points: [[0, 0], [60, 60], [100, 100]], near: 60, below: true }], dot: [f, t], out: { tpr: t, fpr: f, auc: Phi(p.sep / Math.SQRT2), precision: (100 * q * t) / (q * t + (1 - q) * f), alarms: (1000 * (1 - q) * f) / 100, hits: (1000 * q * t) / 100 } }
}
/** The same two bells: precision against recall, for a rare class. */
const prcurve: PlotModel = (input) => {
  const p = { sep: 1.5, bar: 0, rare: 10, ...input }, q = p.rare / 100, at = (z: number): Pt => { const t = 1 - Phi(z - p.sep / 2), f = 1 - Phi(z + p.sep / 2); return [100 * t, (100 * q * t) / (q * t + (1 - q) * f)] }, line = across(-5, 4.2, (z) => z).map(([z]) => at(z)).reverse(), dot = at(p.bar)
  return { line, refs: [flat('flagging everything', 0, 100, p.rare, { near: 45 })], dot, out: { recall: dot[0], precision: dot[1], f1: (2 * dot[0] * dot[1]) / (dot[0] + dot[1]) } }
}
/** Said against true: a model that is too sure of itself by the factor `sure`, cooled down by `heat`. */
const reliable: PlotModel = (input) => {
  const p = { sure: 2.2, heat: 1, ...input }, k = p.sure / p.heat, f = (said: number) => { const v = Math.min(0.9999, Math.max(0.0001, said / 100)), t = Math.log(v / (1 - v)) / k; return 100 / (1 + Math.exp(-t)) }, line = across(1, 99, f), worst = Math.max(...line.map(([x, y]) => Math.abs(x - y)))
  return { line, refs: [{ label: 'honest', points: [[0, 0], [80, 80], [100, 100]], near: 80 }], dot: [90, f(90)], out: { at90: f(90), worst } }
}

/* ---------- Downhill on one slope ---------- */
/** Kilos per millimetre, learnt step by step. Loss is a parabola with its lowest point at `best`. */
const slide: PlotModel = (input) => {
  const p = { rate: 0.1, steps: 5, start: 0, best: 3, curve: 1, ...input }, f = (t: number) => p.curve * (t - p.best) ** 2, dots: Pt[] = [[p.start, f(p.start)]]
  let t = p.start
  for (let i = 0; i < p.steps; i++) { t -= p.rate * 2 * p.curve * (t - p.best); dots.push([t, f(t)]) }
  return { line: across(-1, 7, f), dots: dots.filter((d) => d[0] >= -1 && d[0] <= 7), out: { at: t, loss: f(t), factor: 1 - 2 * p.curve * p.rate, far: Math.abs(t - p.best) } }
}
/** Loss over the pictures looked at. B: pictures per step out of 1,000, or `size` as a place in the list; cool: smaller steps later on. */
const SIZES = [1, 10, 20, 50, 100, 500, 1000]
const passes: PlotModel = (input) => {
  const p = { rate: 0.1, cool: 0, seed: 2, N: 1000, passes: 6, rough: 6, ...input, B: input.size === undefined ? (input.B ?? 1000) : SIZES[input.size] }, dice = seeded(p.seed), steps = Math.round((p.passes * p.N) / p.B), line: Pt[] = [[0, 9]], each = Math.max(1, Math.floor(steps / 300))
  let [a, b] = [3, 0], sum = 0, m = 0
  for (let i = 1; i <= steps; i++) { const eta = p.rate / (1 + p.cool * i), j = p.rough * Math.sqrt(1 / p.B - 1 / p.N + 1e-12); a -= eta * (a + j * bell(dice)); b -= eta * (b + j * bell(dice)); const l = a * a + b * b; if (i % each === 0 || i === steps) line.push([(i * p.B) / p.N, l]); if (i > 0.8 * steps) { sum += l; m++ } }
  const hit = line.find((q) => q[1] < 0.5)?.[0] ?? Infinity
  return { line, out: { end: sum / m, steps, hit } }
}

/* ---------- Curves of a higher power ---------- */
/** The best curve of power `d` through `n` days, with a price on large numbers. */
const wiggly: PlotModel = (input) => {
  const p = { d: 1, n: 12, price: -9, noise: 6, seed: 1, ...input }, dots = days(p.n, p.noise, p.seed), q = wiggle(dots, p.d, p.price > -9 ? 10 ** p.price : 0), fresh = days(300, p.noise, p.seed + 700)
  return { line: across(0, 40, q.f, 240), refs: [{ label: 'what’s behind it', points: across(0, 40, washed), near: 5, below: true }], dots, out: { own: rms(dots.map(([x, y]) => y - q.f(x))), fresh: rms(fresh.map(([x, y]) => y - q.f(x))), big: Math.max(...q.w.slice(1).map(Math.abs)), d: p.d } }
}
const runsOf = (d: number, n: number, price: number, noise: number, reps: number) => once(`runs ${[d, n, price, noise, reps]}`, () => {
  const xs = Array.from({ length: 41 }, (_, i) => i), all: number[][] = [], own: number[] = []
  for (let r = 0; r < reps; r++) { const pts = days(n, noise, 1000 + r), q = wiggle(pts, d, price); all.push(xs.map((x) => Math.max(-60, Math.min(160, q.f(x))))); own.push(mean(pts.map(([x, y]) => (y - q.f(x)) ** 2))) }
  const mid = xs.map((_, i) => mean(all.map((l) => l[i]))), bias = mean(xs.map((x, i) => (mid[i] - washed(x)) ** 2)), vary = mean(xs.map((_, i) => mean(all.map((l) => (l[i] - mid[i]) ** 2))))
  return { bias, vary, own: mean(own) }
})
/** Errors against the number of days to learn from, averaged over many tries. show 0: on its own days, 1: on fresh days. */
const learncurve: PlotModel = (input) => {
  const p = { d: 1, show: 1, m: 20, noise: 6, ...input }, at = (m: number) => { const q = runsOf(p.d, m, 1e-6, p.noise, 60); return Math.sqrt(p.show ? q.bias + q.vary + p.noise ** 2 : q.own) }, ms = [...new Set([2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, p.m])].filter((m) => m > p.d).sort((a, b) => a - b), line = ms.map((m): Pt => [m, at(m)])
  const q = p.m > p.d ? runsOf(p.d, p.m, 1e-6, p.noise, 60) : undefined, own = q ? Math.sqrt(q.own) : NaN, fresh = q ? Math.sqrt(q.bias + q.vary + p.noise ** 2) : NaN
  return { line, refs: [flat('noise', 0, 80, p.noise, { near: 78, below: false })], out: { own, fresh, gap: fresh - own, m: p.m } }
}
/** Where the error comes from: too stiff, too shaky, or simply noise. By the power of the curve. */
const twofaults: PlotModel = (input) => {
  const p = { d: 1, n: 20, noise: 6, show: 0, ...input }, at = (d: number) => runsOf(d, p.n, 1e-6, p.noise, 80), pick = (d: number) => { const q = at(d); return p.show === 1 ? q.bias : p.show === 2 ? q.vary : q.bias + q.vary + p.noise ** 2 }, q = at(p.d)
  return { line: Array.from({ length: 9 }, (_, i): Pt => [i + 1, pick(i + 1)]), dot: [p.d, pick(p.d)], refs: p.show ? [] : [flat('noise nobody can remove', 1, 9, p.noise ** 2, { near: 5, below: true })], out: { bias: q.bias, vary: q.vary, total: q.bias + q.vary + p.noise ** 2, d: p.d } }
}
/** Three numbers of a model while the price rises. kind 0: price on squares, 1: on plain sizes. */
const shrinking: PlotModel = (input) => {
  // Two useful measurements that say nearly the same, and one that says nothing.
  const p = { kind: 0, which: 0, at: -1, ...input }, H = [[1, 0.8, 0], [0.8, 1, 0], [0, 0, 1]], best = [3, 1, 0.4], solve = (a: number) => { const w = [...best], l1 = p.kind ? a : 0, l2 = p.kind ? 0 : a; for (let r = 0; r < 300; r++) for (let j = 0; j < 3; j++) { let g = 0; for (let k = 0; k < 3; k++) g += H[j][k] * best[k] - (k === j ? 0 : H[j][k] * w[k]); w[j] = (Math.sign(g) * Math.max(0, Math.abs(g) - l1)) / (H[j][j] + l2) } return w }
  const now = solve(10 ** p.at)
  return { line: across(-2, 1, (x) => solve(10 ** x)[p.which] + 0, 90), dot: [p.at, now[p.which] + 0], out: { w1: now[0] + 0, w2: now[1] + 0, w3: now[2] + 0, zeros: now.filter((v) => Math.abs(v) < 1e-9).length } }
}
/** Learning goes on; the exam gets worse again. Stop when `wait` rounds brought nothing better. */
const stopearly: PlotModel = (input) => {
  const p = { wait: 5, rounds: 120, seed: 3, show: 1, ...input }, dice = seeded(p.seed), own = (t: number) => 5 + 26 * Math.exp(-t / 14) - 0.018 * t, fresh = Array.from({ length: p.rounds + 1 }, (_, t) => 7.2 + 24 * Math.exp(-t / 13) + 0.00042 * Math.max(0, t - 25) ** 2 + 0.28 * bell(dice))
  let best = 0, stop = p.rounds
  for (let t = 1; t <= p.rounds; t++) { if (fresh[t] < fresh[best]) best = t; else if (t - best >= p.wait) { stop = t; break } }
  const truly = fresh.indexOf(Math.min(...fresh))
  return { line: fresh.map((v, t): Pt => [t, v]), refs: [{ label: 'on its own pictures', points: across(0, p.rounds, own), near: 70, below: true }], dot: [best, fresh[best]], out: { stop, best, err: fresh[best], lowest: fresh[truly], lost: fresh[best] - fresh[truly], last: fresh[p.rounds] } }
}
/** Error by the number of measurements used, out of 200, for n examples: known exactly for straight models and bell-shaped data (Belkin, Hsu, Xu 2019). */
const seconddip: PlotModel = (input) => {
  const p = { n: 40, k: 20, noise: 0.5, ...input }, D = 200, at = (k: number) => { const used = k / D, rest = 1 - used + p.noise ** 2; return k <= p.n - 2 ? rest * (1 + k / (p.n - k - 1)) : k >= p.n + 2 ? used * (1 - p.n / k) + rest * (1 + p.n / (k - p.n - 1)) : NaN }, line = Array.from({ length: D }, (_, i): Pt => [i + 1, Math.min(9, at(i + 1) || 9)])
  return { line, refs: [{ label: 'as many as examples', points: [[p.n, 0], [p.n + 0.01, 0.85], [p.n + 0.02, 9]], near: p.n + 0.005, below: true }], dot: [p.k, Math.min(9, at(p.k) || 9)], out: { err: at(p.k), k: p.k } }
}

/* ---------- Chances ---------- */
/** A line that says "probably". Dots: patches that were something else (0) or plastic (1). */
const sure: PlotModel = (input) => {
  const p = { w: 1, b: -5, seed: 6, n: 24, bar: 0.5, ...input }, dice = seeded(p.seed), dots = Array.from({ length: p.n }, (): Pt => { const x = 10 * dice(); return [x, dice() < 1 / (1 + Math.exp(-(1.3 * x - 6.5))) ? 1 : 0] }), f = (x: number) => 1 / (1 + Math.exp(-(p.w * x + p.b)))
  const loss = mean(dots.map(([x, y]) => -Math.log(Math.max(1e-12, y ? f(x) : 1 - f(x)))))
  return { line: across(0, 10, f), dots, refs: [flat('fifty-fifty', 0, 10, 0.5, { near: 9.8, below: false })], out: { at: p.w ? -p.b / p.w : NaN, loss, wrong: dots.filter(([x, y]) => (f(x) >= 0.5 ? 1 : 0) !== y).length, half: f(5) } }
}
/** The price of an answer: −ln of the chance you gave to what came true. */
const surprise: PlotModel = (input) => {
  const p = { p: 70, ...input }, f = (v: number) => -Math.log(v / 100)
  return { line: across(0.5, 100, f, 400), refs: [{ label: 'squared miss', points: across(0, 100, (v) => (1 - v / 100) ** 2), near: 30 }], dot: [p.p, f(p.p)], out: { loss: f(p.p), square: (1 - p.p / 100) ** 2, p: p.p, once: 100 * Math.exp(-f(p.p)) } }
}
/** Average price per answer if it's true in t percent and you always say q percent. */
const saying: PlotModel = (input) => {
  const p = { t: 30, q: 60, ...input }, t = p.t / 100, f = (v: number) => -(t * Math.log(v / 100) + (1 - t) * Math.log(1 - v / 100)), low = f(p.t)
  return { line: across(1, 99, f), refs: [flat('the best possible', 1, 99, low, { near: 97, below: false })], dot: [p.q, f(p.q)], out: { loss: f(p.q), low, more: f(p.q) - low, q: p.q } }
}

/* ---------- Trees and teams ---------- */
/** How mixed is a box in which s percent are plastic? kind 0 Gini, 1 entropy, 2 share of mistakes. */
const mess: PlotModel = (input) => {
  const p = { s: 20, kind: 0, ...input }, h = (v: number) => (v > 0 ? -v * Math.log2(v) : 0), all = [(v: number) => 2 * v * (1 - v), (v: number) => h(v) + h(1 - v), (v: number) => Math.min(v, 1 - v)], f = (x: number) => all[p.kind](x / 100)
  return { line: across(0, 100, f), dot: [p.s, f(p.s)], out: { gini: all[0](p.s / 100), entropy: all[1](p.s / 100), wrong: all[2](p.s / 100), s: p.s } }
}
const most = (n: number, q: number) => { let c = 0, sum = 0; const l = Math.log(q), m = Math.log(1 - q); for (let k = 0; k <= n; k++) { if (2 * k > n) sum += Math.exp(c + k * l + (n - k) * m); c += Math.log((n - k) / (k + 1)) } return sum }
/** How often the majority of n is right, if each is right in q percent, and in `same` percent of the cases all copy one. */
const majority: PlotModel = (input) => {
  const p = { q: 60, same: 0, n: 11, to: 101, ...input }, f = (n: number) => 100 * ((p.same / 100) * (p.q / 100) + (1 - p.same / 100) * most(n, p.q / 100)), line = Array.from({ length: Math.ceil(p.to / 2) }, (_, i): Pt => [2 * i + 1, f(2 * i + 1)])
  return { line, refs: [flat('one alone', 1, p.to, p.q, { near: 0.6 * p.to, below: true })], dot: [p.n, f(p.n)], out: { team: f(p.n), n: p.n, limit: p.same * (p.q / 100) + (p.q > 50 ? 100 - p.same : 0) } }
}
/** The wobble of an average of n models that wobble by 10 and agree by `same` percent. */
const averaged: PlotModel = (input) => {
  const p = { same: 30, n: 10, to: 100, ...input }, r = p.same / 100, f = (n: number) => 10 * Math.sqrt(r + (1 - r) / n)
  return { line: across(1, p.to, f), refs: p.same > 0 ? [flat('it won’t go lower', 1, p.to, 10 * Math.sqrt(r), { near: 0.7 * p.to, below: true })] : [], dot: [p.n, f(p.n)], out: { s: f(p.n), floor: 10 * Math.sqrt(r), n: p.n } }
}
/** How many of m pictures never turn up in m draws with replacement. */
const leftout: PlotModel = (input) => {
  const p = { m: 10, ...input }, f = (m: number) => 100 * (1 - 1 / m) ** m
  return { line: across(1, 60, f, 300), refs: [flat('1/e', 1, 60, 100 / Math.E, { near: 55, below: false })], dot: [p.m, f(p.m)], out: { out: f(p.m), in: 100 - f(p.m), m: p.m } }
}
/** Plates instead of a line: a regression tree, or many small ones that each learn the leftovers. */
const plated: PlotModel = (input) => {
  const p = { trees: 1, rate: 1, depth: 2, leaf: 1, n: 40, noise: 6, seed: 1, rest: 0, ...input }, dots = days(p.n, p.noise, p.seed), key = [p.trees, p.rate, p.depth, p.leaf, p.n, p.noise, p.seed].join(), q = once(`plated ${key}`, () => leftovers(dots, p.trees, p.rate, p.depth, p.leaf)), fresh = days(300, p.noise, p.seed + 700)
  const out = { own: rms(dots.map(([x, y]) => y - q.f(x))), fresh: rms(fresh.map(([x, y]) => y - q.f(x))), plates: q.team.length ? plates(q.team[0]) : 1, trees: p.trees }
  // `rest` shows what the next tree will learn: what is still missing.
  return p.rest ? { line: across(0, 40, () => 0), dots: dots.map(([x], i): Pt => [x, q.rest[i]]), out } : { line: across(0, 40, q.f, 600), dots, out }
}
/** Errors against the number of small trees: on its own days (show 0) and on fresh ones (show 1). */
const morerounds: PlotModel = (input) => {
  const p = { rate: 0.1, depth: 2, at: 40, to: 200, n: 40, noise: 6, seed: 1, show: 1, leaf: 1, ...input }, pts = days(p.n, p.noise, p.seed), fresh = days(200, p.noise, p.seed + 700)
  const curve = (show: number) => once(`rounds ${[p.rate, p.depth, p.to, p.n, p.noise, p.seed, show, p.leaf]}`, () => { const q = leftovers(pts, p.to, p.rate, p.depth, p.leaf), l = show ? fresh : pts, now = l.map(([, y]) => y - q.base), line: Pt[] = [[0, rms(now)]]; q.team.forEach((t, i) => { const says = (x: number): number => { let n = t; while (n.low && n.high) n = x <= n.at! ? n.low : n.high; return n.mean }; l.forEach(([x], j) => (now[j] -= p.rate * says(x))); line.push([i + 1, rms(now)]) }); return line })
  const [a, b] = [curve(0), curve(1)], low = b.reduce((m, q) => (q[1] < m[1] ? q : m))
  return { line: p.show ? b : a, dot: [p.at, (p.show ? b : a)[p.at][1]], out: { own: a[p.at][1], fresh: b[p.at][1], best: low[0], lowest: low[1], more: b[p.at][1] - low[1] } }
}

/* ---------- Many numbers at once ---------- */
/** In d directions: how much lies within `edge` percent of the border (kind 0), and how alike all distances are (kind 1: nearest over average). */
const lonely: PlotModel = (input) => {
  const p = { d: 2, edge: 10, kind: 0, to: 60, ...input }, skin = (d: number) => 100 * (1 - (1 - (2 * p.edge) / 100) ** d)
  // Distances between random points of a cube: about the square root of d/6, with a spread that hardly grows.
  const like = (d: number) => once(`lonely ${d}`, () => { const dice = seeded(9), me = Array.from({ length: d }, () => dice()), l = Array.from({ length: 200 }, () => Math.sqrt(me.reduce((s, v) => s + (v - dice()) ** 2, 0))); return (100 * Math.min(...l)) / mean(l) }), f = p.kind ? like : skin
  return { line: Array.from({ length: p.to }, (_, i): Pt => [i + 1, f(i + 1)]), dot: [p.d, f(p.d)], out: { skin: skin(p.d), like: like(p.d), far: Math.sqrt(p.d / 6), d: p.d } }
}
const tides = (noise: number, seed: number, strange: number) => once(`tides ${[noise, seed, strange]}`, () => { const rows = currents(120, noise, seed, strange > 0); return { rows, q: pca(strange > 0 ? rows.slice(1) : rows) } })
/** How much of the spread the first k directions hold, for days of current measured every hour. */
const explained: PlotModel = (input) => {
  const p = { k: 1, noise: 0.05, seed: 4, ...input }, { q } = tides(p.noise, p.seed, 0), sum = (k: number) => 100 * q.part.slice(0, k).reduce((a, b) => a + b, 0)
  return { line: Array.from({ length: 13 }, (_, k): Pt => [k, sum(k)]), refs: [flat('95 percent', 0, 12, 95, { near: 7, below: true })], dot: [p.k, sum(p.k)], out: { kept: sum(p.k), k: p.k, lost: 100 - sum(p.k), save: (100 * p.k) / 24 } }
}
/** One day of current, rebuilt from k numbers. Day 0 is a strange one when `strange` is 1. */
const rebuilt: PlotModel = (input) => {
  const p = { k: 1, day: 3, noise: 0.05, seed: 4, strange: 0, ...input }, { rows, q } = tides(p.noise, p.seed, p.strange), r = rows[p.day], b = q.back(q.notes(r, p.k)), err = (x: number[]) => { const y = q.back(q.notes(x, p.k)); return rms(x.map((v, i) => v - y[i])) }, all = rows.slice(1).map(err).sort((a, c) => a - c)
  return { line: b.map((v, h): Pt => [h, v]), dots: r.map((v, h): Pt => [h, v]), out: { err: err(r), usual: all[Math.floor(all.length / 2)], high: all[Math.floor(all.length * 0.99)], times: err(r) / all[Math.floor(all.length / 2)], k: p.k } }
}

/* ---------- Groups and bells ---------- */
/** Sum of squares (above) and silhouette (below) for one to nine groups. */
const howmany: PlotModel = (input) => {
  const p = { shape: 0, n: 80, seed: 2, k: 2, ...input }, all = once(`howmany ${[p.shape, p.n, p.seed]}`, () => { const pts = crowdOf(p.shape, p.n, p.seed); return Array.from({ length: 9 }, (_, i) => { const q = huddleBest(pts, i + 1, 3); return { k: i + 1, sum: inertia(pts, q.mids), s: silhouette(pts, q.of) } }) }), now = all[p.k - 1]
  return { line: all.map((q): Pt => [q.k, q.sum]), second: all.slice(1).map((q): Pt => [q.k, q.s]), dot: [p.k, now.sum], out: { sum: now.sum, s: now.s, k: p.k, saved: p.k > 1 ? (100 * (all[p.k - 2].sum - now.sum)) / all[p.k - 2].sum : NaN } }
}
const startMix = (k: number, way = 0): Mix[] => Array.from({ length: k }, (_, i) => ({ w: 1 / k, m: way ? 3 + 0.8 * i : 1 + (8 * (i + 0.5)) / k, s: 1.2 }))
/** The weights of finds as a sum of bells, after so many rounds. */
const bellmix: PlotModel = (input) => {
  const p = { k: 3, rounds: 0, n: 90, seed: 3, way: 0, ...input }, xs = hauls(p.n, p.seed), mix = once(`mix ${[p.k, p.rounds, p.n, p.seed, p.way]}`, () => em(xs, startMix(p.k, p.way), p.rounds)), on = emStep(xs, mix), sorted = [...mix].sort((a, b) => a.m - b.m)
  return { line: across(0, 11, (x) => mixAt(x, mix), 260), refs: sorted.map((b, i) => ({ label: `${i + 1}`, points: across(0, 11, (x) => b.w * bellAt(x, b.m, b.s), 220), near: b.m })), dots: xs.map((x): Pt => [x, 0.004]), out: { fit: loglik(xs, mix), gain: loglik(xs, on) - loglik(xs, mix), ...Object.fromEntries(sorted.flatMap((b, i) => [[`m${i + 1}`, b.m], [`w${i + 1}`, 100 * b.w], [`s${i + 1}`, b.s]])) } }
}
/** What a mixture of k bells costs: 0 AIC, 1 BIC, 2 only the misfit. */
const priced: PlotModel = (input) => {
  const p = { kind: 1, k: 1, n: 90, seed: 3, ...input }, xs = hauls(p.n, p.seed), all = once(`priced ${[p.n, p.seed]}`, () => Array.from({ length: 7 }, (_, i) => { const k = i + 1, fit = Math.max(...[0, 1, 2, 3].map((g) => { const dice = seeded(20 + g), start = g ? Array.from({ length: k }, () => ({ w: 1 / k, m: xs[Math.floor(dice() * xs.length)], s: 1 })) : startMix(k); return loglik(xs, em(xs, start, 300)) })); return { k, fit, count: 3 * k - 1 } })), cost = (q: { fit: number; count: number }) => -2 * q.fit + (p.kind === 0 ? 2 : p.kind === 1 ? Math.log(p.n) : 0) * q.count, now = all[p.k - 1]
  return { line: all.map((q): Pt => [q.k, cost(q)]), dot: [p.k, cost(now)], out: { cost: cost(now), fit: now.fit, count: now.count, k: p.k, least: Math.min(...all.map(cost)) } }
}
/** Everything where the learnt density is below the bar is called strange. Usual finds, and a few that don't belong. */
const rarity: PlotModel = (input) => {
  const p = { cut: 2, n: 200, odd: 8, seed: 5, ...input }, xs = hauls(p.n, p.seed), mix = once(`rarity ${[p.n, p.seed]}`, () => em(xs, startMix(3), 60)), dice = seeded(p.seed + 60), odd = Array.from({ length: p.odd }, (_, i) => [0.3, 3.4, 7, 10.6][i % 4] + 0.28 * bell(dice)), f = (x: number) => mixAt(x, mix), dens = xs.map(f).sort((a, b) => a - b), bar = dens[Math.min(p.n - 1, Math.floor((p.cut / 100) * p.n))]
  return { line: across(0, 11.5, f, 260), refs: [flat('the bar', 0, 11.5, bar, { near: 11.3, below: false })], dots: odd.map((x): Pt => [x, 0.004]), out: { found: odd.filter((x) => f(x) < bar).length, alarms: xs.filter((x) => f(x) < bar).length, bar, cut: p.cut } }
}
/** The guess for a chance after n looks with s hits: counting (kind 0), or with one hit and one miss added beforehand (kind 1). */
const adding: PlotModel = (input) => {
  const p = { s: 0, n: 5, kind: 1, extra: 1, ...input }, f = (n: number) => (100 * (Math.min(p.s, n) + p.extra)) / (n + 2 * p.extra), g = (n: number) => (100 * Math.min(p.s, n)) / n, line = Array.from({ length: 40 }, (_, i): Pt => [i + 1, p.kind ? f(i + 1) : g(i + 1)])
  return { line, dot: [p.n, p.kind ? f(p.n) : g(p.n)], out: { plain: g(p.n), plus: f(p.n), n: p.n, s: p.s } }
}
/** Draw the exam again from itself, 2,000 times: how the error scatters. */
const again: PlotModel = (input) => {
  const p = { n: 40, noise: 7, seed: 8, ...input }, q = once(`again ${[p.n, p.noise, p.seed]}`, () => { const dice = seeded(p.seed), e = Array.from({ length: p.n }, () => (p.noise * bell(dice)) ** 2), l = Array.from({ length: 2000 }, () => { let s = 0; for (let i = 0; i < p.n; i++) s += e[Math.floor(dice() * p.n)]; return Math.sqrt(s / p.n) }).sort((a, b) => a - b); return { l, now: Math.sqrt(mean(e)) } }), bins = Array(40).fill(0) as number[]
  q.l.forEach((v) => { const i = Math.floor((v - 2) / 0.25); if (i >= 0 && i < 40) bins[i]++ })
  return { line: bins.map((b, i): Pt => [2.125 + 0.25 * i, b / 20]), stems: true, out: { now: q.now, low: q.l[50], high: q.l[1949], wide: q.l[1949] - q.l[50], n: p.n } }
}

export const MACHINE_MODELS = { misses, guessline, offshare, lookalike, skewed, nearness, leaking, search, drifting, everyday, roc, prcurve, reliable, slide, passes, wiggly, learncurve, twofaults, shrinking, stopearly, seconddip, sure, surprise, saying, mess, majority, averaged, leftout, plated, morerounds, lonely, explained, rebuilt, howmany, bellmix, priced, rarity, adding, again }
