/*
 * Seeing with sliding windows, for the robotics unit on vision: kernels, pooling, stacks of layers,
 * boxes and how far away a bottle may be. Small made-up pictures, plain numbers.
 */
import { anySetting, judge, starts, within } from './longrun'
import { met, RAD, seaSolved, type Pic } from './sea'
import type { P2 } from './machine'

type Set = Record<string, number>
type Window = [number, number]
export type Grid = number[][]
const goalOf = <P extends Pic>(p: P, run: (p: P, set: Set) => { out: Set }) => judge(seaSolved(p, run, starts(p.sliders)), () => anySetting(p.sliders, (v) => seaSolved(p, run, v)))
const grid = (h: number, w: number, f: (i: number, j: number) => number): Grid => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => f(i, j)))

/* ---------- Things that float ---------- */
/** What is at a place of a standing bottle, measured from its middle, one bottle high: 0 nothing, 1 body, 2 label, 3 cap. */
export function bottle(u: number, v: number) {
  const a = Math.abs(u)
  if (v > 0.5 || v < -0.5) return 0
  if (v > 0.41) return a < 0.08 ? 3 : 0
  if (v > 0.3) return a < 0.06 ? 1 : 0
  if (v > 0.16) return a < 0.06 + (0.11 * (0.3 - v)) / 0.14 ? 1 : 0
  return a < 0.17 ? (v > -0.22 && v < 0.04 ? 2 : 1) : 0
}
export const turned = (u: number, v: number, deg: number): P2 => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [c * u + s * v, -s * u + c * v] }

/* ---------- A small window that slides ---------- */
const TONE = [0.1, 0.75, 1, 0.55]
export const PHOTOS: { name: string; at: Grid }[] = [
  { name: 'a post', at: grid(12, 12, (_, j) => (j >= 5 && j <= 7 ? 1 : 0)) },
  { name: 'waves', at: grid(12, 12, (i) => (i % 5 < 2 ? 1 : 0)) },
  { name: 'a bottle', at: grid(12, 12, (i, j) => { let s = 0; for (const a of [0.25, 0.75]) for (const b of [0.25, 0.75]) s += TONE[bottle(...turned((j + a - 6) / 11, (6 - i - b) / 11, 50))]; return Math.round(25 * s) / 100 }) },
  { name: 'a square', at: grid(12, 12, (i, j) => (i > 2 && i < 9 && j > 2 && j < 9 ? 1 : 0)) },
  { name: 'three specks', at: grid(12, 12, (i, j) => ((i === 2 && j === 3) || (i === 6 && j === 8) || (i === 9 && j === 4) ? 1 : 0)) },
]
export const outSize = (n: number, k: number, stride = 1, pad = 0, gap = 1) => Math.floor((n + 2 * pad - gap * (k - 1) - 1) / stride + 1)
/** Lays the window on the picture, multiplies, adds up, moves on. Outside the picture there are zeros. */
export function slide(a: Grid, k: Grid, stride = 1, pad = 0): Grid {
  const h = outSize(a.length, k.length, stride, pad), w = outSize(a[0].length, k[0].length, stride, pad)
  return grid(Math.max(0, h), Math.max(0, w), (i, j) => k.reduce((s, r, y) => s + r.reduce((q, v, x) => q + v * (a[i * stride - pad + y]?.[j * stride - pad + x] ?? 0), 0), 0) + 0)
}
export const cells9 = (k: number[]): Grid => { const n = Math.round(Math.sqrt(k.length)); return grid(n, n, (i, j) => k[i * n + j]) }
export interface KernelSetup extends Pic { photo: number; kernel: number[]; /** Tap a number to change it: 0, 1, −1. */ edit?: boolean; /** Kernels to pick from. */ pick?: { name: string; kernel: number[] }[]; /** Look for the kernel that made this one. */ find?: number[]; /** Cuts off everything below zero, like a ReLU. */ cut?: boolean; /** Divides the sum, for averages. */ by?: number }
export const mapOf = (p: Pick<KernelSetup, 'photo' | 'cut' | 'by' | 'set'>, kernel: number[], vals: Set) => { const s = { stride: 1, pad: 0, ...p.set, ...vals }, m = slide(PHOTOS[p.photo].at, cells9(kernel), s.stride, s.pad).map((r) => r.map((v) => (p.cut ? Math.max(0, v / (p.by ?? 1)) : v / (p.by ?? 1)))); return { s, m, out: { size: m.length, top: Math.max(...m.flat(), 0), low: Math.min(...m.flat(), 0) } as Set } }
export const kernelMatch = (p: KernelSetup, kernel: number[], vals: Set) => { const a = mapOf(p, kernel, vals).m.flat(), b = mapOf(p, p.find!, vals).m.flat(); return (100 * a.filter((v, i) => Math.abs(v - b[i]) < 1e-6).length) / a.length }
export const kernelSolved = (p: KernelSetup, kernel: number[], vals: Set) => (p.find ? kernelMatch(p, kernel, vals) > 99.9 : met(p.goal, mapOf(p, kernel, vals).out, { ...p.set, ...vals }))
export const kernelGoal = (p: KernelSetup) => judge(kernelSolved(p, p.kernel, starts(p.sliders)), () => [...(p.pick ?? []).map((q) => q.kernel), ...(p.edit && p.find ? [p.find] : []), p.kernel].some((k) => anySetting(p.sliders, (v) => kernelSolved(p, k, v))) && (!p.find || !p.edit || p.find.every((v) => [0, 1, -1].includes(v))))

