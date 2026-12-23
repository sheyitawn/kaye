/*
 * Tracks, masks, changed pictures, attention, noise, squeezed pictures and learning by trying:
 * the second half of the pictures in the robotics unit on vision.
 */
import { anySetting, bell, judge, starts } from './longrun'
import { met, seaSolved, type Pic } from './sea'
import { seeded } from './filters'
import { bottle, turned, type Grid } from './see'
import type { P2 } from './machine'
import { shares } from './net'

type Set = Record<string, number>
const goalOf = <P extends Pic>(p: P, run: (p: P, set: Set) => { out: Set }) => judge(seaSolved(p, run, starts(p.sliders)), () => anySetting(p.sliders, (v) => seaSolved(p, run, v)))
function remember<T>(make: (key: string) => T) { const kept = new Map<string, T>(); return (key: string) => { let v = kept.get(key); if (v === undefined) { v = make(key); if (kept.size > 300) kept.clear(); kept.set(key, v) } return v } }
const grid = (h: number, w: number, f: (i: number, j: number) => number): Grid => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => f(i, j)))

/* ---------- Same bottle, next picture ---------- */
/** Things drift through the picture (100 wide, 60 high). Between `gone` they can't be seen. */
export interface Drifter { x: number; y: number; vx: number; vy: number; gone?: [number, number] }
export interface BadgeSetup extends Pic { things: Drifter[]; frames: number }
export const BADGE = { keep: 5, gate: 8, speed: 0, sway: 0, undo: 0, miss: 0, noise: 0.4, seed: 1 }
export interface Seen { x: number; y: number; of: number }
export interface Badge { id: number; x: number; y: number; vx: number; vy: number; last: number; of: number }
export const swayAt = (t: number, much: number) => much * Math.sin(t / 2.2)
export function badgeAt(p: Pick<BadgeSetup, 'things' | 'frames' | 'set'>, vals: Set) {
  const s = { ...BADGE, ...p.set, ...vals }, dice = seeded(s.seed), film: { seen: Seen[]; badges: (Badge & { now: boolean })[] }[] = []
  let live: Badge[] = [], next = 1
  const owner: number[][] = p.things.map(() => [])
  for (let t = 0; t < p.frames; t++) {
    const shift = swayAt(t, s.sway), seen: Seen[] = []
    p.things.forEach((d, of) => { const nx = s.noise * bell(dice), ny = s.noise * bell(dice), luck = dice(), x = d.x + d.vx * t + shift + nx, y = d.y + d.vy * t + ny; if (x > 0 && x < 100 && !(d.gone && t >= d.gone[0] && t < d.gone[1]) && luck >= s.miss / 100) seen.push({ x, y, of }) })
    // Where every badge should be now: straight on if speeds are used, and moved along with the camera if that is known.
    const moved = s.undo ? shift - swayAt(t - 1, s.sway) : 0, guess = live.map((b) => ({ x: b.x + (s.speed ? b.vx : 0) + moved, y: b.y + (s.speed ? b.vy : 0) }))
    const pairs = live.flatMap((_, i) => seen.map((q, j) => ({ i, j, d: Math.hypot(q.x - guess[i].x, q.y - guess[i].y) }))).filter((q) => q.d <= s.gate).sort((a, b) => a.d - b.d), usedB = new Set<number>(), usedS = new Set<number>()
    for (const q of pairs) {
      if (usedB.has(q.i) || usedS.has(q.j)) continue
      usedB.add(q.i); usedS.add(q.j); const b = live[q.i], g = guess[q.i], z = seen[q.j], dx = z.x - g.x, dy = z.y - g.y, first = b.vx === 0 && b.vy === 0
      live[q.i] = { ...b, x: g.x + 0.7 * dx, y: g.y + 0.7 * dy, vx: b.vx + (first ? 0.8 : 0.3) * dx, vy: b.vy + (first ? 0.8 : 0.3) * dy, last: t, of: z.of }
    }
    live = live.map((b, i) => (usedB.has(i) ? b : { ...b, ...guess[i] })).filter((b) => t - b.last <= s.keep)
    seen.forEach((z, j) => { if (!usedS.has(j)) live.push({ id: next++, x: z.x, y: z.y, vx: 0, vy: 0, last: t, of: z.of }) })
    for (const b of live) if (b.last === t && owner[b.of].at(-1) !== b.id) owner[b.of].push(b.id)
    film.push({ seen, badges: live.map((b) => ({ ...b, now: b.last === t })) })
  }
  const mixed = p.things.length && Array.from({ length: next - 1 }, (_, i) => owner.filter((o) => o.includes(i + 1)).length).filter((n) => n > 1).length
  return { s, film, out: { ids: next - 1, things: p.things.length, changes: owner.reduce((a, o) => a + Math.max(0, o.length - 1), 0), mixed: mixed || 0 } as Set }
}
export const badgeGoal = (p: BadgeSetup) => goalOf(p, badgeAt)

