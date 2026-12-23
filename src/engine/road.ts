/*
 * Vessels meeting: the maths behind the pictures of the rules of the road.
 * Maps show east to the right and north up. Courses run clockwise from north, in degrees.
 * Lengths and times are metres and seconds, unless a picture names other units.
 */
import type { Range } from './chance'
import { anySetting, judge, starts } from './longrun'
import type { Pt } from './plotModels'
import { met, RAD, type Pic } from './sea'

export { RAD }

type Set = Record<string, number>
/** East, north, course in degrees, speed. */
export type Ship = [number, number, number, number]
/** An angle in degrees, folded into −180 to 180. */
export const fold = (a: number) => a - 360 * Math.round(a / 360) + 0
const compass = (a: number) => ((a % 360) + 360) % 360
export const vel = ([, , c, u]: Ship): Pt => [u * Math.sin(c * RAD), u * Math.cos(c * RAD)]
const goalOf = <P extends Pic & { sliders?: Range[] }>(p: P, run: (p: P, v: Set) => { out: Set }) => { const ok = (v: Set) => met(p.goal, run(p, v).out, { ...p.set, ...v }); return judge(ok(starts(p.sliders)), () => anySetting(p.sliders, ok)) }

/** The closest approach if both hold course and speed: when (negative: already behind them) and how far apart from now on. */
export function cpa(a: Ship, b: Ship) {
  const [va, vb] = [vel(a), vel(b)], [e, n] = [b[0] - a[0], b[1] - a[1]], [x, y] = [vb[0] - va[0], vb[1] - va[1]], v2 = x * x + y * y
  const t = v2 < 1e-9 ? 0 : -(e * x + n * y) / v2, on = Math.max(0, t)
  return { t: t + 0, d: Math.hypot(e + x * on, n + y * on) }
}
/** Where b stands as seen from a: the compass bearing, and the angle from a's nose (starboard positive). */
export const bearing = (a: Ship, b: Ship) => compass(Math.atan2(b[0] - a[0], b[1] - a[1]) / RAD)
export const beside = (a: Ship, b: Ship) => fold(bearing(a, b) - a[2])
export const apart = (a: Ship, b: Ship) => Math.hypot(b[0] - a[0], b[1] - a[1])

/** 22.5 degrees abaft the beam: where a vessel's sternlight begins. */
export const ABAFT = 112.5
export const MEETINGS = ['no risk', 'you overtake her', 'she overtakes you', 'head-on', 'crossing, she’s on your right', 'crossing, she’s on your left'] as const
/** Which meeting it is, by angles alone. `nose`: how many degrees still count as "nearly ahead" and "nearly reciprocal". */
export function geometry(a: Ship, b: Ship, nose = 10) {
  const [mine, hers] = [beside(a, b), beside(b, a)]
  if (Math.abs(hers) > ABAFT && Math.abs(mine) <= ABAFT) return 1
  if (Math.abs(mine) > ABAFT) return 2
  if (Math.abs(mine) <= nose && Math.abs(fold(b[2] - a[2] - 180)) <= nose) return 3
  return mine > 0 ? 4 : 5
}
/** The same, but only if they would come closer than `safe` within `soon`. */
export function meeting(a: Ship, b: Ship, { nose = 10, safe = 30, soon = 1e9 } = {}) {
  const c = cpa(a, b)
  return c.t < 0 || c.t > soon || c.d > safe ? 0 : geometry(a, b, nose)
}

/* ---------- Two vessels on a map ---------- */

