/* Drawing the map: cells, sonar cones, landmarks, springs, and plans on it. The maths behind the pictures of robotics unit 11, second part. */
import type { Range } from './chance'
import { seeded } from './filters'
import { anySetting, bell, judge, settings, starts, within } from './longrun'
import { flip, mul, type Matrix } from './matrix'
import type { Verdict } from './nearest'
import type { Pt } from './plotModels'
import { ashore, cast, harbourRound, harbourStart, poseOf, seen, wrap, type HarbourName, type Pose } from './where'

type Set = Record<string, number>
type Window = [number, number]
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0)
const deg = Math.PI / 180
const held = (s: Set, want?: Record<string, Window>) => Object.entries(want ?? {}).every(([k, w]) => within(s[k], w))
export const chanceOf = (l: number) => 1 / (1 + Math.exp(-l))
export const oddsOf = (p: number) => Math.log(p / (1 - p))

/* A harbour drawn cell by cell, sweep after sweep. */
export interface GridmapSetup {
  map: HarbourName
  truth: Pose
  max: number
  /** Size of a cell in metres. */
  cell: number
  /** k: sweeps so far. hit: what one echo makes of an unknown cell, in percent. free: the same for a cell the beam went through. noise: spread of a beam, m. lean: degrees the heading drifts from sweep to sweep. boats 1: another boat crosses. beams. */
  set: Set
  sliders?: Range[]
  seed: number
  /** Draws the real harbour as an outline. */
  outline?: boolean
  goal?: { text: string; /** Cells the map gets wrong, in percent of those it is sure of. */ wrong?: Window; /** Cells it is sure of, in percent of the water and its edge. */ known?: Window; set?: Record<string, Window> }
}
export const gridmapSet = (p: GridmapSetup, set: Set): Set => ({ k: 1, hit: 70, free: 35, noise: 0.15, lean: 0, boats: 0, beams: 72, ...p.set, ...set })
/** The poses of a trip through the harbour. */
export function trip(map: HarbourName, truth: Pose, k: number): Pose[] {
  const p = { map, truth, max: 30, seed: 1, set: { n: 1, beams: 1 } }, out: Pose[] = [poseOf(truth)]
  let q = harbourStart(p)
  while (out.length < k) { q = harbourRound(p, {}, q); out.push(q.at) }
  return out
}
export function gridmapAt(p: GridmapSetup, set: Set = {}) {
  const s = gridmapSet(p, set), n = Math.round(60 / p.cell), dice = seeded(p.seed), log = new Float64Array(n * n)
  const up = oddsOf(s.hit / 100), down = oddsOf(s.free / 100), poses = trip(p.map, p.truth, s.k)
  const id = (e: number, m: number) => { const [i, j] = [Math.floor((e + 30) / p.cell), Math.floor((m + 30) / p.cell)]; return i < 0 || j < 0 || i >= n || j >= n ? -1 : j * n + i }
  const other = (k: number): Pt => [-14 + 3.2 * k, -1 + 1.1 * k], rays: { end: Pt; far: boolean }[] = []
  poses.forEach((at, k) => {
    const said = new Map<number, 'hit' | 'free'>(), [bx, by] = other(k)
    for (let i = 0; i < s.beams; i++) {
      const a = (2 * Math.PI * i) / s.beams, h = at[2] + a
      let z = cast(p.map, at[0], at[1], h, p.max)
      // Another boat, two metres across, in the way.
      if (s.boats) { const [dx, dy] = [bx - at[0], by - at[1]], along = dx * Math.sin(h) + dy * Math.cos(h), side = Math.abs(dx * Math.cos(h) - dy * Math.sin(h)); if (along > 1 && side < 1.2 && along < z) z = along }
      const far = z >= p.max
      if (!far) z += s.noise * bell(dice)
      const lay = h + s.lean * k * deg, end = far ? p.max : z
      if (k === poses.length - 1) rays.push({ end: [at[0] + end * Math.sin(lay), at[1] + end * Math.cos(lay)], far })
      for (let d = 0; d < end - p.cell * 0.6; d += p.cell / 3) { const c = id(at[0] + d * Math.sin(lay), at[1] + d * Math.cos(lay)); if (c >= 0 && !said.has(c)) said.set(c, 'free') }
      if (!far) { const c = id(at[0] + (z + 0.05) * Math.sin(lay), at[1] + (z + 0.05) * Math.cos(lay)); if (c >= 0) said.set(c, 'hit') }
    }
    for (const [c, what] of said) log[c] += what === 'hit' ? up : down
  })
  let [sure, wrong, open] = [0, 0, 0]
  const land = Array.from(log, (_, c) => {
    // Land if most of the cell is: nine points in it.
    let t = 0
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (ashore(p.map, -30 + ((c % n) + (i + 0.5) / 3) * p.cell, -30 + (Math.floor(c / n) + (j + 0.5) / 3) * p.cell)) t++
    return t / 9
  })
  land.forEach((q, c) => { if (q < 0.5) open++; const v = chanceOf(log[c]); if (v > 0.8 || v < 0.2) { sure++; if ((v > 0.8 && q === 0 && !beside(land, c, n)) || (v < 0.2 && q === 1)) wrong++ } })
  return { s, n, log, land, poses, rays, at: poses.at(-1)!, other: s.boats ? other(s.k - 1) : null, known: (100 * [...log].filter((v, c) => land[c] < 0.5 && chanceOf(v) < 0.2).length) / open, wrong: (100 * wrong) / Math.max(1, sure), wrongCells: wrong }
}
const beside = (land: number[], c: number, n: number) => [-1, 0, 1].some((i) => [-n, 0, n].some((j) => (land[c + i + j] ?? 0) >= 0.5))
export function gridmapSolved(p: GridmapSetup, set: Set) {
  const g = p.goal
  if (!g) return false
  const q = gridmapAt(p, set)
  return within(q.wrong, g.wrong) && within(q.known, g.known) && held(q.s, g.set)
}
export const gridmapGoal = (p: GridmapSetup): Verdict => judge(gridmapSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => gridmapSolved(p, set)))

