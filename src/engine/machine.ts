/*
 * Small versions of the learning methods in the robotics unit on machine learning: neighbours, lines,
 * trees, forests, boosting, groups, bells. Written to be read and tested, not to be fast.
 * Everything runs on made-up measurements with fixed dice, so a lesson looks the same every time.
 */
import { seeded } from './filters'
import { bell } from './longrun'

export type P2 = [number, number]
/** A picture patch, measured twice (0 to 10 both ways), and what it really shows. */
export interface Spot { x: number; y: number; c: number; w?: number }

const add = (l: number[]) => l.reduce((a, b) => a + b, 0)
export const mean = (l: number[]) => add(l) / (l.length || 1)
export const spread = (l: number[]) => { const m = mean(l); return Math.sqrt(add(l.map((v) => (v - m) ** 2)) / (l.length || 1)) }
const clip = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const top = (l: number[]) => l.reduce((b, v, i) => (v > l[b] + 1e-12 ? i : b), 0)

/* ---------- Made-up measurements ---------- */

/** 0 two clouds, 1 two moons, 2 three clouds, 3 a slanted border, 4 a corner. `wide` is how far the points stray, `turn` turns the picture. */
export const SHAPES = ['two clouds', 'two moons', 'three clouds', 'a slanted border', 'a corner'] as const
export function spots(shape: number, n: number, wide = 1, seed = 1, turn = 0): Spot[] {
  const dice = seeded(seed), a = (turn * Math.PI) / 180, list: Spot[] = []
  for (let i = 0; i < n; i++) {
    let x = 5, y = 5, c = i % 2
    if (shape === 0) [x, y] = c ? [6.4 + 1.5 * wide * bell(dice), 6.2 + 1.5 * wide * bell(dice)] : [3.6 + 1.5 * wide * bell(dice), 3.8 + 1.5 * wide * bell(dice)]
    if (shape === 1) { const t = Math.PI * dice(); [x, y] = c ? [6.3 - 2.9 * Math.cos(t), 5.6 - 2.9 * Math.sin(t)] : [3.7 + 2.9 * Math.cos(t), 4.4 + 2.9 * Math.sin(t)]; x += 0.55 * wide * bell(dice); y += 0.55 * wide * bell(dice) }
    if (shape === 2) { c = i % 3; const m = [[2.8, 3.2], [7.2, 3.4], [5.2, 7.4]][c]; [x, y] = [m[0] + 1.2 * wide * bell(dice), m[1] + 1.2 * wide * bell(dice)] }
    if (shape > 2) {
      x = 0.4 + 9.2 * dice(); y = 0.4 + 9.2 * dice()
      const d = shape === 3 ? x + y - 10 : Math.min(x - 4, y - 4.5)
      c = d + 0.5 * wide * bell(dice) > 0 ? 1 : 0
    }
    const [u, v] = [x - 5, y - 5]
    list.push({ x: clip(5 + u * Math.cos(a) - v * Math.sin(a), 0.1, 9.9), y: clip(5 + u * Math.sin(a) + v * Math.cos(a), 0.1, 9.9), c })
  }
  return list
}

/* ---------- Models: each gives the share of every class at a point ---------- */
export type Model = (x: number, y: number) => number[]
export const share = (spots: Spot[], classes: number) => { const s = Array(classes).fill(0) as number[]; for (const p of spots) s[p.c] += p.w ?? 1; const all = add(s) || 1; return s.map((v) => v / all) }
export const verdictOf = (m: Model, x: number, y: number) => top(m(x, y))
export const wrong = (m: Model, spots: Spot[]) => spots.filter((p) => verdictOf(m, p.x, p.y) !== p.c).length / (spots.length || 1)

/** The k nearest neighbours vote. `stretch` measures the second number in units that many times larger. */
export const neighbours = (spots: Spot[], x: number, y: number, k: number, stretch = 1) => spots.map((p, i) => ({ i, d: Math.hypot(p.x - x, (p.y - y) * stretch) })).sort((a, b) => a.d - b.d || a.i - b.i).slice(0, k).map((q) => q.i)
export const near = (spots: Spot[], classes: number, k: number, stretch = 1): Model => (x, y) => share(neighbours(spots, x, y, k, stretch).map((i) => ({ ...spots[i], w: 1 })), classes)