/* ---------- Every pixel gets a name ---------- */
export const MASK_W = 32, MASK_H = 24
/** What is really there: 0 water, 1 sky and shore, 2 a bottle. */
export const TRUE_MASK: Grid = grid(MASK_H, MASK_W, (i, j) => { const shore = 5 + Math.round(1.6 * Math.sin(j / 5)); if (i < shore) return 1; for (const [x, y, h, turn] of [[10, 14, 13, 62], [24.5, 17.5, 8.5, 100]]) if (bottle(...turned((j + 0.5 - x) / h, (y - i - 0.5) / h, turn))) return 2; return 0 })
export type MaskSetup = Pic
/** A network that has shrunk the picture by `step` names whole blocks; `smooth` blends between blocks; `help` brings back finer maps. */
export function maskAt(p: Pick<MaskSetup, 'set'>, vals: Set) {
  const s = { step: 3, smooth: 0, help: 0, ...p.set, ...vals }, block = 2 ** s.step, shares3 = (size: number) => { const h = Math.ceil(MASK_H / size), w = Math.ceil(MASK_W / size); return Array.from({ length: h * w }, (_, q) => { const l = [0, 0, 0]; for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) { const c = TRUE_MASK[Math.floor(q / w) * size + i]?.[(q % w) * size + j]; if (c !== undefined) l[c]++ } const n = l[0] + l[1] + l[2] || 1; return l.map((v) => v / n) }) }
  const look = (size: number) => { const m = shares3(size), h = Math.ceil(MASK_H / size), w = Math.ceil(MASK_W / size), at = (i: number, j: number) => m[Math.max(0, Math.min(h - 1, i)) * w + Math.max(0, Math.min(w - 1, j))]; return (i: number, j: number) => { if (!s.smooth) return at(Math.floor(i / size), Math.floor(j / size)); const y = (i + 0.5) / size - 0.5, x = (j + 0.5) / size - 0.5, a = Math.floor(y), b = Math.floor(x), u = y - a, v = x - b; return [0, 1, 2].map((c) => (1 - u) * ((1 - v) * at(a, b)[c] + v * at(a, b + 1)[c]) + u * ((1 - v) * at(a + 1, b)[c] + v * at(a + 1, b + 1)[c])) } }
  const views = [look(block), ...Array.from({ length: Math.min(s.help, s.step) }, (_, i) => look(block / 2 ** (i + 1)))], said = grid(MASK_H, MASK_W, (i, j) => { const l = [0, 0, 0]; views.forEach((f) => f(i, j).forEach((v, c) => { l[c] += v })); return l.indexOf(Math.max(...l)) })
  const over = (c: number) => { let both = 0, any = 0; said.forEach((r, i) => r.forEach((v, j) => { const a = v === c, b = TRUE_MASK[i][j] === c; if (a && b) both++; if (a || b) any++ })); return (100 * both) / (any || 1) }, right = said.flat().filter((v, i) => v === TRUE_MASK.flat()[i]).length
  return { s, said, block, out: { right: (100 * right) / said.flat().length, bottle: over(2), mean: (over(0) + over(1) + over(2)) / 3, cells: Math.ceil(MASK_H / block) * Math.ceil(MASK_W / block), block } as Set }
}
export const maskGoal = (p: MaskSetup) => goalOf(p, maskAt)