/* ---------- Keep only the strongest ---------- */
export interface PoolSetup extends Pic { map: Grid }
export const POOL = { size: 2, shift: 0, mean: 0 }
export function poolAt(p: Pick<PoolSetup, 'map' | 'set'>, vals: Set) {
  const s = { ...POOL, ...p.set, ...vals }, n = p.map.length, moved = grid(n, n, (i, j) => p.map[i]?.[j - s.shift] ?? 0), m = Math.floor(n / s.size)
  const pool = (a: Grid) => grid(m, m, (i, j) => { const l = Array.from({ length: s.size ** 2 }, (_, q) => a[i * s.size + Math.floor(q / s.size)][j * s.size + (q % s.size)]); return s.mean ? l.reduce((x, y) => x + y, 0) / l.length : Math.max(...l) })
  const own = pool(p.map), now = pool(moved), same = (a: Grid, b: Grid) => (100 * a.flat().filter((v, i) => Math.abs(v - b.flat()[i]) < 1e-9).length) / a.flat().length
  return { s, moved, own, now, out: { before: same(p.map, moved), after: same(own, now), numbers: m * m, saved: 100 * (1 - (m * m) / (n * n)), all: s.mean ? now.flat().reduce((a, b) => a + b, 0) / (m * m) : Math.max(...now.flat()) } as Set }
}
export const poolGoal = (p: PoolSetup) => goalOf(p, poolAt)

/* ---------- Stack the layers, count what it costs ---------- */
export type Piece = { kind: 'conv' | 'sep'; k: number; s: number; c: number } | { kind: 'pool'; k: number } | { kind: 'gap' } | { kind: 'dense'; c: number }
export const pieceName = (p: Piece) => (p.kind === 'conv' || p.kind === 'sep' ? `${p.kind === 'sep' ? 'split ' : ''}${p.k}×${p.k}, ${p.c} maps${p.s > 1 ? `, step ${p.s}` : ''}` : p.kind === 'pool' ? `pool ${p.k}×${p.k}` : p.kind === 'gap' ? 'one mean per map' : `dense, ${p.c}`)
export interface Row { shape: [number, number, number]; weights: number; mults: number; sight: number; jump: number; flat: boolean }
/** One more layer on top; null if it doesn't fit. Windows are padded, so only the step shrinks the picture. */
export function stackOn(r: Row, p: Piece): Row | null {
  const [c, h, w] = r.shape
  if (p.kind === 'dense') { const n = c * h * w; return { shape: [p.c, 1, 1], weights: (n + 1) * p.c, mults: n * p.c, sight: r.flat ? r.sight : 9999, jump: r.jump, flat: true } }
  if (r.flat) return null
  if (p.kind === 'gap') return { shape: [c, 1, 1], weights: 0, mults: 0, sight: 9999, jump: r.jump, flat: true }
  if (p.kind === 'pool') { if (h < p.k || w < p.k) return null; return { shape: [c, Math.floor(h / p.k), Math.floor(w / p.k)], weights: 0, mults: 0, sight: r.sight + (p.k - 1) * r.jump, jump: r.jump * p.k, flat: false } }
  const H = Math.ceil(h / p.s), W = Math.ceil(w / p.s)
  if (h < p.s || w < p.s) return null
  const weights = p.kind === 'conv' ? (p.k * p.k * c + 1) * p.c : (p.k * p.k + 1) * c + (c + 1) * p.c, mults = H * W * (p.kind === 'conv' ? p.k * p.k * c * p.c : p.k * p.k * c + c * p.c)
  return { shape: [p.c, H, W], weights, mults, sight: r.sight + (p.k - 1) * r.jump, jump: r.jump * p.s, flat: false }
}
export interface LayersSetup { input: [number, number, number]; pieces: Piece[]; start?: number[]; most: number; /** Which columns to show. */ show?: ('weights' | 'mults' | 'memory' | 'sight')[]; goal?: { text: string; out: Record<string, Window> }; look?: boolean }
export function layersAt(p: Pick<LayersSetup, 'input' | 'pieces'>, picks: number[]) {
  const rows: Row[] = [{ shape: p.input, weights: 0, mults: 0, sight: 1, jump: 1, flat: false }]
  for (const i of picks) { const n = stackOn(rows.at(-1)!, p.pieces[i]); if (!n) break; rows.push(n) }
  const last = rows.at(-1)!, size = (r: Row) => r.shape[0] * r.shape[1] * r.shape[2]
  return { rows, ok: rows.length === picks.length + 1, out: { layers: rows.length - 1, maps: last.shape[0], high: last.shape[1], wide: last.shape[2], weights: rows.reduce((s, r) => s + r.weights, 0), mults: rows.reduce((s, r) => s + r.mults, 0) / 1e6, sight: last.sight, memory: (4 * rows.slice(1).reduce((s, r) => s + size(r), 0)) / 1e6, left: size(last) } as Set }
}
export const layersSolved = (p: LayersSetup, picks: number[]) => { const q = layersAt(p, picks); return !!p.goal && q.ok && Object.entries(p.goal.out).every(([k, w]) => within(q.out[k], w)) }
export const layersGoal = (p: LayersSetup) => judge(layersSolved(p, p.start ?? []), () => { const go = (picks: number[]): boolean => layersSolved(p, picks) || (picks.length < p.most && p.pieces.some((_, i) => layersAt(p, [...picks, i]).ok && go([...picks, i]))); return go([]) })