/* Trees. */
export const gini = (s: number[]) => 1 - add(s.map((v) => v * v))
export const entropy = (s: number[]) => -add(s.map((v) => (v > 0 ? v * Math.log2(v) : 0)))
export interface Node { n: number; share: number[]; impurity: number; /** 0: the first number, 1: the second. */ by?: 0 | 1; at?: number; low?: Node; high?: Node; depth: number }
export interface Limits { depth?: number; leaf?: number; /** Looks at one random measurement per cut. */ dice?: () => number; /** Random cuts, too. */ wild?: boolean; mess?: (s: number[]) => number }
const val = (p: Spot, by: 0 | 1) => (by ? p.y : p.x)
/** The price of a cut: both sides' mess, weighed by how many points they hold. */
export function price(spots: Spot[], classes: number, by: 0 | 1, at: number, mess = gini) {
  const low = spots.filter((p) => val(p, by) <= at), high = spots.filter((p) => val(p, by) > at), w = (l: Spot[]) => add(l.map((p) => p.w ?? 1)), [a, b] = [w(low), w(high)]
  return { low, high, left: mess(share(low, classes)), right: mess(share(high, classes)), cost: (a * mess(share(low, classes)) + b * mess(share(high, classes))) / (a + b || 1) }
}
export function bestCut(spots: Spot[], classes: number, o: Limits = {}) {
  const mess = o.mess ?? gini, leaf = o.leaf ?? 1, now = mess(share(spots, classes))
  let best: { by: 0 | 1; at: number; cost: number } | undefined
  for (const by of (o.dice ? [o.dice() < 0.5 ? 0 : 1] : [0, 1]) as (0 | 1)[]) {
    const l = [...new Set(spots.map((p) => val(p, by)))].sort((a, b) => a - b)
    for (const at of o.wild && l.length > 1 ? [l[0] + (l[l.length - 1] - l[0]) * o.dice!()] : l.slice(1).map((v, i) => (v + l[i]) / 2)) {
      const q = price(spots, classes, by, at, mess)
      if (Math.min(q.low.length, q.high.length) >= leaf && q.cost < (best?.cost ?? now - 1e-9)) best = { by, at, cost: q.cost }
    }
  }
  return best
}
export function grow(spots: Spot[], classes: number, o: Limits = {}, depth = 0): Node {
  const s = share(spots, classes), node: Node = { n: spots.length, share: s, impurity: (o.mess ?? gini)(s), depth }
  if (depth >= (o.depth ?? 99) || node.impurity < 1e-9 || spots.length < 2 * (o.leaf ?? 1)) return node
  const cut = bestCut(spots, classes, o)
  if (!cut) return node
  return { ...node, by: cut.by, at: cut.at, low: grow(spots.filter((p) => val(p, cut.by) <= cut.at), classes, o, depth + 1), high: grow(spots.filter((p) => val(p, cut.by) > cut.at), classes, o, depth + 1) }
}
export const drop = (t: Node, x: number, y: number): Node => (t.low && t.high ? drop((t.by ? y : x) <= t.at! ? t.low : t.high, x, y) : t)
export const leaves = (t: Node): number => (t.low && t.high ? leaves(t.low) + leaves(t.high) : 1)
export const deep = (t: Node): number => (t.low && t.high ? Math.max(deep(t.low), deep(t.high)) : t.depth)
export const treeModel = (t: Node): Model => (x, y) => drop(t, x, y).share

/** Many trees, each on its own draw with replacement. Also tells the error on the points a tree never saw. */
export function forest(spots: Spot[], classes: number, o: { trees: number; depth?: number; leaf?: number; seed?: number; one?: boolean; wild?: boolean }) {
  const dice = seeded(o.seed ?? 3), n = spots.length, seen: Set<number>[] = []
  const trees = Array.from({ length: o.trees }, () => { const pick = Array.from({ length: n }, () => Math.floor(dice() * n)); seen.push(new Set(pick)); return grow(pick.map((i) => spots[i]), classes, { depth: o.depth, leaf: o.leaf, dice: o.one ? dice : undefined, wild: o.wild && o.one }) })
  const model: Model = (x, y) => { const s = Array(classes).fill(0) as number[]; for (const t of trees) drop(t, x, y).share.forEach((v, i) => (s[i] += v / trees.length)); return s }
  let miss = 0, asked = 0
  spots.forEach((p, i) => { const s = Array(classes).fill(0) as number[]; let any = 0; trees.forEach((t, j) => { if (!seen[j].has(i)) { any++; drop(t, p.x, p.y).share.forEach((v, q) => (s[q] += v)) } }); if (any) { asked++; if (top(s) !== p.c) miss++ } })
  return { model, trees, out: asked ? miss / asked : NaN }
}