/* ---------- More pictures out of one ---------- */
export type ChangeKind = 'mirror' | 'upside' | 'turn' | 'move' | 'zoom' | 'light' | 'noise' | 'hue' | 'glare' | 'blur'
export interface AugmentSetup { changes: { kind: ChangeKind; name: string; ok: boolean; why: string }[]; goal: { text: string } }
export const augmentSolved = (p: AugmentSetup, on: boolean[]) => p.changes.every((c, i) => c.ok === !!on[i])
export const augmentGoal = (p: AugmentSetup) => judge(augmentSolved(p, []), () => true)
/** How the switched-on changes turn out in picture number `n`. */
export function changesOf(kinds: ChangeKind[], n: number) {
  const dice = seeded(n * 13 + 5), r = Array.from({ length: 10 }, () => 2 * dice() - 1), has = (k: ChangeKind) => kinds.includes(k)
  return { flip: has('mirror') && r[0] > -0.2 ? -1 : 1, up: has('upside') ? -1 : 1, turn: has('turn') ? 14 * r[1] : 0, dx: has('move') ? 48 * r[2] : 0, dy: has('move') ? 22 * r[3] : 0, zoom: has('zoom') ? 1 + 0.35 * r[4] : 1, light: has('light') ? 1 + 0.45 * r[5] : 1, hue: has('hue') ? 150 + 60 * r[6] : 0, noise: has('noise') ? 0.35 : 0, glare: has('glare') ? 0.5 + 0.4 * Math.abs(r[7]) : 0, blur: has('blur') ? 1.1 + 0.8 * Math.abs(r[8]) : 0, spot: [170 + 110 * r[9], 120 + 40 * r[7]] as P2 }
}

/* ---------- Whom should I listen to? ---------- */
export interface AttendSetup extends Pic { tokens: { name: string; key: P2; value?: number }[]; query: P2; drag?: boolean; ask?: string; unit?: string }
export function attendAt(p: Pick<AttendSetup, 'tokens' | 'set'>, vals: Set, query: P2) {
  const s = { sharp: 1, ...p.set, ...vals }, scores = p.tokens.map((t) => (s.sharp * (t.key[0] * query[0] + t.key[1] * query[1])) / Math.SQRT2), w = shares(scores), out: Set = Object.fromEntries(w.map((v, i) => [`w${i}`, 100 * v]))
  out.answer = p.tokens.reduce((a, t, i) => a + w[i] * (t.value ?? 0), 0); out.top = 100 * Math.max(...w)
  return { s, scores, w, out }
}
export const attendSolved = (p: AttendSetup, vals: Set, q: P2) => met(p.goal, attendAt(p, vals, q).out, { ...p.set, ...vals })
export const attendGoal = (p: AttendSetup) => judge(attendSolved(p, starts(p.sliders), p.query), () => anySetting(p.sliders, (v) => (p.drag ? Array.from({ length: 169 }, (_, i): P2 => [(i % 13) / 2 - 3, Math.floor(i / 13) / 2 - 3]).some((q) => attendSolved(p, v, q)) : attendSolved(p, v, p.query))))

/* ---------- Little silhouettes ---------- */
export const TINY = 12
const TONES = [0, 0.8, 1, 0.6]
const shot = (f: (u: number, v: number) => number): number[] => Array.from({ length: TINY * TINY }, (_, q) => { let s = 0; for (const a of [0.25, 0.75]) for (const b of [0.25, 0.75]) s += f(((q % TINY) + a - TINY / 2) / TINY, (TINY / 2 - Math.floor(q / TINY) - b) / TINY); return s / 4 })
export const drawBottle = (tall: number, fat: number, turn: number, dx = 0) => shot((u, v) => { const [a, b] = turned(u - dx, v, turn); return TONES[bottle(a / (tall * fat), b / tall)] })
const can = (tall: number, fat: number, turn: number) => shot((u, v) => { const [a, b] = turned(u, v, turn); return Math.abs(a) < 0.2 * fat && Math.abs(b) < 0.3 * tall ? (Math.abs(b) > 0.24 * tall ? 0.55 : 0.9) : 0 })
const canoe = shot((u, v) => (Math.abs(u) < 0.48 && v < 0.02 && v > -0.16 + 0.5 * u * u * u * u * 4 ? 0.85 : Math.abs(u + 0.08) < 0.05 && v >= 0.02 && v < 0.27 ? 0.95 : 0))
const weed = shot((u, v) => { const r = Math.hypot(u, v * 1.7), t = Math.atan2(v, u); return r < 0.3 + 0.13 * Math.sin(5 * t + 1) + 0.05 * Math.sin(11 * t) ? 0.55 : 0 })
const ring = shot((u, v) => { const r = Math.hypot(u, v); return r < 0.42 && r > 0.24 ? 0.9 : 0 })
export const SHOTS: { name: string; at: number[] }[] = [{ name: 'a bottle', at: drawBottle(0.95, 1.1, 0) }, { name: 'a lying bottle', at: drawBottle(0.95, 1.1, 90) }, { name: 'a can', at: can(1, 1.1, 0) }, { name: 'a canoe', at: canoe }, { name: 'weed', at: weed }, { name: 'a tyre', at: ring }]

