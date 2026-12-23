/* Live plots for the robotics unit on trust: looking up now and then, voting, common causes, limits, motors that fight, controllers that adapt. Metres, seconds, degrees unless said otherwise. */
import { bell } from './longrun'
import { seeded } from './filters'
import type { PlotModel, Pt } from './plotModels'

const flat = (label: string, a: number, b: number, y: number, more: { near?: number; below?: boolean } = {}) => ({ label, points: [[a, y], ...(more.near === undefined ? [] : [[more.near, y]]), [b, y]] as Pt[], ...more })
const across = (a: number, b: number, f: (x: number) => number, n = 200) => Array.from({ length: n + 1 }, (_, i): Pt => { const x = a + ((b - a) * i) / n; return [x, f(x)] })
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / (l.length || 1)

/* ---------- People who watch ---------- */
/** Somebody looks at the screen every so many minutes; a danger shows for `warn` minutes before it hits. How often does a look fall into that time? */
const glances: PlotModel = (input) => { const p = { every: 25, warn: 5, ...input }, f = (x: number) => (100 * Math.min(1, p.warn / Math.max(x, 0.01))); return { line: across(0, 60, f, 240), dot: [p.every, f(p.every)], out: { seen: f(p.every), missed: 100 - f(p.every) } } }
/** One person for n boats, each of which needs all of her attention for `share` percent of the time. How often do two need her at once? */
const onewatch: PlotModel = (input) => { const p = { n: 4, share: 10, ...input }, q = p.share / 100, f = (n: number) => 100 * (1 - (1 - q) ** n - n * q * (1 - q) ** (n - 1)); return { line: Array.from({ length: 12 }, (_, i): Pt => [i + 1, Math.max(0, f(i + 1))]), stems: true, dot: [p.n, Math.max(0, f(p.n))], out: { clash: Math.max(0, f(p.n)), idle: 100 * (1 - q) ** p.n, n: p.n } } }

/* ---------- Layers that share a boat ---------- */
/** Two motors, each with a controller of its own for the same speed (one 0), or one integrator that is shared out (one 1). At 10 s one controller gets a knock. show 0: left motor, 1: right, 2: both together. */
const tugofwar: PlotModel = (input) => {
  const p = { one: 0, show: 0, knock: 0.3, part: 0.5, ki: 6, ...input }, m = 55, d = 25, kp = 30, h = 0.05, r = 1.5, line: Pt[] = [], second: Pt[] = []
  let v = r, I1 = (d * r) / 2 / p.ki, I2 = I1, f1 = 0, f2 = 0
  for (let i = 0; i <= 60 / h; i++) {
    const t = i * h, e = r - v, e1 = e + (t >= 10 && t < 14 ? p.knock : 0)
    if (p.one) { const u = 2 * kp * e1 + 2 * p.ki * I1; f1 = p.part * u; f2 = (1 - p.part) * u; I1 += e1 * h } else { f1 = kp * e1 + p.ki * I1; f2 = kp * e + p.ki * I2; I1 += e1 * h; I2 += e * h }
    if (i % 5 === 0) { line.push([t, [f1, f2, f1 + f2][p.show]]); second.push([t, v]) }
    v += ((f1 + f2 - d * v) / m) * h
  }
  return { line, second, out: { left: f1, right: f2, both: f1 + f2, apart: Math.abs(f1 - f2), v } }
}
/** Two loops, two knobs. Each output listens to both knobs: k12 and k21 are the cross effects. cross 1 swaps the pairs. */
const pairing: PlotModel = (input) => {
  const p = { a: 0.4, b: 0.4, cross: 0, ...input }, den = 1 - p.a * p.b, lam = Math.abs(den) < 1e-6 ? 9999 : 1 / den, h = 0.05, kp = 0.6, ki = 0.8, T = 2
  let x1 = 0, x2 = 0, i1 = 0, i2 = 0, worst = 0, late = 0; const line: Pt[] = [], second: Pt[] = [], clip = (v: number) => Math.max(-9, Math.min(9, v))
  for (let i = 0; i <= 30 / h; i++) { const t = i * h, e1 = 1 - x1, e2 = 0 - x2, c1 = clip(kp * e1 + ki * i1), c2 = clip(kp * e2 + ki * i2), [u1, u2] = p.cross ? [c2, c1] : [c1, c2]; if (i % 4 === 0) { line.push([t, x1]); second.push([t, x2]) } worst = Math.max(worst, Math.abs(x2)); if (Math.abs(e1) > 0.05 || Math.abs(e2) > 0.05) late = t; i1 += e1 * h; i2 += e2 * h; x1 += ((u1 + p.a * u2 - x1) * h) / T; x2 += ((p.b * u1 + u2 - x2) * h) / T }
  return { line, second, refs: [flat('wanted', 0, 30, 1, { near: 24 })], out: { lam, worst, late: late > 29.5 ? 9999 : late } }
}
/** Several limits and a wish: which speed goes to the motors? how 0: the smallest wins, 1: the last one to speak wins, 2: their average. */
const smallest: PlotModel = (input) => {
  const p = { how: 0, t: 30, wish: 1.8, ...input }, wish = (t: number) => (t < 12 ? 1.2 : p.wish), battery = (t: number) => (t < 40 ? 2 : Math.max(0.8, 2 - 0.12 * (t - 40))), waves = (t: number) => (t < 18 ? 2 : t < 26 ? 2 - 0.13 * (t - 18) : t < 48 ? 0.96 : Math.min(2, 0.96 + 0.1 * (t - 48))), all = (t: number) => [wish(t), battery(t), waves(t)], f = (t: number) => (p.how === 0 ? Math.min(...all(t)) : p.how === 1 ? all(t)[Math.floor(t / 2) % 3] : mean(all(t)))
  let over = 0; for (let t = 0; t <= 60; t += 0.5) over = Math.max(over, f(t) - Math.min(battery(t), waves(t)))
  return { line: across(0, 60, f, 240), refs: [{ label: 'wish', points: across(0, 60, wish), near: 6 }, { label: 'battery', points: across(0, 60, battery), near: 34 }, { label: 'waves', points: across(0, 60, waves), near: 36, below: true }], dot: [p.t, f(p.t)], out: { over, now: f(p.t), rule: 1 + all(p.t).indexOf(Math.min(...all(p.t))) } }
}