/** `own` holds course until `when`, then turns by `turn` and drops to `slow` times her speed; with `back` she takes up her course again once that is safe. `her` may act, too. */
export interface MeetSetup extends Pic { r: number; at?: Pt; own: Ship; her: Ship }
export const MEET = { T: 60, when: 0, turn: 0, slow: 1, rate: 10, acc: 0.7, back: 0, safe: 30, nose: 10, hwhen: 0, hturn: 0, hslow: 1, hrate: 4, hacc: 0.3 }
export interface Instant { t: number; a: Ship; b: Ship; d: number }
const toward = (v: number, to: number, by: number) => v + Math.max(-by, Math.min(by, to - v))
export function meetAt(p: Pick<MeetSetup, 'own' | 'her' | 'set'>, vals: Set) {
  const s: Set & typeof MEET = { ...MEET, ...p.set, ...vals }, [own, her] = [p.own, p.her]
  const a0: Ship = [own[0], own[1], s.c ?? own[2], s.u ?? own[3]], b0: Ship = [s.he ?? her[0], s.hn ?? her[1], s.hc ?? her[2], s.hu ?? her[3]]
  const steps = 400, dt = s.T / steps, film: Instant[] = [], first = cpa(a0, b0), sure = s.safe * 1.05
  let [a, b] = [[...a0] as Ship, [...b0] as Ship], home = false, side = Math.sign(beside(b0, a0)), bow = NaN, most = 0
  for (let i = 0; i <= steps; i++) {
    const t = i * dt
    film.push({ t, a, b, d: apart(a, b) })
    if (s.back && t > s.when && !home) { const c = cpa([a[0], a[1], a0[2], a0[3]], b); home = c.t <= 0 || c.d >= sure }
    const mine = t >= s.when && !home, hers = t >= s.hwhen
    const c = toward(a[2], a0[2] + (mine ? s.turn : 0), s.rate * dt), u = toward(a[3], a0[3] * (mine ? s.slow : 1), s.acc * dt)
    const hc = toward(b[2], b0[2] + (hers ? s.hturn : 0), s.hrate * dt), hu = toward(b[3], b0[3] * (hers ? s.hslow : 1), s.hacc * dt)
    const step = (q: Ship, cc: number, uu: number): Ship => [q[0] + uu * dt * Math.sin(cc * RAD), q[1] + uu * dt * Math.cos(cc * RAD), cc, uu]
    a = step(a, c, u); b = step(b, hc, hu); most = Math.max(most, Math.abs(c - a0[2]))
    const now = beside(b, a), at = Math.sign(now)
    // She crosses the other one's track: how far ahead of the nose (or behind it, negative)?
    if (at !== side && at !== 0) { if (side && Number.isNaN(bow)) bow = apart(a, b) * Math.cos(now * RAD); side = at }
  }
  const near = film.reduce((m, q) => (q.d < m.d ? q : m)), half = film.find((q) => q.t >= Math.min(s.T, Math.max(0, first.t)) / 2)!, act = film.find((q) => q.t >= s.when - 1e-9) ?? film[0]
  const out: Set = { d: near.d, t: near.t, d0: first.d, t0: first.t, brg: beside(a0, b0), asp: beside(b0, a0), cls: meeting(a0, b0, s), drift: Math.abs(fold(bearing(half.a, half.b) - bearing(a0, b0))), rate0: (first.d * Math.hypot(vel(b0)[0] - vel(a0)[0], vel(b0)[1] - vel(a0)[1])) / apart(a0, b0) ** 2 / RAD, side: Math.sign(beside(near.a, near.b)), bow, left: first.t - s.when, dact: act.d, most, now: apart(a0, b0), end: film.at(-1)!.d, off: Math.abs((film.at(-1)!.a[0] - a0[0]) * Math.cos(a0[2] * RAD) - (film.at(-1)!.a[1] - a0[1]) * Math.sin(a0[2] * RAD)) }
  return { film, near, s, out }
}
export const meetGoal = (p: MeetSetup) => goalOf(p, meetAt)

/* ---------- Which rule is it? ---------- */