/* ---------- Out of the noise ---------- */
export type NoiseSetup = Pic & { /** Which picture is covered; without it, the film runs backwards from pure noise. */ of?: number }
/** The share of the picture still there after so much of the way: gently at both ends. */
export const stillThere = (part: number) => Math.cos(((part + 0.008) / 1.008) * (Math.PI / 2)) ** 2 / Math.cos((0.008 / 1.008) * (Math.PI / 2)) ** 2
const LIB = SHOTS.slice(0, 5).map((s) => s.at.map((v) => 2 * v - 1))
export function drown(of: number, part: number, seed = 1) { const dice = seeded(seed * 7 + 1), a = stillThere(part); return LIB[of].map((v) => Math.sqrt(a) * v + Math.sqrt(1 - a) * bell(dice)) }
/** The best guess of the clean picture, if the world holds only these five pictures: a vote, weighed by how well each explains the noise. */
export function guessClean(x: number[], part: number) { const a = Math.min(0.9999, Math.max(1e-6, stillThere(part))), w = shares(LIB.map((l) => -l.reduce((s, v, i) => s + (x[i] - Math.sqrt(a) * v) ** 2, 0) / (2 * (1 - a)))); return { w, x: x.map((_, i) => LIB.reduce((s, l, k) => s + w[k] * l[i], 0)) } }
const backwards = remember((key) => {
  const [seed, steps] = JSON.parse(key) as [number, number], dice = seeded(seed * 101 + 9), film: { x: number[]; w: number[]; clean: number[] }[] = []
  let x = Array.from({ length: TINY * TINY }, () => bell(dice))
  for (let i = steps; i >= 1; i--) {
    const t = i / steps, a = Math.min(0.9999, Math.max(1e-6, stillThere(Math.min(0.999, t)))), b = Math.min(0.99999, stillThere((i - 1) / steps)), g = guessClean(x, Math.min(0.999, t)), eps = x.map((v, q) => (v - Math.sqrt(a) * g.x[q]) / Math.sqrt(1 - a)), jolt = Math.sqrt(((1 - b) / (1 - a)) * (1 - a / b)) * 0.8
    film.push({ x, w: g.w, clean: g.x })
    x = x.map((_, q) => Math.sqrt(b) * g.x[q] + Math.sqrt(Math.max(0, 1 - b - jolt * jolt)) * eps[q] + jolt * bell(dice))
  }
  film.push({ x, w: guessClean(x, 0.01).w, clean: x })
  return film
})
export function noiseAt(p: Pick<NoiseSetup, 'of' | 'set'>, vals: Set) {
  const s = { part: 0, seed: 1, steps: 40, ...p.set, ...vals }
  if (p.of !== undefined) { const x = drown(p.of, s.part / 100, s.seed), g = guessClean(x, Math.max(0.005, Math.min(0.999, s.part / 100))); return { s, x, w: g.w, film: undefined, out: { picture: 100 * stillThere(s.part / 100), noise: 100 * (1 - stillThere(s.part / 100)), sure: 100 * g.w[p.of] } as Set } }
  const film = backwards(JSON.stringify([s.seed, s.steps])), i = Math.round((s.part / 100) * s.steps), f = film[i]
  return { s, x: f.x, w: f.w, film, out: { step: i, top: 100 * Math.max(...f.w), which: film.at(-1)!.w.indexOf(Math.max(...film.at(-1)!.w)) } as Set }
}
export const noiseGoal = (p: NoiseSetup) => goalOf(p, noiseAt)