/** Speed control with a measurement that comes `lag` seconds late. pred 1: a copy of the boat in the computer tells what the late sensor will say (Smith predictor); guess: how well it knows the delay. At 25 s a headwind takes 0.3 m/s. */
const smith: PlotModel = (input) => {
  const p = { pred: 0, lag: 1.5, kp: 1.5, guess: 1, ...input }, h = 0.05, T = 2.2, Ti = 2.2, n = Math.round(p.lag / h), m = Math.round((p.lag * p.guess) / h), line: Pt[] = [], ys: number[] = [], ms: number[] = []; let y = 0, x = 0, I = 0, over = 0, late = 0, dip = 0
  for (let i = 0; i <= 50 / h; i++) { const t = i * h; ys.push(y); ms.push(x); const seen = ys[Math.max(0, i - n)], e = 1 - (p.pred ? x + seen - ms[Math.max(0, i - m)] : seen), u = p.kp * e + I; if (i % 5 === 0) line.push([t, Math.max(-1, Math.min(3, y))]); if (t < 25) { over = Math.max(over, y - 1); if (Math.abs(y - 1) > 0.05) late = t } else dip = Math.max(dip, 1 - y); I += (p.kp / Ti) * e * h; y = Math.max(-20, Math.min(20, y + ((u - (t >= 25 ? 0.3 : 0) - y) * h) / T)); x = Math.max(-20, Math.min(20, x + ((u - x) * h) / T)) }
  return { line, refs: [flat('wanted', 0, 50, 1, { near: 44 })], out: { over: 100 * over, late: late > 24.5 ? 9999 : late, dip } }
}
/** Which speed gets her furthest per watt-hour? Nobody tells her: she wiggles the speed a little and feels whether it got better. At 600 s a current of `stream` m/s starts against her. */
const seeker: PlotModel = (input) => {
  const p = { amp: 0.1, period: 40, gain: 1, stream: 0.3, start: 1.4, ...input }, far = (v: number, c: number) => (3600 * (v - c)) / (15 + 50 * v * v), best = (c: number) => (c + Math.sqrt(c * c + 0.3)), h = 0.5, dice = seeded(9), line: Pt[] = [], w = (2 * Math.PI) / p.period; let r = p.start, v = r, slow = far(v, 0), away = 0, n = 0, lost = 0, there = 9999
  for (let i = 0; i <= 1800 / h; i++) { const t = i * h, c = t < 600 ? 0 : p.stream, s = Math.sin(w * t); v += ((r + p.amp * s - v) * h) / 2.2; const J = far(v, c) + 4 * bell(dice); slow += ((J - slow) * h) / p.period; r = Math.max(0.3, Math.min(2, r + 0.0015 * p.gain * (J - slow) * s * h)); if (i % 8 === 0) line.push([t, r + p.amp * s]); if (there === 9999 && t > 600 && Math.abs(r - best(c)) < 0.05) there = t - 600; if (t > 1200) { away += Math.abs(r - best(c)); lost += 1 - far(v, c) / far(best(c), c); n++ } }
  return { line, refs: [{ label: 'best speed', points: [[0, best(0)], [600, best(0)], [600, best(p.stream)], [1300, best(p.stream)], [1800, best(p.stream)]] as Pt[], near: 1300, below: true }], out: { away: away / n, lost: (100 * lost) / n, end: r, best: best(p.stream), there } }
}

