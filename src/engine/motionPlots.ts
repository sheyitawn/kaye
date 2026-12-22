/* Plots for unit 5: how things move, and how far a simple model of them can be trusted. */

import { FLOWS, HULL_DRAG, cruise, drag, follow, rk4, stepNumbers, type Vec2 } from './motion'
import { normals } from './signals'
import type { PlotModel, PlotResult, Pt } from './plotModels'

const TAU = 2 * Math.PI
const row = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i))
const flat = (label: string, from: number, to: number, y: number) => ({ label, points: [[from, y], [to, y]] as Pt[] })

/** The computer's way of moving a state on: hold the slope for h seconds, then look again. kind 0: a rolling boat, 1: a boat that slows down. */
export const euler: PlotModel = (input) => {
  const p = { kind: 0, h: 0.1, P: 2, z: 0, tau: 2, T: 10, ...input }
  const w = TAU / p.P
  const wd = w * Math.sqrt(1 - p.z * p.z)
  const exact = (t: number) => (p.kind ? Math.exp(-t / p.tau) : Math.exp(-p.z * w * t) * (Math.cos(wd * t) + ((p.z * w) / wd) * Math.sin(wd * t)))
  let x = 1
  let v = 0
  const dots: Pt[] = []
  let off = 0
  for (let k = 0; k * p.h <= p.T + 1e-9; k++) {
    const t = k * p.h
    dots.push([t, x])
    off = Math.max(off, Math.abs(x - exact(t)))
    if (p.kind) x += (p.h * -x) / p.tau
    else {
      const a = -w * w * x - 2 * p.z * w * v
      ;[x, v] = [x + p.h * v, v + p.h * a]
    }
  }
  return {
    line: dots,
    dots: dots.length <= 60 ? dots : undefined,
    refs: [{ label: '', points: row(301, (i) => [(i / 300) * p.T, exact((i / 300) * p.T)]) }],
    out: { off, steps: dots.length - 1, keep: 1 - p.h / p.tau },
  }
}

/** A 60 kg boat whose thrust jumps from F0 to F newtons. kind 1: the straight-line model, right only near the speed that F0 gives (or near `at`). */
export const surge: PlotModel = (input) => {
  const p = { kind: 0, F0: 0, F: 20, at: -1, T: 20, tj: 1, ...input }
  const v0 = cruise(p.F0)
  const ve = p.at >= 0 ? p.at : v0
  const slope = HULL_DRAG.c1 + 2 * HULL_DRAG.c2 * Math.abs(ve)
  const pull = (v: number) => (p.kind ? drag(ve) + slope * (v - ve) : drag(v))
  const n = 800
  const dt = p.T / n
  let v = v0
  const line: Pt[] = []
  for (let k = 0; k <= n; k++) {
    const t = k * dt
    line.push([t, v])
    ;[v] = rk4(([s]) => [((t >= p.tj ? p.F : p.F0) - pull(s)) / HULL_DRAG.m], [v], dt)
  }
  const top = p.kind ? ve + (p.F - drag(ve)) / slope : cruise(p.F)
  const at63 = line.find((q) => q[0] >= p.tj && Math.abs(q[1] - v0) >= 0.632 * Math.abs(top - v0))
  return { line, out: { top, tau: at63 ? at63[0] - p.tj : NaN, slope, linTau: HULL_DRAG.m / slope } }
}

/** What the log of that boat says after full thrust F from rest (dots), and a first-order model you tune by hand. */
export const fit: PlotModel = (input) => {
  const p = { K: 0.03, tau: 5, F: 20, noise: 0.02, T: 12, seed: 7, ...input }
  const e = normals(80, p.seed)
  let v = 0
  const dots: Pt[] = []
  const steps = 50
  for (let k = 0; k <= p.T / 0.4 + 1e-9; k++) {
    dots.push([k * 0.4, v + (k ? p.noise * e[k] : 0)])
    for (let i = 0; i < steps; i++) [v] = rk4(([s]) => [(p.F - drag(s)) / HULL_DRAG.m], [v], 0.4 / steps)
  }
  const model = (t: number) => p.K * p.F * (1 - Math.exp(-t / p.tau))
  const rms = Math.sqrt(dots.reduce((s, d) => s + (d[1] - model(d[0])) ** 2, 0) / dots.length)
  return { line: row(201, (i) => [(i / 200) * p.T, model((i / 200) * p.T)]), dots, out: { off: rms * 100, top: p.K * p.F } }
}