/* A sonar with a wide cone goes past a wall with a gap. */
export interface HatchSetup {
  /** Rows from top to bottom, # wall. The boat passes below them. */
  wall: string[]
  /** Metres per cell. */
  cell: number
  /** The boat's distance below the lowest row, and the gap between two pings, in metres. */
  below: number
  gap: number
  /** wide: the full opening of the cone in degrees. k: pings. way: 0 cell by cell, 1 the likeliest whole map. hit, free: percent, as before. */
  set: Set
  sliders?: Range[]
  goal?: { text: string; /** Cells of the gap that the map shows as open, in percent. */ open?: Window; /** Wall cells shown as wall, in percent. */ firm?: Window; set?: Record<string, Window> }
}
export function hatchAt(p: HatchSetup, set: Set = {}) {
  const s: Set = { wide: 30, k: 12, way: 0, hit: 70, free: 35, ...p.set, ...set }, [h, w] = [p.wall.length, p.wall[0].length]
  const mid = (c: number): Pt => [((c % w) + 0.5) * p.cell, (h - Math.floor(c / w) - 0.5) * p.cell], cells = Array.from({ length: h * w }, (_, c) => c)
  const real = cells.map((c) => p.wall[Math.floor(c / w)][c % w] === '#')
  const pings = Array.from({ length: s.k }, (_, i) => {
    const x = (w * p.cell) / 2 + (i - (s.k - 1) / 2) * p.gap
    const inside = cells.map((c) => { const [a, b] = mid(c); return { c, d: Math.hypot(a - x, b + p.below), t: Math.abs(Math.atan2(a - x, b + p.below)) / deg } }).filter((q) => q.t <= s.wide / 2).sort((a, b) => a.d - b.d)
    return { x, inside, z: inside.find((q) => real[q.c])?.d ?? Infinity }
  })
  const log = cells.map(() => 0), half = p.cell * 0.75
  for (const g of pings) for (const q of g.inside) { if (Math.abs(q.d - g.z) <= half) log[q.c] += oddsOf(s.hit / 100); else if (q.d < g.z) log[q.c] += oddsOf(s.free / 100) }
  // The likeliest whole map: begin with the map made cell by cell, flip any cell that makes the pings fit better.
  const best = log.map((v) => v > 0)
  if (s.way) {
    const miss = (g: (typeof pings)[number]) => { const d = g.inside.find((q) => best[q.c])?.d ?? Infinity; return d === g.z ? 0 : !Number.isFinite(d) || !Number.isFinite(g.z) ? 40 : Math.min(40, 0.5 * ((d - g.z) / (0.15 * p.cell)) ** 2) }
    const sees = cells.map((c) => pings.filter((g) => g.inside.some((q) => q.c === c && q.d <= g.z + half)))
    for (let round = 0, moved = true; moved && round < 12; round++) {
      moved = false
      for (const c of cells) {
        if (!sees[c].length) continue
        const before = sum(sees[c].map(miss))
        best[c] = !best[c]
        if (sum(sees[c].map(miss)) < before - 1e-9) moved = true
        else best[c] = !best[c]
      }
    }
  }
  const heard = cells.map((c) => pings.some((g) => g.inside.some((q) => q.c === c && q.d <= g.z + half)))
  const shown = cells.map((c) => (s.way ? (best[c] ? 0.97 : heard[c] ? 0.03 : 0.5) : chanceOf(log[c])))
  // The gap: water cells in the lowest row that has wall.
  const row = p.wall.findLastIndex((l) => l.includes('#')), gapCells = cells.filter((c) => Math.floor(c / w) === row && !real[c]), firm = cells.filter((c) => Math.floor(c / w) === row && real[c] && heard[c])
  return { s, w, h, real, pings, shown, open: (100 * gapCells.filter((c) => shown[c] < 0.5).length) / Math.max(1, gapCells.length), firm: (100 * firm.filter((c) => shown[c] > 0.5).length) / Math.max(1, firm.length) }
}
export function hatchSolved(p: HatchSetup, set: Set) {
  const g = p.goal, q = hatchAt(p, set)
  return !!g && within(q.open, g.open) && within(q.firm, g.firm) && held(q.s, g.set)
}
export const hatchGoal = (p: HatchSetup): Verdict => judge(hatchSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => hatchSolved(p, set)))