export interface SectorSetup extends Pic { r: number; her: Pt; snap?: number }
/** You in the middle, heading north; she stands where you put her. */
export function sectorAt(p: Pick<SectorSetup, 'set'>, at: Pt, vals: Set) {
  const s = { hc: 270, hu: 1.5, u: 1.5, nose: 10, safe: 30, soon: 1e9, ...p.set, ...vals }, a: Ship = [0, 0, 0, s.u], b: Ship = [at[0], at[1], s.hc, s.hu], c = cpa(a, b)
  return { a, b, s, out: { brg: beside(a, b), asp: beside(b, a), geo: geometry(a, b, s.nose), cls: meeting(a, b, s), t: c.t, d: c.d, far: apart(a, b) } as Set }
}
export const sectorSolved = (p: SectorSetup, at: Pt, vals: Set) => met(p.goal, sectorAt(p, at, vals).out, { ...p.set, ...vals })
const seats = (r: number, snap: number): Pt[] => { const n = Math.floor(r / snap), l = Array.from({ length: 2 * n + 1 }, (_, i) => (i - n) * snap); return l.flatMap((x) => l.map((y): Pt => [x, y])).filter(([x, y]) => Math.hypot(x, y) > snap / 2) }
export const sectorGoal = (p: SectorSetup) => judge(sectorSolved(p, p.her, starts(p.sliders)), () => { const all = seats(p.r, p.snap ?? 5); return anySetting(p.sliders, (v) => all.some((at) => sectorSolved(p, at, v))) })

/* ---------- Lights and shapes ---------- */

export type Tint = 'red' | 'green' | 'white' | 'yellow'
export type Arc = 'mast' | 'port' | 'starboard' | 'stern' | 'round'
/** along: from the middle, 1 at the bow, −1 at the stern. up: height, 1 at the top. */
export interface Lamp { tint: Tint; arc: Arc; along: number; up: number }
export type Shape = 'ball' | 'diamond' | 'cylinder' | 'cones' | 'cone'
const SIDES: Lamp[] = [{ tint: 'green', arc: 'starboard', along: 0.3, up: 0.3 }, { tint: 'red', arc: 'port', along: 0.3, up: 0.3 }], STERN: Lamp = { tint: 'white', arc: 'stern', along: -0.95, up: 0.25 }
const mast = (along: number, up: number): Lamp => ({ tint: 'white', arc: 'mast', along, up }), ring = (tint: Tint, up: number, along = 0): Lamp => ({ tint, arc: 'round', along, up })
/** Rules 23 to 30, one typical vessel each, all making way unless the name says otherwise. */
export const VESSELS: { name: string; lamps: Lamp[]; shapes: Shape[] }[] = [
  { name: 'motor vessel under 50 m', lamps: [mast(0.15, 0.75), ...SIDES, STERN], shapes: [] },
  { name: 'motor vessel of 50 m or more', lamps: [mast(0.7, 0.6), mast(-0.55, 0.95), ...SIDES, STERN], shapes: [] },
  { name: 'motor boat under 12 m', lamps: [ring('white', 0.7), ...SIDES], shapes: [] },
  { name: 'sailing vessel', lamps: [...SIDES, STERN], shapes: [] },
  { name: 'trawler', lamps: [ring('green', 0.95), ring('white', 0.75), ...SIDES, STERN], shapes: ['cones'] },
  { name: 'fishing, not trawling', lamps: [ring('red', 0.95), ring('white', 0.75), ...SIDES, STERN], shapes: ['cones'] },
  { name: 'not under command', lamps: [ring('red', 0.95), ring('red', 0.75), ...SIDES, STERN], shapes: ['ball', 'ball'] },
  { name: 'restricted in her ability to manoeuvre', lamps: [ring('red', 1), ring('white', 0.83), ring('red', 0.66), mast(0.6, 0.55), ...SIDES, STERN], shapes: ['ball', 'diamond', 'ball'] },
  { name: 'constrained by her draught', lamps: [ring('red', 1), ring('red', 0.83), ring('red', 0.66), mast(0.7, 0.55), mast(-0.55, 0.9), ...SIDES, STERN], shapes: ['cylinder'] },
  { name: 'at anchor, under 50 m', lamps: [ring('white', 0.7, 0.4)], shapes: ['ball'] },
  { name: 'tug with a tow of up to 200 m', lamps: [mast(0.15, 0.95), mast(0.15, 0.75), ...SIDES, STERN, { tint: 'yellow', arc: 'stern', along: -0.95, up: 0.42 }], shapes: [] },
  { name: 'pilot vessel on duty', lamps: [ring('white', 0.95), ring('red', 0.75), ...SIDES, STERN], shapes: [] },
]
/** asp: where you stand as seen from her nose, starboard positive. Straight ahead you see both sidelights. */
export function shows(arc: Arc, asp: number) {
  const a = fold(asp)
  return arc === 'round' || (arc === 'mast' ? Math.abs(a) <= ABAFT : arc === 'stern' ? Math.abs(a) >= ABAFT : arc === 'starboard' ? a >= -1e-9 && a <= ABAFT : a <= 1e-9 && a >= -ABAFT)
}
/** She is ahead of you; `turn` is her course against yours, 0 the same way, 180 straight at you. */
export type NavlightsSetup = Pic
export function lightsAt(p: Pick<NavlightsSetup, 'set'>, vals: Set) {
  const s = { kind: 0, turn: 180, ...p.set, ...vals }, asp = fold(180 - s.turn), seen = VESSELS[s.kind].lamps.filter((l) => shows(l.arc, asp)), count = (t: Tint, a?: Arc) => seen.filter((l) => l.tint === t && (!a || l.arc === a)).length
  return { s, asp, seen, out: { red: count('red', 'port'), green: count('green', 'starboard'), mast: count('white', 'mast'), stern: count('white', 'stern'), n: seen.length, asp, kind: s.kind } as Set }
}
export const navlightsGoal = (p: NavlightsSetup) => goalOf(p, lightsAt)