/* ---------- Squeeze and rebuild ---------- */
export type SqueezeSetup = Pic
/** A hundred bottles of all shapes, squeezed into a few numbers each. A straight encoder and decoder: the best one there is, worked out instead of trained. */
export const squeezer = (() => { let kept: { mid: number[]; axes: number[][]; usual: (k: number) => number[] } | undefined; return () => (kept ??= make()) })()
function make() {
  const dice = seeded(11), all = Array.from({ length: 120 }, () => drawBottle(0.75 + 0.25 * dice(), 0.85 + 0.45 * dice(), 24 * (dice() - 0.5), 0.12 * (dice() - 0.5))), n = TINY * TINY, mid = Array.from({ length: n }, (_, i) => all.reduce((s, a) => s + a[i], 0) / all.length), rest = all.map((a) => a.map((v, i) => v - mid[i])), axes: number[][] = []
  const left = rest.map((r) => r.slice())
  for (let k = 0; k < 16; k++) {
    let v = Array.from({ length: n }, () => dice() - 0.5)
    for (let go = 0; go < 60; go++) { const w = Array(n).fill(0) as number[]; for (const r of left) { const c = r.reduce((s, x, i) => s + x * v[i], 0); for (let i = 0; i < n; i++) w[i] += c * r[i] } const size = Math.hypot(...w) || 1; v = w.map((x) => x / size) }
    axes.push(v); for (const r of left) { const c = r.reduce((s, x, i) => s + x * v[i], 0); for (let i = 0; i < n; i++) r[i] -= c * v[i] }
  }
  return { mid, axes, usual: (k: number) => rest.map((r) => miss(r, axes.slice(0, k))).sort((a, b) => a - b) }
}
const miss = (r: number[], axes: number[][]) => { const q = r.slice(); for (const a of axes) { const c = r.reduce((s, v, i) => s + v * a[i], 0); for (let i = 0; i < q.length; i++) q[i] -= c * a[i] } return 100 * Math.sqrt(q.reduce((s, v) => s + v * v, 0) / q.length) }
export function squeezeAt(p: Pick<SqueezeSetup, 'set'>, vals: Set, of: number) {
  const s = { k: 4, bar: 10, ...p.set, ...vals }, { mid, axes, usual } = squeezer(), x = SHOTS[of].at.map((v, i) => v - mid[i]), codes = axes.slice(0, s.k).map((a) => a.reduce((t, v, i) => t + v * x[i], 0)), back = mid.map((m, i) => Math.max(0, Math.min(1, m + codes.reduce((t, c, j) => t + c * axes[j][i], 0)))), own = usual(s.k), errors = SHOTS.map((q) => miss(q.at.map((v, i) => v - mid[i]), axes.slice(0, s.k)))
  return { s, codes, back, errors, out: { error: errors[of], usual: own[Math.floor(own.length / 2)], high: own.at(-1)!, alarm: (100 * own.filter((v) => v > s.bar).length) / own.length, caught: errors.slice(2).filter((v) => v > s.bar).length, strange: errors.length - 2, numbers: s.k } as Set }
}
export const squeezeGoal = (p: SqueezeSetup) => goalOf(p, (q, v) => squeezeAt(q, v, 0))