/* A boat and posts on one line. Nobody knows where the posts are. */
export interface PostsSetup {
  posts: { name: string; at: number }[]
  /** Metres per drive, spread of a drive, spread of a look. */
  step: number
  sd: number
  sr: number
  /** Spread of a post before it has been seen. */
  big?: number
  goal?: { text: string; /** Largest spread, by name; "boat" for the boat. */ sd?: Record<string, number>; presses?: number; /** Least correlation of two names. */ tied?: [string, string, number] }
}
export interface PostsState { m: number[]; P: Matrix; at: number; n: number; drives: number; seen: number[]; last?: string }
const add = (A: Matrix, B: Matrix, k = 1): Matrix => A.map((r, i) => r.map((v, j) => v + k * B[i][j]))
/** One Kalman update with a single number: rows of H, reading minus forecast, and the reading's variance. */
export function lookOnce(m: number[], P: Matrix, H: number[], e: number, R: number) {
  const PH = P.map((r) => sum(r.map((v, j) => v * H[j]))), S = sum(H.map((v, i) => v * PH[i])) + R, K = PH.map((v) => v / S)
  return { m: m.map((v, i) => v + K[i] * e), P: P.map((r, i) => r.map((v, j) => v - K[i] * PH[j])), K, S }
}
export const postsStart = (p: PostsSetup): PostsState => ({ m: [0, ...p.posts.map(() => 0)], P: [0, ...p.posts.map(() => (p.big ?? 100) ** 2)].map((v, i, l) => l.map((_, j) => (i === j ? v : 0))), at: 0, n: 0, drives: 0, seen: [] })
export function postsDrive(p: PostsSetup, q: PostsState): PostsState {
  const P = q.P.map((r) => [...r])
  P[0][0] += p.sd ** 2
  return { ...q, m: [q.m[0] + p.step, ...q.m.slice(1)], P, at: q.at + p.step, n: q.n + 1, drives: q.drives + 1, last: `Drove ${p.step} m.` }
}
export function postsLook(p: PostsSetup, q: PostsState, k: number): PostsState {
  const H = q.m.map((_, i) => (i === 0 ? -1 : i === k + 1 ? 1 : 0)), z = p.posts[k].at - q.at
  const u = lookOnce(q.m, q.P, H, z - (q.m[k + 1] - q.m[0]), p.sr ** 2)
  return { ...q, m: u.m, P: u.P, n: q.n + 1, seen: q.seen.includes(k) ? q.seen : [...q.seen, k], last: `Looked at ${p.posts[k].name}: ${z} m away.` }
}
export const postsTie = (P: Matrix, i: number, j: number) => (P[i][i] <= 0 || P[j][j] <= 0 ? 0 : P[i][j] / Math.sqrt(P[i][i] * P[j][j]))
export function postsSolved(p: PostsSetup, q: PostsState) {
  const g = p.goal, id = (name: string) => (name === 'boat' ? 0 : 1 + p.posts.findIndex((k) => k.name === name))
  if (!g || !q.n) return false
  return Object.entries(g.sd ?? {}).every(([k, v]) => Math.sqrt(q.P[id(k)][id(k)]) <= v + 1e-9) && q.n <= (g.presses ?? Infinity) && (!g.tied || postsTie(q.P, id(g.tied[0]), id(g.tied[1])) >= g.tied[2])
}
export const postsGoal = (p: PostsSetup): Verdict => judge(postsSolved(p, postsStart(p)), () => {
  let list = [postsStart(p)]
  for (let i = 0; i < Math.min(9, p.goal!.presses ?? 9); i++) {
    list = list.flatMap((q) => [postsDrive(p, q), ...p.posts.map((_, k) => postsLook(p, q, k))])
    if (list.some((q) => postsSolved(p, q))) return true
    if (list.length > 3000) list = list.sort((a, b) => sum(a.P.map((r, j) => Math.sqrt(r[j]))) - sum(b.P.map((r, j) => Math.sqrt(r[j])))).slice(0, 400)
  }
  return false
})