/* ---------- The horn ---------- */

/** S: a short blast, about one second. L: a prolonged one, four to six. */
export interface HornRound { text: string; blasts: string; why: string }
export interface HornSetup { rounds: HornRound[] }
export const hornGoal = (p: HornSetup) => (p.rounds.length && p.rounds.every((q) => /^[SL]{1,8}$/.test(q.blasts) && q.text && q.why) ? 'open' : 'impossible')
/** What the taps so far are worth: done, still on the way, or off it. */
export const heard = (want: string, got: string) => (got === want ? 'right' : want.startsWith(got) ? 'so far' : 'wrong')

/* ---------- Velocities that lead to a crash ---------- */

/** p: where the other is. v: her velocity. R: how close is too close. */
export interface Threat { p: Pt; v: Pt; R: number }
export interface ConeSetup extends Pic { /** The board shows velocities from −v to v. */ v: number; own: Pt; snap?: number; hers: Threat[]; /** Draws the two boats on a map as well. */ map?: boolean }
export const CONE = { wv: 0, soon: 1e9, rule: 0, best: 0, top: 2, wu: 1.5, wc: 0, wt: 20, wd: 1, nose: 10 }
/** One velocity against one other vessel. x runs along the line to her, y to its left. */
export function against(v: Pt, h: Threat, s: typeof CONE) {
  const far = Math.hypot(...h.p), [ux, uy] = [h.p[0] / far, h.p[1] / far], w: Pt = [v[0] - h.v[0], v[1] - h.v[1]], x = w[0] * ux + w[1] * uy, y = ux * w[1] - uy * w[0]
  const th = Math.asin(Math.min(1, h.R / far)), v2 = x * x + y * y, t = v2 < 1e-12 ? 0 : (far * x) / v2, d = t > 0 ? (far * Math.abs(y)) / Math.sqrt(v2) : far
  const hit = t > 0 && d < h.R ? t - Math.sqrt(h.R ** 2 - d ** 2) / Math.sqrt(v2) : Infinity
  // How far the velocity is from the cone's edge, negative inside.
  const [ax, ay] = [x, Math.abs(y)], gap = ax * Math.cos(th) + ay * Math.sin(th) > 0 ? ay * Math.cos(th) - ax * Math.sin(th) : Math.sqrt(v2)
  const inside = hit <= s.soon, away = x < -s.wv
  return { t, d, hit, th, inside, near: !inside && gap <= s.wv && s.wv > 0, away, left: !inside && !away && y > 0 }
}
/** Does the rule forbid to pass with her on the right? If you overtake, meet head-on or have her to starboard. */
export const forbids = (own: Pt, h: Threat, nose = 10) => { const c = (v: Pt) => Math.atan2(v[0], v[1]) / RAD, a: Ship = [0, 0, c(own), Math.hypot(...own)], b: Ship = [h.p[0], h.p[1], c(h.v), Math.hypot(...h.v)], m = meeting(a, b, { nose, safe: h.R }); return m === 1 || m === 3 || m === 4 }
/** The other vessels, with the first one moved by the sliders. */
export const threats = (p: Pick<ConeSetup, 'hers'>, s: Set): Threat[] => p.hers.map((h, i) => { if (i) return h; const far = s.far ?? Math.hypot(...h.p), b = s.brg ?? Math.atan2(h.p[0], h.p[1]) / RAD, u = s.hu ?? Math.hypot(...h.v), c = s.hc ?? Math.atan2(h.v[0], h.v[1]) / RAD; return { p: [far * Math.sin(b * RAD), far * Math.cos(b * RAD)], v: [u * Math.sin(c * RAD), u * Math.cos(c * RAD)], R: s.R ?? h.R } })
/** The best velocity on a grid of speeds and courses: a price for early crashes, a price for leaving the wish. */
export function pickBest(hers: Threat[], s: typeof CONE & Set) {
  const wish: Pt = [s.wu * Math.sin(s.wc * RAD), s.wu * Math.cos(s.wc * RAD)], no = hers.map((h) => !!s.rule && forbids(wish, h, s.nose))
  let best: { v: Pt; J: number } | null = null
  for (let i = 0; i <= 16; i++) for (let j = 0; j < 72; j++) {
    const u = (s.top * i) / 16, c = j * 5 * RAD, v: Pt = [u * Math.sin(c), u * Math.cos(c)], q = hers.map((h) => against(v, h, s))
    if (q.some((k, n) => k.inside || (no[n] && k.left))) continue
    const J = s.wt * Math.max(0, ...q.map((k) => (k.near ? 0.5 : 0))) + s.wd * Math.hypot(v[0] - wish[0], v[1] - wish[1])
    if (!best || J < best.J - 1e-9) best = { v, J }
  }
  return { best, wish, no }
}
export function coneAt(p: Pick<ConeSetup, 'hers' | 'set'>, own: Pt, vals: Set) {
  const s: Set & typeof CONE = { ...CONE, ...p.set, ...vals }, hers = threats(p, s), plan = pickBest(hers, s), q = hers.map((h) => against(own, h, s)), low = q.reduce((m, k) => (k.d < m.d ? k : m))
  const crash = q.filter((k) => k.inside).length, breach = q.filter((k, i) => plan.no[i] && k.left).length, [be, bn] = plan.best?.v ?? [NaN, NaN]
  return { s, hers, plan, q, out: { d: low.d, t: low.t, hit: Math.min(...q.map((k) => k.hit)), th: q[0].th / RAD, crash, breach, near: q.filter((k) => k.near).length, ok: crash || breach ? 0 : 1, left: q[0].left ? 1 : 0, away: q[0].away ? 1 : 0, u: Math.hypot(...own), c: compass(Math.atan2(own[0], own[1]) / RAD), off: Math.hypot(own[0] - plan.wish[0], own[1] - plan.wish[1]), bu: Math.hypot(be, bn), bc: fold(Math.atan2(be, bn) / RAD), stuck: plan.best ? 0 : 1 } as Set }
}
export const coneSolved = (p: ConeSetup, own: Pt, vals: Set) => met(p.goal, coneAt(p, own, vals).out, { ...p.set, ...vals })
export const coneGoal = (p: ConeSetup) => judge(coneSolved(p, p.own, starts(p.sliders)), () => { const all = seats(p.v, p.snap ?? 0.1); return anySetting(p.sliders, (v) => (p.set?.best ? [p.own] : all).some((o) => coneSolved(p, o, v))) })