/* ---------- Faults ---------- */
/** Three sensors for one number. One of them jumps, sticks or drifts from 20 s on; twin 1: the second does the same (one cause for both). how 0 only the first, 1 the average, 2 the middle one, 3 average of those that agree. */
const trio: PlotModel = (input) => {
  const p = { how: 1, kind: 0, twin: 0, ...input }, truth = (t: number) => 4 + 1.2 * Math.sin(t / 7), spoil = (v: number, t: number) => (t < 20 ? v : p.kind === 0 ? v + 5 : p.kind === 1 ? truth(20) : v + 0.12 * (t - 20)), dice = seeded(3), rows: Pt[][] = [[], [], []], line: Pt[] = []; let bad = 0, n = 0
  for (let t = 0; t <= 60; t++) { const raw = [0, 1, 2].map(() => truth(t) + 0.12 * bell(dice)), s = raw.map((v, i) => (i === 0 || (p.twin && i === 1) ? spoil(v, t) : v)), mid = [...s].sort((a, b) => a - b)[1], near = s.filter((v) => Math.abs(v - mid) < 0.8), out = [s[0], mean(s), mid, mean(near)][p.how]; s.forEach((v, i) => rows[i].push([t, v])); line.push([t, out]); if (t >= 20) { bad = Math.max(bad, Math.abs(out - truth(t))); n++ } }
  return { line, refs: rows.map((r, i) => ({ label: ['A', 'B', 'C'][i], points: r, near: [30, 45, 54][i], below: i === 2 })), out: { bad, n } }
}
/** Chance that a set of sensors is wrong, if each fails in q percent of the trips. kind 0: one alone. 1: two out of three. 2: one of two is enough to stop. 3: both of two must agree to stop. */
const outvoted: PlotModel = (input) => { const p = { kind: 1, q: 10, ...input }, f = (x: number) => { const q = x / 100; return 100 * [q, 3 * q * q * (1 - q) + q ** 3, q * q, 1 - (1 - q) ** 2][p.kind] }; return { line: across(0, 100, f), refs: [{ label: 'one alone', points: [[0, 0], [70, 70], [100, 100]] as Pt[], near: 70 }], dot: [p.q, f(p.q)], out: { wrong: f(p.q), times: f(p.q) > 0 ? p.q / f(p.q) : 9999 } } }
/** Two of the same part, each failing in q of 10,000 trips. beta: percent of the failures that come from one shared cause. */
const bothfail: PlotModel = (input) => { const p = { q: 100, beta: 5, ...input }, q = p.q / 1e4, f = (b: number) => 1e4 * ((b / 100) * q + (((1 - b / 100) * q) ** 2)); return { line: across(0, 20, f), refs: [flat('no shared cause', 0, 20, 1e4 * q * q, { near: 12, below: false })], dot: [p.beta, f(p.beta)], out: { both: f(p.beta), alone: 1e4 * q * q, times: f(p.beta) / (1e4 * q * q), one: p.q } } }
/** Measured minus expected. From 30 s on something is wrong: kind 0 a jump, 1 a slow drift. Alarm after `need` values in a row beyond the limit. */
const offbeat: PlotModel = (input) => {
  const p = { kind: 0, size: 3, limit: 2, need: 1, ...input }, run = (T: number, from: number, seed: number) => { const dice = seeded(seed), l: Pt[] = []; let row = 0, first = -1, n = 0; for (let t = 0; t <= T; t++) { const v = bell(dice) + (t < from ? 0 : p.kind ? 0.06 * p.size * (t - from) : p.size); if (l.length < 91) l.push([t, v]); row = Math.abs(v) > p.limit ? row + 1 : 0; if (row === p.need) { if (t < from) n++; else if (first < 0) first = t } } return { l, first, n } }
  const own = run(90, 30, 4); let late = 0, caught = 0; for (let i = 0; i < 60; i++) { const q = run(90, 30, 100 + i); if (q.first >= 0) { caught++; late += q.first - 30 } }
  return { line: own.l, refs: [flat('limit', 0, 90, p.limit, { near: 8 }), flat('limit below', 0, 90, -p.limit, { near: 12, below: true })], out: { late: caught ? late / caught : 9999, caught: (100 * caught) / 60, hour: run(36000, 36001, 55).n / 10 } }
}
/** Battery left, and what the way home would cost from here, for a boat that sails away from the dock at 1.5 m/s. stream: against her on the way back. */
const homeward: PlotModel = (input) => {
  const p = { cap: 400, stream: 0.3, watts: 130, spare: 20, t: 40, ...input }, out = 1.5 + p.stream, back = 1.5 - p.stream, left = (t: number) => p.cap - (p.watts * t) / 60, need = (t: number) => (p.watts * ((t * out) / back)) / 60 + (p.cap * p.spare) / 100, turn = (p.cap * (1 - p.spare / 100) * 60) / (p.watts * (1 + out / back))
  return { line: across(0, 180, (t) => Math.max(0, left(t))), refs: [{ label: 'needed to get home', points: across(0, 180, need), near: 125 }], dot: [p.t, Math.max(0, left(p.t))], out: { turn, far: (turn * 60 * out) / 1000, left: (100 * left(p.t)) / p.cap, ok: left(p.t) >= need(p.t) ? 1 : 0 } }
}