/** Step response of a second-order system: natural period P, damping ratio z, gain K. */
export const second: PlotModel = (input) => {
  const p = { P: 4, z: 0.3, K: 1, T: 20, ...input }
  const w = TAU / p.P
  const n = 1600
  let s: Vec2 = [0, 0]
  const line: Pt[] = []
  for (let k = 0; k <= n; k++) {
    line.push([(k / n) * p.T, s[0]])
    s = rk4(([x, v]) => [v, w * w * (p.K - x) - 2 * p.z * w * v] as Vec2, s, p.T / n)
  }
  const o = stepNumbers(line, p.K)
  return { line, refs: [flat('final value', 0, p.T, p.K)], out: { ...o, swing: p.z < 1 ? p.P / Math.sqrt(1 - p.z * p.z) : NaN } }
}

/** Gain and lag of a second-order system shaken at frequency f. */
export function shaken(f: number, P: number, z: number): { gain: number; lag: number } {
  const r = f * P
  const re = 1 - r * r
  const im = 2 * z * r
  return { gain: 1 / Math.hypot(re, im), lag: (Math.atan2(im, re) * 180) / Math.PI }
}

/** A boat with roll period P rocked by waves of frequency f: the wave slope (dashed) and the roll. */
export const shake: PlotModel = (input) => {
  const p = { P: 1.6, z: 0.08, f: 0.3, T: 16, ...input }
  const w = TAU / p.P
  const n = 2400
  let s: Vec2 = [0, 0]
  const line: Pt[] = []
  const wave = (t: number) => Math.sin(TAU * p.f * t)
  const dt = p.T / n
  for (let k = 0; k <= n; k++) {
    const t = k * dt
    if (k % 3 === 0) line.push([t, s[0]])
    s = rk4(([x, v]) => [v, w * w * (wave(t + dt / 2) - x) - 2 * p.z * w * v] as Vec2, s, dt)
  }
  const { gain, lag } = shaken(p.f, p.P, p.z)
  return { line, refs: [{ label: '', points: row(401, (i) => [(i / 400) * p.T, wave((i / 400) * p.T)]) }], out: { gain, lag, late: lag / 360 / p.f } }
}

/** The same boat's gain against wave frequency; the second panel is the lag in degrees. */
export const peak: PlotModel = (input) => {
  const p = { P: 1.6, z: 0.08, f: 0.3, max: 1.5, ...input }
  const pts = row(401, (i) => (i / 400) * p.max)
  const here = shaken(p.f, p.P, p.z)
  return {
    line: pts.map((f) => [f, shaken(f, p.P, p.z).gain]),
    second: pts.map((f) => [f, shaken(f, p.P, p.z).lag]),
    refs: [flat('as big as the wave', 0, p.max, 1)],
    dot: [p.f, here.gain],
    out: { ...here, top: Math.max(...pts.map((f) => shaken(f, p.P, p.z).gain)) },
  }
}

/** A thruster that needs `fast` seconds to build its push, on a boat that needs `slow` seconds to gain speed. kind 1 leaves the thruster out. */
export const twoLags: PlotModel = (input) => {
  const p = { fast: 0.3, slow: 3, kind: 0, T: 15, ...input }
  const simple = (t: number) => 1 - Math.exp(-t / p.slow)
  const full = (t: number) => (Math.abs(p.fast - p.slow) < 1e-6 ? 1 - (1 + t / p.slow) * Math.exp(-t / p.slow) : 1 - (p.slow * Math.exp(-t / p.slow) - p.fast * Math.exp(-t / p.fast)) / (p.slow - p.fast))
  const ts = row(601, (i) => (i / 600) * p.T)
  return { line: ts.map((t) => [t, p.kind || !p.fast ? simple(t) : full(t)]), out: { off: p.fast ? 100 * Math.max(...ts.map((t) => Math.abs(full(t) - simple(t)))) : 0, ratio: p.slow / p.fast } }
}

/** Two ways of dying out, added: `a` of a slow one, `b` of a fast one. */
export const modes: PlotModel = (input) => {
  const p = { slow: 6, fast: 0.8, a: 1, b: 1, T: 15, ...input }
  const s = (t: number) => p.a * Math.exp(-t / p.slow)
  const f = (t: number) => p.b * Math.exp(-t / p.fast)
  const ts = row(401, (i) => (i / 400) * p.T)
  return {
    line: ts.map((t) => [t, s(t) + f(t)]),
    refs: [
      { label: '', points: ts.map((t) => [t, s(t)]) },
      { label: '', points: ts.map((t) => [t, f(t)]) },
    ],
    out: { fastGone: 3.912 * p.fast, slowGone: 3.912 * p.slow },
  }
}

/** Hares, with lynxes in the second panel, over the years. `a`: how good a hunter a lynx is. */
export const prey: PlotModel = (input) => {
  const p = { a: 3.2, h0: 20, l0: 35, T: 70, ...input }
  const run = follow('lynx', [p.h0, p.l0], { a: p.a }, p.T, 2100)
  const tail = run.slice(run.length * 0.6)
  const h = tail.map((q) => q.x)
  return { line: run.map((q) => [q.t, q.x]), second: run.map((q) => [q.t, q.y]), out: { most: Math.max(...h), least: Math.min(...h) } }
}

