/* Live plots for the robotics unit on localisation and maps. */
import { phi, Phi } from './curves'
import type { PlotModel, Pt } from './plotModels'
import { causeAt } from './where'

const flat = (label: string, a: number, b: number, y: number) => ({ label, points: [[a, y], [b, y]] as Pt[] })
const across = (a: number, b: number, f: (x: number) => number, n = 200) => Array.from({ length: n + 1 }, (_, i): Pt => { const x = a + ((b - a) * i) / n; return [x, f(x)] })
const chance = (l: number) => 1 / (1 + Math.exp(-l))
const odds = (p: number) => Math.log(p / (1 - p))

/** Guesses thrown over a harbour at random: how likely is it that at least one lands near the boat? water: m². near: metres around the boat. turn: degrees to either side. */
const enough: PlotModel = (input) => {
  const p = { n: 500, water: 2500, near: 2, turn: 15, most: 5000, ...input }
  const a = Math.min(1, ((Math.PI * p.near ** 2) / p.water) * (p.turn / 180)), hit = (n: number) => 100 * (1 - (1 - a) ** n)
  return { line: across(0, p.most, hit), refs: [flat('95%', 0, p.most, 95)], dot: [p.n, hit(p.n)], out: { hit: hit(p.n), one: 100 * a, need: Math.ceil(Math.log(0.05) / Math.log(1 - a)), n: p.n } }
}
/** Was this reading an early echo off something that isn't on the map? d: the wall. wide: spread of what the belief expects. people: share of early echoes, %. drop: readings are left out above this chance, %. */
const early: PlotModel = (input) => {
  const p = { d: 12, max: 20, sd: 0.3, wide: 0, people: 30, len: 6, drop: 50, ...input }, s = { hit: 100 - p.people - 5, short: p.people, max: 0.001, rand: 5, sd: p.sd, len: p.len }
  // What the wall may be away, weighed by the belief.
  const walls = p.wide ? Array.from({ length: 25 }, (_, i) => ({ d: p.d + p.wide * (-2.4 + 0.2 * i), w: phi(-2.4 + 0.2 * i) * 0.2 })).filter((q) => q.d > 0.5 && q.d < p.max) : [{ d: p.d, w: 1 }]
  const of = (z: number) => { let [e, all] = [0, 0]; for (const q of walls) { const c = causeAt(z, q.d, p.max, s).parts; e += q.w * c[1]; all += q.w * (c[0] + c[1] + c[3]) } return all > 0 ? (100 * e) / all : 0 }
  const line = across(0.05, p.max - 0.05, of, 400), step = 0.02
  let [e, ed, g, gd] = [0, 0, 0, 0]
  for (let z = step / 2; z < p.max; z += step) { const c = causeAt(z, p.d, p.max, s).parts, out = of(z) > p.drop; e += c[1]; g += c[0]; if (out) { ed += c[1]; gd += c[0] } }
  return { line, refs: [flat('left out above', 0, p.max, p.drop), { label: 'wall', points: [[p.d, 0], [p.d, 100]] }], out: { people: (100 * ed) / e, wall: (100 * gd) / g, drop: p.drop } }
}
/** Is the thing on the provisional list really there? Two candidates: a real one, seen in most looks, and a ghost, seen once. see, false: percent. */
const REAL = [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0], GHOST = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]
const listed: PlotModel = (input) => {
  const p = { see: 80, wrong: 20, yes: 99, no: 5, ...input }, up = Math.log(p.see / p.wrong), down = Math.log((100 - p.see) / (100 - p.wrong))
  const run = (l: number[]) => { let v = 0; return [[0, 0], ...l.map((s, i): Pt => { v += s ? up : down; return [i + 1, v] })] as Pt[] }
  const [a, b] = [run(REAL), run(GHOST)], [hi, lo] = [odds(p.yes / 100), odds(p.no / 100)], first = (l: Pt[], ok: (v: number) => boolean) => l.find((q) => ok(q[1]))?.[0] ?? Infinity
  return { line: a, refs: [{ label: 'ghost', points: b.slice(0, 1 + Math.max(4, b.findIndex((q) => q[1] <= lo))) }, flat('onto the chart', 0, 12, hi), flat('dropped', 0, 12, lo)], out: { up, down, on: first(a, (v) => v >= hi), off: first(b, (v) => v <= lo), ghost: first(b, (v) => v >= hi) < first(b, (v) => v <= lo) ? 1 : 0, lost: first(a, (v) => v <= lo) < first(a, (v) => v >= hi) ? 1 : 0 } }
}
/** What does it cost to name a place? The belief: a sharp heap at a, a broad one behind it. kind: 0 hit or miss, 1 distance, 2 distance squared, 3 too far costs `k` times. */
const lossy: PlotModel = (input) => {
  const p = { say: 10, kind: 1, k: 5, a: 10, sa: 1, b: 22, sb: 5, w: 45, ...input }, xs = Array.from({ length: 401 }, (_, i) => i * 0.1)
  const bel = (x: number) => ((p.w / 100) * phi((x - p.a) / p.sa)) / p.sa + ((1 - p.w / 100) * phi((x - p.b) / p.sb)) / p.sb
  const total = xs.reduce((s, x) => s + bel(x), 0), loss = (d: number, x: number) => (p.kind === 0 ? (Math.abs(d - x) > 1 ? 1 : 0) : p.kind === 1 ? Math.abs(d - x) : p.kind === 2 ? (d - x) ** 2 : d > x ? p.k * (d - x) : x - d)
  const cost = (d: number) => xs.reduce((s, x) => s + bel(x) * loss(d, x), 0) / total
  const line = xs.filter((_, i) => i % 5 === 0).map((d): Pt => [d, cost(d)]), best = line.reduce((m, q) => (q[1] < m[1] ? q : m)), high = Math.max(...line.map((q) => q[1]))
  // Everything is drawn on a scale from 0 to 100: the cost by its own largest value, the belief by its peak.
  const peak = Math.max(...xs.map(bel))
  return { line: line.map(([d, c]): Pt => [d, (100 * c) / high]), second: xs.map((x): Pt => [x, (100 * bel(x)) / peak]), dot: [p.say, (100 * cost(p.say)) / high], out: { cost: cost(p.say), best: best[0], extra: 100 * (cost(p.say) / best[1] - 1), say: p.say, kind: p.kind } }
}
/** Take the short way through, go round, or look first? x: belief that the short way is open, %. open, shut: what the short way pays if it is, and if it isn't. round: what the long way pays. sharp: how often a look is right, %. */
const peek: PlotModel = (input) => {
  const p = { b: 60, open: 100, shut: -100, round: 30, sharp: 90, cost: 5, ...input }, q = p.sharp / 100
  const act = (b: number) => Math.max(b * p.open + (1 - b) * p.shut, p.round)
  const look = (b: number) => { const yes = b * q + (1 - b) * (1 - q), no = 1 - yes; return -p.cost + (yes > 0 ? yes * act((b * q) / yes) : 0) + (no > 0 ? no * act((b * (1 - q)) / no) : 0) }
  const b = p.b / 100, pays = across(0, 1, (x) => look(x) - act(x), 1000).filter((v) => v[1] > 1e-9)
  return { line: across(0, 100, (x) => look(x / 100)), refs: [{ label: 'without looking', points: across(0, 100, (x) => act(x / 100)) }], dot: [p.b, Math.max(act(b), look(b))], out: { act: act(b), look: look(b), gain: look(b) - act(b), from: pays.length ? 100 * pays[0][0] : Infinity, to: pays.length ? 100 * pays.at(-1)![0] : -Infinity, b: p.b } }
}
/** A boat in a world of boxes. Every tick she drives a bit; the belief moves by whole boxes. how: 0 to the nearest box, 1 by chance, so that it's right on average. */
const boxes: PlotModel = (input) => {
  const p = { cell: 1, v: 0.1, tick: 1, how: 0, T: 60, ...input }, ticks = Math.round(p.T / p.tick), way = p.v * p.tick, whole = Math.floor(way / p.cell + 1e-9), rest = way / p.cell - whole
  const mean = p.how ? way : Math.round(way / p.cell + 1e-9) * p.cell, sd = p.how ? p.cell * Math.sqrt(rest * (1 - rest)) : 0
  const at = (k: number): Pt => [k * p.tick, k * mean], band = (s: number) => Array.from({ length: ticks + 1 }, (_, k): Pt => [k * p.tick, k * mean + s * sd * Math.sqrt(k)])
  return { line: Array.from({ length: ticks + 1 }, (_, k) => at(k)), refs: [{ label: 'the boat', points: [[0, 0], [p.T, p.v * p.T]] }, ...(sd > 1e-9 ? [{ label: '', points: band(1) }, { label: '', points: band(-1) }] : [])], out: { behind: Math.abs(p.v * p.T - ticks * mean), sd: sd * Math.sqrt(ticks), boxes: p.T * 0 + Math.round(3600 / p.cell ** 2), way } }
}
/** A glass wall: the sonar hears it, the laser goes through. sonar, laser: chance of land after one sweep, %. */
const glass: PlotModel = (input) => {
  const p = { k: 5, sonar: 65, laser: 25, N: 12, ...input }, [u, d] = [odds(p.sonar / 100), odds(p.laser / 100)], sum = (k: number) => 100 * chance(k * (u + d)), worst = (k: number) => 100 * Math.max(chance(k * u), chance(k * d))
  const run = (f: (k: number) => number) => Array.from({ length: p.N + 1 }, (_, k): Pt => [k, f(k)])
  return { line: run(sum), refs: [{ label: 'the worst counts', points: run(worst) }], dots: [[p.k, sum(p.k)], [p.k, worst(p.k)]], out: { sum: sum(p.k), worst: worst(p.k), k: p.k } }
}
/** Another boat in a row of squares. slow, mid, fast: how likely she goes one, two or three squares a tick (only their proportions count). */
const crossing: PlotModel = (input) => {
  const p = { k: 0, slow: 20, mid: 60, fast: 20, at: 3, me: 13, blur: 10, ...input }, t = p.slow + p.mid + p.fast, n = 24
  // Each speed keeps its own row of squares: that's what tells this map from an ordinary one.
  const rows = [p.slow, p.mid, p.fast].map((w, i) => ({ v: i + 1, row: Array.from({ length: n }, (_, c) => (c === p.at ? w / t : 0)) }))
  for (let i = 0; i < p.k; i++) for (const r of rows) { const next = r.row.map(() => 0); r.row.forEach((q, c) => { for (const [d, w] of [[r.v, 1 - p.blur / 100], [r.v - 1, p.blur / 200], [r.v + 1, p.blur / 200]]) if (c + d < n) next[c + d] += q * w }); r.row = next }
  const all = Array.from({ length: n }, (_, c) => 100 * rows.reduce((s, r) => s + r.row[c], 0))
  return { line: all.map((v, c): Pt => [c, v]), stems: true, refs: [{ label: 'my way', points: [[p.me, 0], [p.me, 100]] }], out: { here: all[p.me], top: Math.max(...all), k: p.k } }
}
/** What a single beam says about the squares along it. z: the reading. x: the square asked about. hit, free: percent. thick: how deep the echo counts as land, m. */
const onebeam: PlotModel = (input) => {
  const p = { z: 12, x: 6, hit: 70, free: 35, before: 50, thick: 1, max: 20, ...input }
  const says = (x: number) => (p.z < p.max && Math.abs(x - p.z) <= p.thick / 2 ? p.hit : x < p.z ? p.free : 50), after = (x: number) => 100 * chance(odds(p.before / 100) + odds(says(x) / 100))
  return { line: across(0, p.max, after, 800), refs: [flat('before', 0, p.max, p.before)], dot: [p.x, after(p.x)], out: { after: after(p.x), says: says(p.x), x: p.x, z: p.z } }
}
/** How loud a sweep shouts: how much less likely a place looks that is off by `off` metres in every beam. told: the believed spread. power: percent. */
const shout: PlotModel = (input) => {
  const p = { n: 30, off: 0.3, told: 0.2, power: 100, most: 360, ...input }, each = ((p.power / 100) * 0.5 * (p.off / p.told) ** 2) / Math.LN10
  return { line: across(0, p.most, (n) => n * each), dot: [p.n, p.n * each], out: { zeros: p.n * each, times: 10 ** Math.min(12, p.n * each), each: 10 ** each, n: p.n, power: p.power } }
}
/** Two averages of how well the sweeps fit. One bad sweep in round 6; in round 16 somebody carries the boat off. slow, fast: weight of the newest sweep, %. */
const moods: PlotModel = (input) => {
  const p = { slow: 5, fast: 40, good: 0.5, bad: 0.2, N: 30, ...input }
  let [s, f] = [p.good, p.good]
  const rows = Array.from({ length: p.N + 1 }, (_, i) => { const fit = i === 6 || i >= 16 ? p.bad : p.good; s += (p.slow / 100) * (fit - s); f += (p.fast / 100) * (fit - f); return { i, s, f, add: 100 * Math.max(0, 1 - f / s) } })
  return { line: rows.map((r): Pt => [r.i, r.f]), refs: [{ label: 'usually', points: rows.map((r): Pt => [r.i, r.s]) }], second: rows.map((r): Pt => [r.i, r.add]), out: { blip: Math.max(...rows.slice(6, 16).map((r) => r.add)), soon: rows[18].add, long: rows[p.N].add, most: Math.max(...rows.slice(16).map((r) => r.add)) } }
}
/** Chance that a boat with spread `sd` gets through a gap `wide` metres across, aiming at its middle but off by `off`. */
const mouth: PlotModel = (input) => {
  const p = { sd: 1.5, wide: 4, off: 0, ...input }, hit = (s: number) => 100 * (Phi((p.wide / 2 - p.off) / s) - Phi((-p.wide / 2 - p.off) / s))
  return { line: across(0.1, 5, hit), dot: [p.sd, hit(p.sd)], out: { hit: hit(p.sd), sd: p.sd, wide: p.wide } }
}

export const MAP_MODELS = { enough, early, listed, lossy, peek, boxes, glass, crossing, onebeam, shout, moods, mouth }