/** AdaBoost with stumps: every round looks harder at what went wrong. Two classes. */
export function ada(spots: Spot[], rounds: number, rate = 1) {
  let w = spots.map(() => 1 / spots.length)
  const team: { t: Node; say: number; err: number }[] = []
  for (let r = 0; r < rounds; r++) {
    const t = grow(spots.map((p, i) => ({ ...p, w: w[i] })), 2, { depth: 1 }), bad = spots.map((p) => top(drop(t, p.x, p.y).share) !== p.c), err = clip(add(w.filter((_, i) => bad[i])), 1e-6, 1 - 1e-6), say = rate * Math.log((1 - err) / err)
    team.push({ t, say, err })
    w = w.map((v, i) => (bad[i] ? v * Math.exp(say) : v))
    const all = add(w); w = w.map((v) => v / all)
  }
  const model: Model = (x, y) => { const s = [0, 0]; for (const q of team) s[top(drop(q.t, x, y).share)] += q.say; const all = add(s) || 1; return s.map((v) => v / all) }
  return { model, team, w }
}

/* Lines that give a chance. */
export const sigmoid = (t: number) => 1 / (1 + Math.exp(-t))
export const softmax = (s: number[], heat = 1) => { const m = Math.max(...s), e = s.map((v) => Math.exp((v - m) / heat)), all = add(e); return e.map((v) => v / all) }
const powers = (x: number, y: number, power: number) => { const [u, v] = [(x - 5) / 2.5, (y - 5) / 2.5], f = [1]; for (let d = 1; d <= power; d++) for (let i = 0; i <= d; i++) f.push(u ** (d - i) * v ** i); return f }
/** Straight or bent borders by gradient descent on the cross-entropy. `lambda`: the price on large weights. */
export function border(spots: Spot[], classes: number, o: { power?: number; lambda?: number; steps?: number } = {}): { model: Model; weights: number[][] } {
  const power = o.power ?? 1, X = spots.map((p) => powers(p.x, p.y, power)), m = X[0].length, W = Array.from({ length: classes }, () => Array(m).fill(0) as number[]), V = W.map((r) => r.map(() => 0)), rate = 0.6 / Math.sqrt(power)
  for (let s = 0; s < (o.steps ?? 500); s++) {
    const G = W.map((r) => r.map((w, j) => (j ? (o.lambda ?? 0) * w : 0)))
    X.forEach((f, i) => { const p = softmax(W.map((r) => add(r.map((w, j) => w * f[j])))); p.forEach((v, c) => { const e = (v - (c === spots[i].c ? 1 : 0)) / X.length; for (let j = 0; j < m; j++) G[c][j] += e * f[j] }) })
    // A little momentum gets the higher powers there sooner.
    W.forEach((r, c) => r.forEach((_, j) => { V[c][j] = 0.9 * V[c][j] - 0.1 * rate * 5 * clip(G[c][j], -2, 2); r[j] += V[c][j] }))
  }
  return { weights: W, model: (x, y) => { const f = powers(x, y, power); return softmax(W.map((r) => add(r.map((w, j) => w * f[j])))) } }
}

/* ---------- One number from one number: how many kilos after how much rain ---------- */

/** What is really behind the made-up rain data: much at first, then the drains are washed clean. */
export const washed = (mm: number) => 8 + 62 * (1 - Math.exp(-mm / 14)) - 0.35 * mm
export function days(n: number, noise = 6, seed = 1): P2[] { const dice = seeded(seed); return Array.from({ length: n }, (): P2 => { const x = 40 * dice(); return [x, washed(x) + noise * bell(dice)] }) }
export const rms = (l: number[]) => Math.sqrt(mean(l.map((v) => v * v)))