/* A trip along a round with landmarks nobody knew: one table for the boat and all of them. */
export interface SlamSetup {
  r: number
  marks: Pt[]
  /** A round of so many steps, from the start back to it: radii of the oval. */
  round: [number, number]
  steps: number
  /** k: steps so far. sight: how far it sees, m. sr, sb: spreads of a distance (m) and a bearing (°). sw: spread of a turn, ° per step. sd: of a way, in %. known 0: old landmarks aren't recognised after `gap` steps out of sight. */
  set: Set
  sliders?: Range[]
  seed: number
  goal?: { text: string; boat?: Window; worst?: Window; /** Mean correlation of the landmarks, 0 to 1. */ tied?: Window; set?: Record<string, Window> }
}
export interface SlamFrame { at: Pose; m: number[]; P: Matrix; ids: number[]; saw: number[] }
export function slamRun(p: SlamSetup, set: Set = {}): SlamFrame[] {
  const s: Set = { sight: 9, sr: 0.3, sb: 2, sw: 1.5, sd: 4, known: 1, laps: 1, ...p.set, ...set }, dice = seeded(p.seed), [a, b] = p.round
  const spot = (t: number): Pt => [a * Math.sin(t), -b * Math.cos(t)], N = p.steps
  const place = (i: number): Pose => { const t = (2 * Math.PI * i) / N, [x, y] = spot(t), [u, v] = spot(t + 0.01); return [x, y, Math.atan2(u - x, v - y)] }
  let m: number[] = [...place(0)], P: Matrix = [0, 1, 2].map(() => [0, 0, 0]), ids: number[] = [], at = place(0)
  const last = new Map<number, number>(), out: SlamFrame[] = []
  const step = (i: number) => {
    if (i) {
      const next = place(i), way = Math.hypot(next[0] - at[0], next[1] - at[1]), turn1 = wrap(Math.atan2(next[0] - at[0], next[1] - at[1]) - at[2]), turn2 = wrap(next[2] - at[2] - turn1)
      const [sw, sl] = [s.sw * deg, (s.sd / 100) * way], [t1, l, t2] = [turn1 + 0.7 * sw * bell(dice), way + sl * bell(dice), turn2 + 0.7 * sw * bell(dice)]
      const h = m[2] + t1, F: Matrix = m.map((_, r) => m.map((_, c) => (r === c ? 1 : 0)))
      F[0][2] = l * Math.cos(h); F[1][2] = -l * Math.sin(h)
      m = [m[0] + l * Math.sin(h), m[1] + l * Math.cos(h), h + t2, ...m.slice(3)]
      const G = [[l * Math.cos(h), Math.sin(h), 0], [-l * Math.sin(h), Math.cos(h), 0], [1, 0, 1]], Q = mul(mul(G, [[0.49 * sw * sw, 0, 0], [0, sl * sl, 0], [0, 0, 0.49 * sw * sw]]), flip(G))
      P = mul(mul(F, P), flip(F))
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) P[r][c] += Q[r][c]
      at = next
    }
    const saw: number[] = []
    p.marks.forEach((q, k) => {
      const real = seen(at, q)
      if (real.d > s.sight) return
      saw.push(k)
      const [d, g] = [real.d + s.sr * bell(dice), real.b + s.sb * deg * bell(dice)], R = [s.sr ** 2, (s.sb * deg) ** 2]
      // Not recognised after a long time out of sight: it goes on the chart a second time.
      const key = !s.known && last.has(k) && i - last.get(k)! > N / 3 ? k + 100 : ids.includes(k + 100) ? k + 100 : k
      last.set(k, i)
      let j = ids.indexOf(key)
      if (j < 0) {
        const h = m[2] + g, n = m.length, A: Matrix = [[1, 0, d * Math.cos(h)], [0, 1, -d * Math.sin(h)]], B: Matrix = [[Math.sin(h), d * Math.cos(h)], [Math.cos(h), -d * Math.sin(h)]]
        const cross = mul(A, P.slice(0, 3)), own = add(mul(mul(A, P.slice(0, 3).map((r) => r.slice(0, 3))), flip(A)), mul(mul(B, [[R[0], 0], [0, R[1]]]), flip(B)))
        m = [...m, m[0] + d * Math.sin(h), m[1] + d * Math.cos(h)]
        P = [...P.map((r, c) => [...r, cross[0][c], cross[1][c]]), [...cross[0], ...own[0]], [...cross[1], ...own[1]]]
        ids = [...ids, key]; j = ids.length - 1
        if (P.length !== n + 2) throw new Error('size')
        return
      }
      const x = 3 + 2 * j
      for (const what of [0, 1] as const) {
        const [e, n] = [m[x] - m[0], m[x + 1] - m[1]], q2 = e * e + n * n, w = Math.sqrt(q2), H = m.map(() => 0)
        if (what === 0) { H[0] = -e / w; H[1] = -n / w; H[x] = e / w; H[x + 1] = n / w } else { H[0] = -n / q2; H[1] = e / q2; H[2] = -1; H[x] = n / q2; H[x + 1] = -e / q2 }
        const u = lookOnce(m, P, H, what === 0 ? d - w : wrap(g - (Math.atan2(e, n) - m[2])), R[what])
        m = u.m; P = u.P
      }
    })
    out.push({ at, m, P, ids, saw })
  }
  for (let i = 0; i <= N * s.laps; i++) step(i)
  return out
}
/** The long and the short spread of a 2 by 2 block, and the turn of the long one (radians, anticlockwise from east). */
export function oval(P: Matrix, i: number) {
  const [a, b, c] = [P[i][i], P[i][i + 1], P[i + 1][i + 1]], m = (a + c) / 2, d = Math.hypot((a - c) / 2, b)
  return { long: Math.sqrt(Math.max(0, m + d)), short: Math.sqrt(Math.max(0, m - d)), turn: 0.5 * Math.atan2(2 * b, a - c) }
}
export function slamAt(p: SlamSetup, set: Set = {}, run = slamRun(p, set)) {
  const k = Math.min(run.length - 1, Math.round(set.k ?? p.set.k ?? run.length - 1)), q = run[k]
  const marks = q.ids.map((id, j) => ({ id, at: [q.m[3 + 2 * j], q.m[4 + 2 * j]] as Pt, ...oval(q.P, 3 + 2 * j) })), boat = oval(q.P, 0)
  const n = q.ids.length, ties: number[] = []
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) for (const o of [0, 1]) ties.push(Math.abs(postsTie(q.P, 3 + 2 * i + o, 3 + 2 * j + o)))
  return { k, q, marks, boat, worst: Math.max(0, ...marks.map((m) => m.long)), tied: ties.length ? sum(ties) / ties.length : 0, off: Math.hypot(q.m[0] - q.at[0], q.m[1] - q.at[1]) }
}
export function slamSolved(p: SlamSetup, set: Set, run?: SlamFrame[]) {
  const g = p.goal
  if (!g) return false
  const q = slamAt(p, set, run)
  return within(q.boat.long, g.boat) && within(q.worst, g.worst) && within(q.tied, g.tied) && held({ ...p.set, ...set }, g.set)
}
export const slamGoal = (p: SlamSetup): Verdict => judge(slamSolved(p, starts(p.sliders)), () => {
  // The run is the same for every k, so it's made once for each setting of the others.
  const rest = p.sliders?.filter((s) => s.param !== 'k'), k = p.sliders?.find((s) => s.param === 'k')
  return anySetting(rest, (set) => { const run = slamRun(p, set); return (k ? settings([k]) : [{}]).some((v) => slamSolved(p, { ...set, ...v }, run)) })
})