/* ---------- A handful of plans ---------- */

/** Every plan is a turn and a speed, driven with her real turning rate, and gets a price. */
export interface FanoutSetup extends Pic { r: number; at?: Pt; own: Ship; hers: Ship[] }
export const FANOUT = { T: 60, rate: 10, acc: 0.7, safe: 30, kc: 10, kr: 2, kd: 1, nose: 10, step: 15 }
export interface Plan { turn: number; slow: number; path: Pt[]; d: number; breach: boolean; J: number }
export function fanoutAt(p: Pick<FanoutSetup, 'own' | 'hers' | 'set'>, vals: Set) {
  const s = { ...FANOUT, ...p.set, ...vals }, dt = 0.5, n = Math.round(s.T / dt), kinds = p.hers.map((h) => meeting(p.own, h, s)), plans: Plan[] = []
  for (const slow of [1, 0.5, 0]) for (let turn = -90; turn <= 90; turn += s.step) {
    let a = [...p.own] as Ship, d = Infinity, breach = false
    const path: Pt[] = [[a[0], a[1]]], sides = p.hers.map((h) => Math.sign(beside(h, a)))
    for (let i = 1; i <= n; i++) {
      const c = toward(a[2], p.own[2] + turn, s.rate * dt), u = toward(a[3], p.own[3] * slow, s.acc * dt)
      a = [a[0] + u * dt * Math.sin(c * RAD), a[1] + u * dt * Math.cos(c * RAD), c, u]
      if (i % 4 === 0) path.push([a[0], a[1]])
      p.hers.forEach((h, k) => {
        const [x, y] = vel(h), b: Ship = [h[0] + x * i * dt, h[1] + y * i * dt, h[2], h[3]], far = apart(a, b), brg = beside(b, a), side = Math.sign(brg)
        d = Math.min(d, far)
        // Against the rules: crossing ahead of one who comes from the right, or leaving an oncoming or overtaken one to starboard.
        if (kinds[k] === 4 && side !== sides[k] && side !== 0) { if (Math.abs(brg) < 90) breach = true; sides[k] = side }
        if ((kinds[k] === 3 || kinds[k] === 1) && Math.abs(Math.abs(beside(a, b)) - 90) < 12 && beside(a, b) > 0 && far < 6 * s.safe) breach = true
      })
    }
    plans.push({ turn, slow, path, d, breach, J: s.kc * Math.max(0, 1 - d / s.safe) + (breach ? s.kr : 0) + s.kd * (Math.abs(turn) / 90 + 1.2 * (1 - slow)) })
  }
  const best = plans.reduce((m, q) => (q.J < m.J - 1e-9 ? q : m))
  return { s, plans, best, out: { turn: best.turn, slow: best.slow, d: best.d, breach: best.breach ? 1 : 0, J: best.J, safe: plans.filter((q) => q.d >= s.safe).length, good: plans.filter((q) => q.d >= s.safe && !q.breach).length } as Set }
}
export const fanoutGoal = (p: FanoutSetup) => goalOf(p, fanoutAt)