/* ---------- How much one output sees ---------- */
export const SIGHT = { layers: 2, k: 3, step: 1, gap: 0 }
export type SightSetup = Pic
export function sightAt(p: Pick<SightSetup, 'set'>, vals: Set) {
  const s = { ...SIGHT, ...p.set, ...vals }, rows: number[][] = [[0]]
  // From the top down: each neuron looks at k below it, `step` apart from its neighbour's, with holes that double per layer if gap is on.
  for (let l = s.layers; l >= 1; l--) { const hole = s.gap ? 2 ** (l - 1) : 1, below = new Set<number>(); for (const at of rows[0]) for (let i = 0; i < s.k; i++) below.add(at * s.step + (i - (s.k - 1) / 2) * hole); rows.unshift([...below].sort((a, b) => a - b)) }
  const low = rows[0], sees = low.at(-1)! - low[0] + 1
  return { s, rows, out: { sees, weights: s.layers * s.k, square: s.layers * s.k * s.k } as Record<string, number> }
}
export const sightGoal = (p: SightSetup) => goalOf(p, sightAt)

/* ---------- Boxes ---------- */
/** Left, top, right, bottom, in the units of the picture (10 wide, 7 high, counted from the top left). */
export type Box = [number, number, number, number]
export const areaOf = (b: Box) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1])
export function iou(a: Box, b: Box) {
  const inter = areaOf([Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]), union = areaOf(a) + areaOf(b) - inter
  const hull = areaOf([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])])
  return { inter, union, iou: union ? inter / union : 0, giou: (union ? inter / union : 0) - (hull ? (hull - union) / hull : 0) }
}
export interface BoxesSetup extends Pic { truth: Box; start: Box; /** Draws the bottle that the true box belongs to, turned by so many degrees. */ bottle?: number; /** The true box itself is hidden. */ hide?: boolean; /** The box keeps its size and can only be moved. */ fixed?: boolean }
export const boxesAt = (p: Pick<BoxesSetup, 'truth'>, b: Box) => { const q = iou(p.truth, b), mid = Math.hypot((b[0] + b[2] - p.truth[0] - p.truth[2]) / 2, (b[1] + b[3] - p.truth[1] - p.truth[3]) / 2); return { out: { iou: q.iou, giou: q.giou, inter: q.inter, union: q.union, area: areaOf(b), mid } as Set } }
/** Corners of the drawn bottle (one high, middle at 0): bottom, shoulders, cap. */
const OUTLINE = [[-0.17, 0.5], [0.17, 0.5], [0.17, -0.16], [-0.17, -0.16], [-0.08, -0.5], [0.08, -0.5]]
/** How far a bottle of that height reaches when it's turned to the left by so many degrees. */
export function bottleBox(x: number, y: number, h: number, turn: number): Box {
  const a = (-turn * Math.PI) / 180, at = OUTLINE.map(([u, v]) => [x + h * (u * Math.cos(a) - v * Math.sin(a)), y + h * (u * Math.sin(a) + v * Math.cos(a))]), xs = at.map((q) => q[0]), ys = at.map((q) => q[1])
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}
/** The largest bottle with that turn that fits into a box, in its middle. */
export function bottleIn(t: Box, turn: number) {
  const q = bottleBox(0, 0, 1, turn), h = Math.min((t[2] - t[0]) / (q[2] - q[0]), (t[3] - t[1]) / (q[3] - q[1]))
  return { x: (t[0] + t[2]) / 2 - (h * (q[0] + q[2])) / 2, y: (t[1] + t[3]) / 2 - (h * (q[1] + q[3])) / 2, h }
}
export const boxesSolved = (p: BoxesSetup, b: Box) => met(p.goal, boxesAt(p, b).out, {})
const halves = (a: number, b: number) => Array.from({ length: Math.floor(4 * (b - a)) + 1 }, (_, i) => a + i / 4)
export const boxesGoal = (p: BoxesSetup) => judge(boxesSolved(p, p.start), () => {
  const [w, h] = [p.start[2] - p.start[0], p.start[3] - p.start[1]]
  if (p.fixed) return halves(0, 10 - w).some((x) => halves(0, 7 - h).some((y) => boxesSolved(p, [x, y, x + w, y + h])))
  return halves(p.truth[0] - 1, p.truth[2]).some((x) => halves(p.truth[1] - 1, p.truth[3]).some((y) => halves(x + 0.5, p.truth[2] + 1).some((x2) => halves(y + 0.5, p.truth[3] + 1).some((y2) => x >= 0 && y >= 0 && boxesSolved(p, [x, y, x2, y2])))))
})