/* Poses and landmarks with springs between them. Take one out, and its neighbours get tied to each other. */
export interface WebSetup {
  nodes: { name: string; at: Pt; kind: 'pose' | 'mark' }[]
  links: [number, number][]
  /** Only nodes of this kind may be taken out. */
  only?: 'pose' | 'mark'
  goal?: { text: string; /** Nodes left. */ left?: number; /** At most so many springs were added on the way. */ added?: number; /** At most so many steps of arithmetic. */ work?: number }
}
export interface WebState { gone: number[]; links: [number, number][]; added: number; work: number; fresh: [number, number][] }
export const webStart = (p: WebSetup): WebState => ({ gone: [], links: p.links, added: 0, work: 0, fresh: [] })
const same = ([a, b]: [number, number], [c, d]: [number, number]) => (a === c && b === d) || (a === d && b === c)
export function webTake(q: WebState, i: number): WebState {
  if (q.gone.includes(i)) return q
  const near = [...new globalThis.Set(q.links.filter((l) => l.includes(i)).map(([a, b]) => (a === i ? b : a)))], left = q.links.filter((l) => !l.includes(i))
  const fresh: [number, number][] = near.flatMap((a, x) => near.slice(x + 1).map((b): [number, number] => [a, b])).filter((l) => !left.some((k) => same(k, l)))
  return { gone: [...q.gone, i], links: [...left, ...fresh], added: q.added + fresh.length, work: q.work + (near.length + 1) ** 2, fresh }
}
export const webMay = (p: WebSetup, i: number) => !p.only || p.nodes[i].kind === p.only
export function webSolved(p: WebSetup, q: WebState) {
  const g = p.goal
  return !!g && q.gone.length > 0 && p.nodes.length - q.gone.length <= (g.left ?? Infinity) && q.added <= (g.added ?? Infinity) && q.work <= (g.work ?? Infinity)
}
/** The share of the table that isn't empty, in percent, with the nodes that are left. */
export const webFull = (p: WebSetup, q: WebState) => { const n = p.nodes.length - q.gone.length; return n ? (100 * (n + 2 * q.links.length)) / (n * n) : 0 }
export const webGoal = (p: WebSetup): Verdict => judge(webSolved(p, webStart(p)), () => {
  // What is left depends only on which nodes are gone, so the best way to each set is enough.
  let level = new Map<string, WebState>([['', webStart(p)]])
  for (let step = 0; step < p.nodes.length; step++) {
    const next = new Map<string, WebState>()
    for (const q of level.values()) p.nodes.forEach((_, i) => {
      if (q.gone.includes(i) || !webMay(p, i)) return
      const t = webTake(q, i), key = [...t.gone].sort((a, b) => a - b).join(), old = next.get(key)
      if (!old || (p.goal?.work !== undefined ? t.work < old.work : t.added < old.added)) next.set(key, t)
    })
    if ([...next.values()].some((q) => webSolved(p, q))) return true
    level = next
  }
  return false
})