/** Fish in a lagoon: they grow by r·x(1 − x/k), and h of them are caught a year. k = 100. */
export const fish: PlotModel = (input) => {
  const p = { r: 0.8, h: 10, x0: 100, T: 40, ...input }
  const n = 1200
  const dt = p.T / n
  let x = p.x0
  const line: Pt[] = []
  for (let k = 0; k <= n; k++) {
    line.push([k * dt, x])
    if (x > 0) [x] = rk4(([v]) => [p.r * v * (1 - v / 100) - p.h], [x], dt)
    if (x < 0) x = 0
  }
  const root = 0.25 - p.h / (100 * p.r)
  const tip = root >= 0 ? 100 * (0.5 - Math.sqrt(root)) : NaN
  return { line, refs: root >= 0 && p.h > 0 ? [flat('point of no return', 0, p.T, tip)] : [], out: { end: x, limit: 25 * p.r, tip: root >= 0 ? tip : 100, rest: root >= 0 ? 100 * (0.5 + Math.sqrt(root)) : 0 } }
}

/** Where a system can rest, against one setting. kind 0: fish against catch, kind 1: lean of a boat against GM in cm (BM 15 cm). */
export const fold: PlotModel = (input): PlotResult => {
  const p = { kind: 0, at: 10, r: 0.8, BM: 15, ...input }
  if (p.kind === 0) {
    const lim = 25 * p.r
    const up = (h: number, s: number) => 100 * (0.5 + s * Math.sqrt(Math.max(0, 0.25 - h / (100 * p.r))))
    const hs = row(201, (i) => (i / 200) * lim)
    const alive = p.at <= lim
    return { line: hs.map((h) => [h, up(h, 1)]), refs: [{ label: '', points: hs.map((h) => [h, up(h, -1)]) }], dot: [p.at, alive ? up(p.at, 1) : 0], out: { rest: alive ? up(p.at, 1) : 0, tip: alive ? up(p.at, -1) : 100, limit: lim } }
  }
  const lean = (gm: number) => (gm >= 0 ? 0 : (Math.atan(Math.sqrt((-2 * gm) / p.BM)) * 180) / Math.PI)
  const gms = row(201, (i) => -4 + (i / 200) * 8)
  return {
    line: gms.map((g) => [g, lean(g)]),
    refs: [
      { label: '', points: gms.filter((g) => g <= 0).map((g) => [g, 0]) },
    ],
    dot: [p.at, lean(p.at)],
    out: { lean: lean(p.at) },
  }
}

/** One tablet every `every` hours: what's in the blood. `half`: hours until half of it is gone. `first`: size of the first dose. */
export const doses: PlotModel = (input) => {
  const p = { every: 8, half: 6, first: 1, T: 72, ...input }
  const keep = 0.5 ** (p.every / p.half)
  const line: Pt[] = []
  let c = 0
  for (let k = 0; k * p.every < p.T; k++) {
    line.push([k * p.every, c])
    c += k ? 1 : p.first
    for (let i = 0; i <= 20; i++) line.push([(k + i / 20) * p.every, c * 0.5 ** ((i / 20) * (p.every / p.half))])
    c *= keep
  }
  const top = 1 / (1 - keep)
  return { line, refs: [flat('', 0, p.T, top), flat('', 0, p.T, top - 1)], out: { keep, top, low: top - 1 } }
}

/** x[k+1] = a·x[k] + b, from x0: the simplest rule that goes step by step. */
export const ladder: PlotModel = (input) => {
  const p = { a: 0.8, b: 0, x0: 1, n: 20, ...input }
  let x = p.x0
  const line: Pt[] = []
  for (let k = 0; k <= p.n; k++) {
    line.push([k, x])
    x = p.a * x + p.b
  }
  return { line, stems: true, out: { end: line[p.n][1], rest: p.a === 1 ? NaN : p.b / (1 - p.a), tau: Math.abs(p.a) < 1 && p.a !== 0 ? -1 / Math.log(Math.abs(p.a)) : NaN } }
}

/** Roll of a boat after a push, and what's left of its energy (second panel, in %). */
export const energy: PlotModel = (input) => {
  const p = { P: 1.6, z: 0.06, a0: 30, T: 12, ...input }
  const E = FLOWS.roll.energy
  const set = { P: p.P, z: p.z }
  const run = follow('roll', [p.a0, 0], set, p.T, 1200)
  const e0 = E(p.a0, 0, set)
  const share = run.map((q) => [q.t, (100 * E(q.x, q.y, set)) / e0] as Pt)
  return { line: run.map((q) => [q.t, q.x]), second: share, out: { left: share[share.length - 1][1] } }
}

export const MOTION_MODELS = { euler, surge, fit, second, shake, peak, 'two-lags': twoLags, modes, prey, fish, fold, doses, ladder, energy } as const