/* ---------- Learning by trying, on a small lagoon ---------- */
/** One letter per square: . water, S start, G goal, N nets, # land. */
export interface LearnerSetup { map: string[]; set?: Set; sliders?: Pic['sliders']; goal?: { text: string; steps: number } }
export const LEARNER = { try: 20, rate: 50, far: 95, seed: 1 }
export const MOVES: [number, number][] = [[0, 1], [1, 0], [0, -1], [-1, 0]]
export const flatQ = (p: Pick<LearnerSetup, 'map'>) => p.map.flatMap((r) => [...r].map(() => [0, 0, 0, 0]))
const where = (p: Pick<LearnerSetup, 'map'>, c: string) => { const w = p.map[0].length, i = p.map.join('').indexOf(c); return [Math.floor(i / w), i % w] as [number, number] }
/** One move: where it leads, what it brings, and whether the trip is over. */
export function sail(p: Pick<LearnerSetup, 'map'>, [r, c]: [number, number], a: number) { const [y, x] = [r + MOVES[a][0], c + MOVES[a][1]], there = p.map[y]?.[x]; if (there === undefined || there === '#') return { to: [r, c] as [number, number], pay: -1, over: false }; return { to: [y, x] as [number, number], pay: there === 'G' ? 10 : there === 'N' ? -10 : -1, over: there === 'G' || there === 'N' } }
export function trip(p: Pick<LearnerSetup, 'map'>, q: number[][], s: typeof LEARNER, dice: () => number) {
  const w = p.map[0].length, next = q.map((r) => r.slice()), path: [number, number][] = [where(p, 'S')]
  let pay = 0
  for (let i = 0; i < 60; i++) {
    const at = path.at(-1)!, n = at[0] * w + at[1], best = Math.max(...next[n]), good = next[n].map((v, a) => (v === best ? a : -1)).filter((a) => a >= 0), a = dice() < s.try / 100 ? Math.floor(4 * dice()) : good[Math.floor(good.length * dice())], m = sail(p, at, a)
    const goal = m.pay + (m.over ? 0 : (s.far / 100) * Math.max(...next[m.to[0] * w + m.to[1]])); next[n][a] += (s.rate / 100) * (goal - next[n][a]); path.push(m.to); pay += m.pay
    if (m.over) break
  }
  return { q: next, path, pay }
}
/** Follows the best arrow from the start; 99 if that goes in circles or into the nets. */
export function bestRoute(p: Pick<LearnerSetup, 'map'>, q: number[][]) { const w = p.map[0].length, path: [number, number][] = [where(p, 'S')]; for (let i = 0; i < 40; i++) { const at = path.at(-1)!, r = q[at[0] * w + at[1]], a = r.indexOf(Math.max(...r)), m = sail(p, at, a); path.push(m.to); if (m.over) return { path, steps: m.pay > 0 ? path.length - 1 : 99 } } return { path: path.slice(0, 1), steps: 99 } }
export const learnerGoal = (p: LearnerSetup) => { let q = flatQ(p); const s = { ...LEARNER, ...p.set, ...starts(p.sliders) }, dice = seeded(s.seed); return judge(bestRoute(p, q).steps <= p.goal!.steps, () => { for (let i = 0; i < 1500; i++) { q = trip(p, q, s, dice).q; if (bestRoute(p, q).steps <= p.goal!.steps) return true } return false }) }

/* ---------- Do these two fit? ---------- */
export interface ShapesSetup extends Pic { /** Sizes as numbers or as names of sliders. */ a: (number | string)[]; b: (number | string)[]; op: '+' | '@'; names?: [string, string] }
/** Lines the sizes up from the right: each pair must match, or one of them must be 1. */
export function fitTogether(a: number[], b: number[]) { const n = Math.max(a.length, b.length), at = (l: number[], i: number) => l[l.length - n + i] ?? 1, size = Array.from({ length: n }, (_, i) => (at(a, i) === at(b, i) ? at(a, i) : at(a, i) === 1 ? at(b, i) : at(b, i) === 1 ? at(a, i) : 0)); return size.every(Boolean) ? size : null }
export function shapesAt(p: Pick<ShapesSetup, 'a' | 'b' | 'op' | 'set'>, vals: Set) {
  const s: Set = { ...p.set, ...vals }, size = (l: (number | string)[]) => l.map((v) => (typeof v === 'number' ? v : s[v])), a = size(p.a), b = size(p.b)
  const made = p.op === '+' ? fitTogether(a, b) : a.at(-1) === b.at(-2) ? (() => { const front = fitTogether(a.slice(0, -2), b.slice(0, -2)); return front && [...front, a.at(-2)!, b.at(-1)!] })() : null
  return { s, a, b, made, out: { fits: made ? 1 : 0, rows: made?.at(-2) ?? (made ? 1 : 0), cols: made?.at(-1) ?? 0, count: made ? made.reduce((x, y) => x * y, 1) : 0 } as Set }
}
export const shapesGoal = (p: ShapesSetup) => goalOf(p, shapesAt)