/* A plan for every place: the value of each cell, and the way it points. */
export interface PolicySetup {
  /** Rows from top to bottom: # land, G goal, X rocks, . water. */
  rows: string[]
  /** slip: percent of the moves that go off to the left or the right. cost: of one step. keep: discount per step, percent. rounds. */
  set: Set
  sliders?: Range[]
  pay: { G: number; X: number }
  start: [number, number]
  goal?: { text: string; value?: Window; /** Length of the way that follows the arrows, in steps. */ way?: Window; /** The way passes this cell. */ over?: [number, number]; set?: Record<string, Window> }
}
const WAYS: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]]
export function policyAt(p: PolicySetup, set: Set = {}) {
  const s: Set = { slip: 0, cost: 1, keep: 100, rounds: 100, ...p.set, ...set }, [h, w] = [p.rows.length, p.rows[0].length]
  const what = (x: number, y: number) => p.rows[y]?.[x] ?? '#', id = (x: number, y: number) => y * w + x, end = (c: string) => c === 'G' || c === 'X'
  let V = p.rows.flatMap((r) => [...r].map(() => 0))
  const to = (x: number, y: number, d: number) => { const [a, b] = [x + WAYS[d][0], y + WAYS[d][1]]; return what(a, b) === '#' ? [x, y] : [a, b] }
  // Entering a cell pays what it pays; the trip ends at the goal and on the rocks.
  const worth = (x: number, y: number, v: number[]) => { const c = what(x, y); return end(c) ? p.pay[c as 'G' | 'X'] : (s.keep / 100) * v[id(x, y)] }
  const act = (x: number, y: number, d: number, v: number[]) => sum([[d, 1 - s.slip / 100], [(d + 1) % 4, s.slip / 200], [(d + 3) % 4, s.slip / 200]].map(([k, q]) => (q ? q * worth(...(to(x, y, k) as [number, number]), v) : 0))) - s.cost
  let last = 0
  for (let i = 0; i < s.rounds; i++) {
    const next = V.map((v, c) => { const [x, y] = [c % w, Math.floor(c / w)], q = what(x, y); return q === '#' || end(q) ? v : Math.max(...WAYS.map((_, d) => act(x, y, d, V))) })
    const change = Math.max(...next.map((v, c) => Math.abs(v - V[c])))
    V = next; last = i + 1
    if (change < 1e-9) break
  }
  const arrow = V.map((_, c) => { const [x, y] = [c % w, Math.floor(c / w)], q = what(x, y); if (q === '#' || end(q) || s.rounds < 1) return -1; const a = WAYS.map((_, d) => act(x, y, d, V)), m = Math.max(...a); return a.every((v) => Math.abs(v - m) < 1e-9) ? -1 : a.findIndex((v) => v > m - 1e-9) })
  const way: [number, number][] = [p.start]
  for (let i = 0; i < 60; i++) { const [x, y] = way.at(-1)!, d = arrow[id(x, y)]; if (d < 0) break; way.push(to(x, y, d) as [number, number]); if (end(what(...way.at(-1)!))) break }
  return { s, w, h, V, arrow, way, last, there: what(...way.at(-1)!) === 'G', value: V[id(...p.start)], act: (x: number, y: number) => WAYS.map((_, d) => act(x, y, d, V)) }
}
export function policySolved(p: PolicySetup, set: Set) {
  const g = p.goal, q = policyAt(p, set)
  return !!g && within(q.value, g.value) && (!g.way || (q.there && within(q.way.length - 1, g.way))) && (!g.over || q.way.some(([x, y]) => x === g.over![0] && y === g.over![1])) && held(q.s, g.set)
}
export const policyGoal = (p: PolicySetup): Verdict => judge(policySolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => policySolved(p, set)))