/* ---------- A boat that adapts ---------- */
/** The push she gives per unit is unknown (true: `real` times what was planned). The MIT rule moves one gain until she follows the wanted answer. The motor answers with a short lag. */
const mitrule: PlotModel = (input) => {
  const p = { gamma: 0.5, real: 0.5, T: 100, ...input }, h = 0.02, a = 0.5; let y = 0, ym = 0, th = 1, f = 0; const line: Pt[] = [], ref: Pt[] = [], second: Pt[] = []; let late = 0, big = 0
  for (let i = 0; i <= p.T / h; i++) { const t = i * h, r = Math.floor(t / 10) % 2 ? 0.5 : 1.5, u = th * r; if (i % 10 === 0) { line.push([t, y]); ref.push([t, ym]); second.push([t, th]) } const e = y - ym; if (t > p.T - 20) late = Math.max(late, Math.abs(e)); big = Math.max(big, Math.abs(y)); th = Math.max(-20, Math.min(20, th - p.gamma * e * ym * h)); f += ((u - f) * h) / 0.6; y = Math.max(-20, Math.min(20, y + (-a * y + a * p.real * f) * h)); ym += (-a * ym + a * r) * h }
  return { line, second, refs: [{ label: 'wanted', points: ref, near: 5 }], out: { gain: th, late, big, best: 1 / p.real } }
}
/** Speed for a push: a number learnt from every tick, which forgets old ticks by `keep`. At tick 100 weed grows on the hull and the true number drops. */
const learnon: PlotModel = (input) => {
  const p = { keep: 0.95, noise: 0.15, ...input }, dice = seeded(6), line: Pt[] = [], truth = (t: number) => (t < 100 ? 1 : 0.7); let S = 0.02, b = 0.02; const late: number[] = []; let there = 9999
  for (let t = 0; t <= 240; t++) { const u = 1.2 + 0.5 * Math.sin(t / 5) + 0.3 * Math.sin(t / 2.3), y = truth(t) * u + p.noise * bell(dice); S = p.keep * S + u * u; b = p.keep * b + u * y; const est = b / S; line.push([t, est]); if (t > 45 && t < 100) late.push(est - 1); if (t > 100 && est < 0.75 && there === 9999) there = t - 100 }
  return { line, refs: [{ label: 'true', points: across(0, 240, truth, 240), near: 200, below: true }], out: { shaky: Math.sqrt(mean(late.map((v) => v * v))), there, end: line.at(-1)![1] } }
}
/** Two numbers of a boat, a (how much of her speed she keeps) and b (what the motor adds), learnt while she sails. how 0: the push never changes; 1: only her own controller moves the motor, and only gusts move her; 2: the push is shaken now and then. */
const shaken: PlotModel = (input) => {
  const p = { how: 0, shake: 0.5, ...input }, dice = seeded(12), a = 0.9, b = 0.3, line: Pt[] = [], second: Pt[] = []; let v = 1.5, th = [0.5, 0.5], P = [[100, 0], [0, 100]]
  for (let t = 0; t <= 200; t++) {
    const u = p.how === 0 ? 0.5 : p.how === 2 ? 0.5 + p.shake * (Math.floor(t / 7) % 2 ? 1 : -1) * (Math.floor(t / 19) % 2 ? 1 : 0.5) : 0.5 - 0.8 * (v - 1.5), next = a * v + b * u + 0.02 * bell(dice)
    const x = p.how === 1 ? [v - 1.5, u - 0.5] : [v, u], y = p.how === 1 ? next - 1.5 : next, Px = [P[0][0] * x[0] + P[0][1] * x[1], P[1][0] * x[0] + P[1][1] * x[1]], s = 0.98 + x[0] * Px[0] + x[1] * Px[1], K = [Px[0] / s, Px[1] / s], e = y - th[0] * x[0] - th[1] * x[1]
    th = [th[0] + K[0] * e, th[1] + K[1] * e]; P = P.map((r, i) => r.map((q, j) => Math.min(1e6, (q - K[i] * Px[j]) / 0.98))); line.push([t, th[0]]); second.push([t, th[1]]); v = next
  }
  return { line, second, refs: [flat('true', 0, 200, a, { near: 150 })], out: { a: th[0], b: th[1], off: Math.max(Math.abs(th[0] - a), Math.abs(th[1] - b)) } }
}
/** Two senses point to places `gap` degrees apart. One source or two? s1, s2: how blurred they are, wide: how spread the things out there are, prior: percent that it's one. */
const onecause: PlotModel = (input) => {
  const p = { gap: 10, s1: 2, s2: 8, wide: 40, prior: 50, ...input }, one = (g: number) => { const A = p.s1 ** 2, B = p.s2 ** 2, W = p.wide ** 2, x1 = g / 2, x2 = -g / 2, v = A * B + A * W + B * W, same = Math.exp(-0.5 * ((x1 - x2) ** 2 * W + x1 * x1 * B + x2 * x2 * A) / v) / Math.sqrt(v), two = Math.exp(-0.5 * ((x1 * x1) / (A + W) + (x2 * x2) / (B + W))) / Math.sqrt((A + W) * (B + W)), q = p.prior / 100; return (100 * q * same) / (q * same + (1 - q) * two) }
  const w = 1 / p.s1 ** 2 / (1 / p.s1 ** 2 + 1 / p.s2 ** 2), pull = (g: number) => (one(g) / 100) * w * g
  return { line: across(0, 60, one), second: across(0, 60, pull), dot: [p.gap, one(p.gap)], out: { one: one(p.gap), pull: pull(p.gap), weight: 100 * w } }
}
export const TRUST_MODELS = { glances, onewatch, tugofwar, pairing, smallest, smith, seeker, trio, outvoted, bothfail, offbeat, homeward, mitrule, learnon, shaken, onecause } satisfies Record<string, PlotModel>