/* ---------- One bottle, five boxes ---------- */
export interface Guess { box: Box; score: number; /** Which real thing it belongs to; −1 for a false alarm. */ of: number }
export interface NmsSetup extends Pic { guesses: Guess[]; things: Box[] }
export function nmsAt(p: Pick<NmsSetup, 'guesses' | 'things' | 'set'>, vals: Set) {
  const s = { score: 0, same: 1, ...p.set, ...vals }, order = p.guesses.map((g, i) => ({ g, i })).filter((q) => q.g.score >= s.score - 1e-9).sort((a, b) => b.g.score - a.g.score), kept: number[] = []
  for (const { g, i } of order) if (kept.every((k) => iou(p.guesses[k].box, g.box).iou <= s.same + 1e-9)) kept.push(i)
  const hits = p.things.map((_, t) => kept.filter((k) => p.guesses[k].of === t).length)
  return { s, kept, weak: p.guesses.map((g) => g.score < s.score - 1e-9), out: { kept: kept.length, lost: hits.filter((h) => !h).length, double: hits.reduce((a, h) => a + Math.max(0, h - 1), 0), wrong: kept.filter((k) => p.guesses[k].of < 0).length } as Set }
}
export const nmsGoal = (p: NmsSetup) => goalOf(p, nmsAt)

/* ---------- A list of detections, best first ---------- */
export interface RankedSetup extends Pic { /** Score and overlap with the thing it found; overlap 0 means there was nothing. */ list: { score: number; fit: number }[]; things: number }
export function rankedAt(p: Pick<RankedSetup, 'list' | 'things' | 'set'>, vals: Set) {
  const s = { bar: 0.5, fit: 0.5, ...p.set, ...vals }, list = [...p.list].sort((a, b) => b.score - a.score).map((d) => ({ ...d, hit: d.fit >= s.fit - 1e-9 }))
  let hits = 0
  const curve = list.map((d, i) => { if (d.hit) hits++; return { ...d, p: hits / (i + 1), r: hits / p.things } }), best = (r: number) => Math.max(0, ...curve.filter((c) => c.r >= r - 1e-9).map((c) => c.p))
  const shown = curve.filter((c) => c.score >= s.bar - 1e-9), now = shown.at(-1), points = Array.from({ length: 11 }, (_, i) => best(i / 10))
  return { s, curve, best, points, out: { hits: shown.filter((c) => c.hit).length, shown: shown.length, precision: 100 * (now?.p ?? 1), recall: 100 * (now?.r ?? 0), ap: (100 * points.reduce((a, b) => a + b, 0)) / 11 } as Set }
}
export const rankedGoal = (p: RankedSetup) => goalOf(p, rankedAt)