/* A way across a bay. Out on the water the doubt grows, near a light it shrinks. */
export interface CoastSetup {
  r: number
  from: Pt
  to: Pt
  lights: Pt[]
  /** Points the way bends at. They can be dragged. */
  bends: Pt[]
  /** sight: how far a light helps, m. grow: spread added per √m, m. fix: spread of a fix off a light. door: half the width of the harbour mouth. */
  set: Set
  sliders?: Range[]
  goal?: { text: string; spread?: Window; long?: Window; safe?: Window }
}
export function coastAt(p: CoastSetup, bends: Pt[], set: Set = {}) {
  const s: Set = { sight: 6, grow: 0.5, fix: 0.8, door: 2, ...p.set, ...set }, pts = [p.from, ...bends, p.to], way: { at: Pt; sd: number; seen: boolean }[] = [{ at: p.from, sd: 0.3, seen: false }]
  let long = 0, v = 0.09
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.5))
    for (let k = 1; k <= n; k++) {
      const at: Pt = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], d = l / n
      v += s.grow ** 2 * d; long += d
      const near = p.lights.some((q) => Math.hypot(q[0] - at[0], q[1] - at[1]) <= s.sight)
      // While a light is in sight there's a fix every metre.
      if (near) v = 1 / (1 / v + d / s.fix ** 2)
      way.push({ at, sd: Math.sqrt(v), seen: near })
    }
  }
  const x = s.door / Math.sqrt(v)
  return { s, way, long, spread: Math.sqrt(v), safe: 100 * erf(x / Math.SQRT2) }
}
/** Share of a bell within x·√2 spreads of the middle. */
const erf = (x: number) => { const t = 1 / (1 + 0.3275911 * x); return 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x) }
export const coastSolved = (p: CoastSetup, bends: Pt[], set: Set = {}) => { const g = p.goal, q = coastAt(p, bends, set); return !!g && within(q.spread, g.spread) && within(q.long, g.long) && within(q.safe, g.safe) }
export const coastGoal = (p: CoastSetup): Verdict => judge(coastSolved(p, p.bends, starts(p.sliders)), () => {
  const line = Array.from({ length: 2 * Math.floor(p.r / 2) + 1 }, (_, i) => 2 * (i - Math.floor(p.r / 2))), spots = line.flatMap((x) => line.map((y): Pt => [x, y]))
  const good = p.bends.length === 1 ? spots.map((q) => [q]) : spots.flatMap((a) => spots.map((b) => [a, b]))
  return good.some((b) => coastSolved(p, b, starts(p.sliders)))
})