/** Solves a small symmetric system. */
export function solveSym(A: number[][], b: number[]) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    ;[M[c], M[p]] = [M[p], M[c]]
    if (Math.abs(M[c][c]) < 1e-14) continue
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k] }
  }
  return M.map((r, i) => (Math.abs(r[i]) < 1e-14 ? 0 : r[n] / r[i]))
}
/** Legendre polynomials: the same curves as plain powers, but the computer keeps its digits. */
const legendre = (u: number, d: number) => { const f = [1, u]; for (let k = 2; k <= d; k++) f.push(((2 * k - 1) * u * f[k - 1] - (k - 1) * f[k - 2]) / k); return f.slice(0, d + 1) }
/** The curve of power d with the smallest squares, with a price `lambda` on large numbers (not on the level). */
export function wiggle(pts: P2[], d: number, lambda = 0) {
  const X = pts.map(([x]) => legendre(x / 20 - 1, d)), A = Array.from({ length: d + 1 }, (_, i) => Array.from({ length: d + 1 }, (_, j) => mean(X.map((r) => r[i] * r[j])) + (i === j ? (i ? lambda : 0) + 1e-10 : 0))), w = solveSym(A, X[0].map((_, i) => mean(X.map((r, k) => r[i] * pts[k][1]))))
  return { w, f: (x: number) => add(legendre(x / 20 - 1, d).map((v, i) => v * w[i])) }
}

/* A tree that says a number: the average of the points in its leaf. */
export interface Step { mean: number; n: number; at?: number; low?: Step; high?: Step }
export function steps(pts: P2[], depth: number, leaf = 1): Step {
  const m = mean(pts.map((p) => p[1])), node: Step = { mean: m, n: pts.length }
  if (!depth || pts.length < 2 * leaf) return node
  const l = [...pts].sort((a, b) => a[0] - b[0]), all = add(l.map((p) => p[1])), sq = add(l.map((p) => p[1] ** 2))
  let best = Infinity, cut = -1, sum = 0
  for (let i = 1; i < l.length; i++) { sum += l[i - 1][1]; if (i < leaf || l.length - i < leaf || l[i][0] === l[i - 1][0]) continue; const c = sq - sum ** 2 / i - (all - sum) ** 2 / (l.length - i); if (c < best - 1e-12) { best = c; cut = i } }
  if (cut < 0 || best > sq - all ** 2 / l.length - 1e-9) return node
  return { ...node, at: (l[cut - 1][0] + l[cut][0]) / 2, low: steps(l.slice(0, cut), depth - 1, leaf), high: steps(l.slice(cut), depth - 1, leaf) }
}
export const says = (t: Step, x: number): number => (t.low && t.high ? says(x <= t.at! ? t.low : t.high, x) : t.mean)
export const plates = (t: Step): number => (t.low && t.high ? plates(t.low) + plates(t.high) : 1)
/** Gradient boosting: each small tree learns what the ones before it left over. */
export function leftovers(pts: P2[], trees: number, rate: number, depth: number, leaf = 1) {
  const team: Step[] = [], base = mean(pts.map((p) => p[1])), rest = pts.map((p) => p[1] - base)
  for (let i = 0; i < trees; i++) { const t = steps(pts.map((p, j): P2 => [p[0], rest[j]]), depth, leaf); team.push(t); pts.forEach((p, j) => (rest[j] -= rate * says(t, p[0]))) }
  return { base, team, rest, f: (x: number, upTo = trees) => base + rate * add(team.slice(0, upTo).map((t) => says(t, x))) }
}