/* ---------- A grid that guesses boxes ---------- */
export interface CellsSetup extends Pic { /** Middle and size of every bottle, 0 to 10 both ways. */ things: [number, number, number, number][]; classes?: number; /** Bottles can be dragged. */ drag?: boolean }
export function cellsAt(p: Pick<CellsSetup, 'things' | 'classes' | 'set'>, vals: Set, things = p.things) {
  const s = { grid: 7, boxes: 1, ...p.set, ...vals }, home = things.map(([x, y]) => [Math.min(s.grid - 1, Math.floor((x * s.grid) / 10)), Math.min(s.grid - 1, Math.floor((y * s.grid) / 10))]), at = home.map(([c, r]) => r * s.grid + c)
  const clash = at.filter((a, i) => at.slice(0, i).filter((b) => b === a).length >= s.boxes).length, per = s.boxes * 5 + (p.classes ?? 1)
  return { s, home, clash, out: { clash, per, all: per * s.grid ** 2, tx: (things[0][0] * s.grid) / 10 - home[0][0], ty: (things[0][1] * s.grid) / 10 - home[0][1], col: home[0][0], row: home[0][1] } as Set }
}
export const cellsSolved = (p: CellsSetup, vals: Set, things = p.things) => met(p.goal, cellsAt(p, vals, things).out, { ...p.set, ...vals })
export const cellsGoal = (p: CellsSetup) => judge(cellsSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (v) => cellsSolved(p, v)) || (!!p.drag && halves(0.25, 9.75).some((x) => halves(0.25, 9.75).some((y) => cellsSolved(p, starts(p.sliders), p.things.map((t, i) => (i ? t : [x, y, t[2], t[3]])))))))

/* ---------- Far away is small ---------- */
export type FarSetup = Pic
export const FAR = { dist: 10, tall: 0.25, wide: 1920, view: 70, net: 640, tiles: 1, speed: 1.2, turn: 60 }
/** How many dots of the picture a bottle of `tall` metres covers, in the camera and after shrinking to the network's size. */
export function farAt(p: Pick<FarSetup, 'set'>, vals: Set) {
  const s = { ...FAR, ...p.set, ...vals }, f = s.wide / 2 / Math.tan((s.view / 2) * RAD), raw = (f * s.tall) / s.dist, shrink = Math.min(1, (s.net * s.tiles) / s.wide), px = raw * shrink
  return { s, raw, px, out: { raw, px, time: s.dist / s.speed, runs: s.tiles * s.tiles, reach: (f * s.tall * shrink) / 16, small: px < 32 ? 1 : 0, strip: 2 * s.dist * Math.tan((s.view / 2) * RAD) } as Set }
}
export const farGoal = (p: FarSetup) => goalOf(p, farAt)

/* ---------- From a box to a place on the water ---------- */
export type ShoreSetup = Pic
export const LOOK = { dist: 8, side: 2, height: 1.2, nod: 0, down: 10, view: 70, wide: 640, high: 480, slip: 0 }
/** A camera `height` metres over the water, looking `down` a little. The boat nods by `nod` degrees (bow up), and nobody tells the camera. */
export function lookAt(p: Pick<ShoreSetup, 'set'>, vals: Set) {
  const s = { ...LOOK, ...p.set, ...vals }, f = s.wide / 2 / Math.tan((s.view / 2) * RAD), see = (pitch: number, d: number, e: number): P2 => { const c = Math.cos(pitch * RAD), q = Math.sin(pitch * RAD), z = c * d + q * s.height, y = c * s.height - q * d; return [s.wide / 2 + (f * e) / z, s.high / 2 + (f * y) / z] }
  const [u, v0] = see(s.down - s.nod, s.dist, s.side), v = v0 + s.slip, below = s.down + Math.atan((v - s.high / 2) / f) / RAD, dist = below > 0.2 ? s.height / Math.tan(below * RAD) : 9999, line = s.high / 2 - f * Math.tan((s.down - s.nod) * RAD)
  const yn = (v - s.high / 2) / f, bearing = Math.atan2((u - s.wide / 2) / f, Math.cos(s.down * RAD) - Math.sin(s.down * RAD) * yn) / RAD
  return { s, u, v, line, dist, bearing, out: { u, v, dist, bearing, truth: Math.atan2(s.side, s.dist) / RAD, off: dist > 9000 ? 9999 : (100 * (dist - s.dist)) / s.dist, wrong: dist > 9000 ? 9999 : Math.abs((100 * (dist - s.dist)) / s.dist), below } as Set }
}
export const lookGoal = (p: ShoreSetup) => goalOf(p, lookAt)