/* ---------- Every meeting there is ---------- */

/** One square per meeting: her course across, her speed upwards. Without action each one ends in a collision after `lead` seconds. */
export interface TrialsSetup extends Pic { n?: number; speeds: [number, number] }
export const TRIALS = { u: 1.5, lead: 60, early: 40, turn: 60, late: 0, obey: 1, safe: 20, rate: 10, nose: 10, hrate: 4, hturn: 40, hearly: 35 }
export interface Trial { hc: number; hu: number; kind: number; d: number }
/** The rule book as five lines of code. Give way: turn to starboard `early` seconds before. Stand on: hold until `late` seconds before (0: for ever), then turn away. */
export function trialAt(hc: number, hu: number, s: typeof TRIALS, keep = false) {
  const own: Ship = [0, 0, 0, s.u], [vx, vy] = vel([0, 0, hc, hu]), her: Ship = [-vx * s.lead, s.u * s.lead - vy * s.lead, hc, hu], kind = geometry(own, her, s.nose), hers = geometry(her, own, s.nose), dt = 0.5, sure = s.safe * 1.1
  let [a, b] = [own, her], d = Infinity, mine = 0, home = false
  const film: Instant[] = [], give = kind === 1 || kind === 3 || kind === 4, she = s.obey && (hers === 1 || hers === 3 || hers === 4)
  for (let i = 0; i <= (2.2 * s.lead) / dt; i++) {
    const t = i * dt, far = apart(a, b), left = s.lead - t
    d = Math.min(d, far)
    if (keep) film.push({ t, a, b, d: far })
    const plain = cpa([a[0], a[1], 0, s.u], b)
    if (!mine && !home && left <= (give ? s.early : s.late) && left > -5 && plain.d < s.safe && plain.t > 0) mine = kind === 2 ? -Math.sign(beside(a, b) || 1) * Math.max(60, s.turn) : s.turn
    if (mine && (plain.t <= 0 || plain.d >= sure)) { home = true; mine = 0 }
    const c = toward(a[2], mine, s.rate * dt), hcNow = toward(b[2], hc + (she && left <= s.hearly && (left > 0 || cpa(b, a).t > 0) ? s.hturn : 0), s.hrate * dt)
    a = [a[0] + s.u * dt * Math.sin(c * RAD), a[1] + s.u * dt * Math.cos(c * RAD), c, s.u]
    b = [b[0] + hu * dt * Math.sin(hcNow * RAD), b[1] + hu * dt * Math.cos(hcNow * RAD), hcNow, hu]
  }
  return { hc, hu, kind, d, film }
}
export function trialsAt(p: Pick<TrialsSetup, 'n' | 'speeds' | 'set'>, vals: Set) {
  const s = { ...TRIALS, ...p.set, ...vals }, n = p.n ?? 20, [lo, hi] = p.speeds, cells: Trial[] = []
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const { film: _, ...q } = trialAt(((j + 0.5) * 360) / n, lo + ((i + 0.5) * (hi - lo)) / n, s); cells.push(q) }
  const share = (f: (c: Trial) => boolean) => (100 * cells.filter(f).length) / cells.length
  return { s, cells, n, out: { bad: share((c) => c.d < s.safe), hit: share((c) => c.d < s.safe / 4), good: share((c) => c.d >= s.safe), worst: Math.min(...cells.map((c) => c.d)), give: share((c) => [1, 3, 4].includes(c.kind) && c.d < s.safe), stand: share((c) => [2, 5].includes(c.kind) && c.d < s.safe) } as Set }
}
export const trialsGoal = (p: TrialsSetup) => goalOf(p, trialsAt)