/* ---------- Groups without names ---------- */
/** 0 four clouds, 1 two moons, 2 clouds of different size, 3 no groups at all, 4 three long ones. */
export function crowdOf(shape: number, n: number, seed = 1): P2[] {
  const dice = seeded(seed), g = () => bell(dice), in10 = (p: P2): P2 => [clip(p[0], 0.15, 9.85), clip(p[1], 0.15, 9.85)]
  return Array.from({ length: n }, (_, i): P2 => {
    if (shape === 1) { const t = Math.PI * dice(), s = i % 2 ? -1 : 1; return in10([5 + s * (-1.3 + 2.9 * Math.cos(t)) + 0.2 * g(), 5 + s * (-0.6 + 2.9 * Math.sin(t)) + 0.2 * g()]) }
    if (shape === 2) return in10(i % 10 < 7 ? [3.3 + 1.35 * g(), 5 + 1.6 * g()] : i % 10 < 9 ? [7.6 + 0.4 * g(), 7.4 + 0.4 * g()] : [7.8 + 0.35 * g(), 3.2 + 0.35 * g()])
    if (shape === 3) return [0.3 + 9.4 * dice(), 0.3 + 9.4 * dice()]
    if (shape === 4) { const c = i % 3, u = 1.9 * g(), v = 0.32 * g(); return in10([[3.6 + 0.9 * u - 0.4 * v, 6.9 + 0.4 * u + 0.9 * v], [5 + 0.9 * u - 0.4 * v, 5 + 0.4 * u + 0.9 * v], [6.4 + 0.9 * u - 0.4 * v, 3.1 + 0.4 * u + 0.9 * v]][c] as P2) }
    const m = [[2.4, 2.6], [7.4, 2.8], [2.8, 7.4], [7.2, 7.2]][i % 4]
    return in10([m[0] + 0.85 * g(), m[1] + 0.85 * g()])
  })
}
const d2 = (a: P2, b: P2) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
export const assign = (pts: P2[], mids: P2[]) => pts.map((p) => mids.reduce((b, m, i) => (d2(p, m) < d2(p, mids[b]) - 1e-12 ? i : b), 0))
export const recentre = (pts: P2[], of: number[], mids: P2[]) => mids.map((m, k): P2 => { const l = pts.filter((_, i) => of[i] === k); return l.length ? [mean(l.map((p) => p[0])), mean(l.map((p) => p[1]))] : m })
export const inertia = (pts: P2[], mids: P2[]) => add(pts.map((p) => Math.min(...mids.map((m) => d2(p, m)))))
export function settleDown(pts: P2[], start: P2[], most = 60) {
  let mids = start, of = assign(pts, mids), rounds = 0
  for (; rounds < most; rounds++) { const next = recentre(pts, of, mids), to = assign(pts, next); mids = next; if (to.every((v, i) => v === of[i])) break; of = to }
  return { mids, of, rounds: rounds + 1, inertia: inertia(pts, mids) }
}
/** Starting points far from each other (k-means++). */
export function farApart(pts: P2[], k: number, dice: () => number): P2[] {
  const mids = [pts[Math.floor(dice() * pts.length)]]
  while (mids.length < k) { const d = pts.map((p) => Math.min(...mids.map((m) => d2(p, m)))), all = add(d); let u = dice() * all, i = 0; while (i < pts.length - 1 && (u -= d[i]) > 0) i++; mids.push(pts[i]) }
  return mids
}
export const huddleBest = (pts: P2[], k: number, seed = 1, tries = 8) => Array.from({ length: tries }, (_, i) => settleDown(pts, farApart(pts, k, seeded(seed * 100 + i)))).reduce((a, b) => (b.inertia < a.inertia - 1e-9 ? b : a))
/** Average silhouette: +1 deep in its own group, 0 at a border, below 0 in the wrong one. */
export function silhouette(pts: P2[], of: number[]) {
  const groups = [...new Set(of)]
  if (groups.length < 2) return NaN
  return mean(pts.map((p, i) => { const to = (g: number) => { const l = pts.filter((_, j) => of[j] === g && j !== i); return l.length ? mean(l.map((q) => Math.sqrt(d2(p, q)))) : NaN }, a = to(of[i]); if (Number.isNaN(a)) return 0; const b = Math.min(...groups.filter((g) => g !== of[i]).map(to)); return (b - a) / Math.max(a, b) }))
}
/** Groups of any shape: dense pieces that touch. −1: belongs to none. */
export function islandsOf(pts: P2[], eps: number, min: number) {
  const nb = pts.map((p) => pts.flatMap((q, j) => (d2(p, q) <= eps * eps + 1e-12 ? [j] : []))), core = nb.map((l) => l.length >= min), of = pts.map(() => -1)
  let k = 0
  pts.forEach((_, i) => { if (!core[i] || of[i] >= 0) return; const todo = [i]; of[i] = k; while (todo.length) for (const j of nb[todo.pop()!]) if (of[j] < 0) { of[j] = k; if (core[j]) todo.push(j) } k++ })
  return { of, core, groups: k, odd: of.filter((v) => v < 0).length, cores: core.filter(Boolean).length }
}