/* A map of places and the ways between them: tap a route together. */
export interface PlacesSetup {
  places: { name: string; at: Pt }[]
  /** From place, to place, metres. The last number may be left out: then it's as long as drawn, one unit being 10 m. */
  ways: [number, number, number?][]
  from: number
  to: number
  /** Ways that are shut, by their number. */
  shut?: number[]
  goal?: { text: string; metres?: Window; stops?: Window }
}
export const wayLong = (p: PlacesSetup, w: number) => { const [a, b, l] = p.ways[w], [q, r] = [p.places[a].at, p.places[b].at]; return l ?? Math.round(10 * Math.hypot(q[0] - r[0], q[1] - r[1])) }
/** The way between two places, if there is an open one. */
export const wayOf = (p: PlacesSetup, a: number, b: number) => p.ways.findIndex(([c, d], i) => !p.shut?.includes(i) && ((c === a && d === b) || (c === b && d === a)))
export const routeLong = (p: PlacesSetup, route: number[]) => route.slice(1).reduce((s, b, i) => s + wayLong(p, wayOf(p, route[i], b)), 0)
export const placesSolved = (p: PlacesSetup, route: number[]) => { const g = p.goal; return !!g && route.length > 1 && route.at(-1) === p.to && within(routeLong(p, route), g.metres) && within(route.length - 1, g.stops) }
/** The shortest route by Dijkstra's rule, and how many places had to be looked at. */
export function shortest(p: PlacesSetup) {
  const far = p.places.map((_, i) => (i === p.from ? 0 : Infinity)), before = p.places.map(() => -1), done = new Set<number>()
  while (!done.has(p.to)) {
    const i = far.reduce((b, v, k) => (!done.has(k) && (b < 0 || v < far[b]) ? k : b), -1)
    if (i < 0 || far[i] === Infinity) return null
    done.add(i)
    p.places.forEach((_, j) => { const w = wayOf(p, i, j); if (w >= 0 && far[i] + wayLong(p, w) < far[j]) { far[j] = far[i] + wayLong(p, w); before[j] = i } })
  }
  const route = [p.to]
  while (route[0] !== p.from) route.unshift(before[route[0]])
  return { route, long: far[p.to], looked: done.size }
}
export const placesGoal = (p: PlacesSetup): Verdict => judge(placesSolved(p, [p.from]), () => {
  const walk = (route: number[]): boolean => placesSolved(p, route) || p.places.some((_, j) => !route.includes(j) && wayOf(p, route.at(-1)!, j) >= 0 && walk([...route, j]))
  return walk([p.from])
})