/* ---------- Take the watch ---------- */

export const ORDERS = { hold: 'Hold course and speed', starboard: 'Turn to starboard', port: 'Turn to port', slow: 'Stop' } as const
export type Order = keyof typeof ORDERS
/** One meeting to decide. `her` may do something herself: hwhen, hturn, hslow. */
export interface Watch { text: string; her: Ship; kind?: number; set?: Set; right: Order[]; why: string }
export interface ConnSetup { r: number; at?: Pt; own?: Ship; set?: Set; rounds: Watch[]; night?: boolean }
const DO: Record<Order, Set> = { hold: {}, starboard: { turn: 60, back: 1 }, port: { turn: -60, back: 1 }, slow: { slow: 0, back: 1 } }
export const connRun = (p: Pick<ConnSetup, 'own' | 'set'>, w: Pick<Watch, 'her' | 'set'>, o: Order) => meetAt({ own: p.own ?? [0, 0, 0, 1.5], her: w.her, set: { when: 2, safe: 20, ...p.set, ...w.set, ...DO[o] } }, {})
/** Every meeting must have a right and a wrong answer, and no right answer may end too close. */
export const connGoal = (p: ConnSetup) => (p.rounds.length && p.rounds.every((w) => w.right.length > 0 && w.right.length < 4 && w.right.every((o) => { const q = connRun(p, w, o); return q.out.d >= q.s.safe })) ? 'open' : 'impossible')