/* ---------- Several bells on one line ---------- */
export interface Mix { w: number; m: number; s: number }
export const bellAt = (x: number, m: number, s: number) => Math.exp(-(((x - m) / s) ** 2) / 2) / (s * Math.sqrt(2 * Math.PI))
export const mixAt = (x: number, mix: Mix[]) => add(mix.map((b) => b.w * bellAt(x, b.m, b.s)))
export const loglik = (xs: number[], mix: Mix[]) => add(xs.map((x) => Math.log(Math.max(1e-300, mixAt(x, mix)))))
/** Whose is it? The share of each bell in every point. */
export const owes = (x: number, mix: Mix[]) => { const p = mix.map((b) => b.w * bellAt(x, b.m, b.s)), all = add(p) || 1; return p.map((v) => v / all) }
export function emStep(xs: number[], mix: Mix[], least = 0.15): Mix[] {
  const r = xs.map((x) => owes(x, mix))
  return mix.map((_, k) => { const n = add(r.map((q) => q[k])) + 1e-12, m = add(r.map((q, i) => q[k] * xs[i])) / n, v = add(r.map((q, i) => q[k] * (xs[i] - m) ** 2)) / n; return { w: n / xs.length, m, s: Math.max(least, Math.sqrt(v)) } })
}
export function em(xs: number[], start: Mix[], rounds: number) { let mix = start; for (let i = 0; i < rounds; i++) mix = emStep(xs, mix); return mix }
/** Weights in kilos of what the boat picked up: bags, bottles by the crate, wood. */
export function hauls(n: number, seed = 1) { const dice = seeded(seed); return Array.from({ length: n }, (_, i) => (i % 10 < 5 ? 2 + 0.5 * bell(dice) : i % 10 < 8 ? 5 + 0.8 * bell(dice) : 8.4 + 0.45 * bell(dice))) }

/* ---------- Main directions of many numbers ---------- */
/** Eigenvalues and eigenvectors of a symmetric matrix, largest first (Jacobi). */
export function mainAxes(A: number[][]) {
  const n = A.length, a = A.map((r) => [...r]), V: number[][] = A.map((_, i) => A.map((_, j) => (i === j ? 1 : 0)))
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] ** 2
    if (off < 1e-18) break
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-15) continue
      const t0 = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(t0 || 1) / (Math.abs(t0) + Math.sqrt(t0 * t0 + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c
      for (let k = 0; k < n; k++) { const [x, y] = [a[k][p], a[k][q]]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y }
      for (let k = 0; k < n; k++) { const [x, y] = [a[p][k], a[q][k]]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y }
      for (let k = 0; k < n; k++) { const [x, y] = [V[k][p], V[k][q]]; V[k][p] = c * x - s * y; V[k][q] = s * x + c * y }
    }
  }
  const order = a.map((_, i) => i).sort((i, j) => a[j][j] - a[i][i])
  return { size: order.map((i) => Math.max(0, a[i][i])), axes: order.map((i) => V.map((r) => r[i])) }
}
/** Current in the channel through a day, every hour: tide, a second tide, a slope from rain, and noise. Day 0 is a strange one if asked for. */
export const HOURS = 24
export function currents(n: number, noise = 0.05, seed = 1, strange = false) {
  const dice = seeded(seed)
  return Array.from({ length: n }, (_, d) => { const [a, b, c, e] = [0.6 + 0.15 * bell(dice), 0.9 * dice(), 0.18 + 0.05 * bell(dice), 0.12 * bell(dice)]; return Array.from({ length: HOURS }, (_, h) => a * Math.sin((2 * Math.PI * (h - 4 * b)) / 12.4) + c * Math.sin((2 * Math.PI * (h - 3)) / 24.8) + e * (h / 12 - 1) + noise * bell(dice) + (strange && d === 0 ? (h >= 10 && h <= 13 ? 0.5 : 0) : 0)) })
}
export function pca(rows: number[][]) {
  const n = rows[0].length, mid = Array.from({ length: n }, (_, j) => mean(rows.map((r) => r[j]))), Z = rows.map((r) => r.map((v, j) => v - mid[j])), C = mid.map((_, i) => mid.map((_, j) => mean(Z.map((r) => r[i] * r[j])))), { size, axes } = mainAxes(C), all = add(size)
  const notes = (r: number[], k: number) => axes.slice(0, k).map((a) => add(a.map((v, j) => v * (r[j] - mid[j])))), back = (z: number[]) => mid.map((m, j) => m + add(z.map((v, i) => v * axes[i][j])))
  return { mid, size, axes, part: size.map((v) => v / all), notes, back }
}
