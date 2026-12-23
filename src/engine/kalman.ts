/* The Kalman filter with matrices: the maths behind the pictures of robotics unit 8. */
import type { Range } from './chance'
import { seeded } from './filters'
import { anySetting, bell, judge, starts, within } from './longrun'
import { flip, mul, type Matrix } from './matrix'
import type { Verdict } from './nearest'
import type { Pt } from './plotModels'

type Set = Record<string, number>
type Window = [number, number]
const add = (a: Matrix, b: Matrix, k = 1): Matrix => a.map((row, i) => row.map((v, j) => v + k * b[i][j]))
const eye = (n: number): Matrix => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)
const rms = (l: number[]) => Math.sqrt(mean(l.map((v) => v * v)))

/** The inverse of a small matrix, by elimination. */
export function inverse(a: Matrix): Matrix {
  const n = a.length, m = a.map((row, i) => [...row, ...eye(n)[i]])
  for (let c = 0; c < n; c++) {
    let best = c
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[best][c])) best = r
    ;[m[c], m[best]] = [m[best], m[c]]
    const d = m[c][c]
    m[c] = m[c].map((v) => v / d)
    for (let r = 0; r < n; r++) if (r !== c) { const k = m[r][c]; if (k) m[r] = m[r].map((v, j) => v - k * m[c][j]) }
  }
  return m.map((row) => row.slice(n))
}

/** The law of motion for a place alone (1), with a speed (2), with an acceleration as well (3), and what an unknown push of spread q adds. */
export function motion(order: number, dt: number, q: number): { F: Matrix; Q: Matrix } {
  const F = [[1, dt, (dt * dt) / 2], [0, 1, dt], [0, 0, 1]].slice(0, order).map((r) => r.slice(0, order))
  // One step alone: the place itself is shoved. With a speed: a steady push for one tick. With an acceleration: it changes by q.
  const G = order === 1 ? [[1]] : order === 2 ? [[(dt * dt) / 2], [dt]] : [[(dt * dt) / 2], [dt], [1]]
  return { F, Q: mul(G, flip(G)).map((r) => r.map((v) => v * q * q)) }
}
export interface Gauss { x: Matrix; P: Matrix }
export const predict = (s: Gauss, F: Matrix, Q: Matrix, push?: Matrix): Gauss => ({ x: push ? add(mul(F, s.x), push) : mul(F, s.x), P: add(mul(mul(F, s.P), flip(F)), Q) })
export function update(s: Gauss, H: Matrix, R: Matrix, z: Matrix): Gauss & { y: Matrix; S: Matrix; K: Matrix; d2: number } {
  const y = add(z, mul(H, s.x), -1)
  const S = add(mul(mul(H, s.P), flip(H)), R)
  const K = mul(mul(s.P, flip(H)), inverse(S))
  const A = add(eye(s.x.length), mul(K, H), -1)
  return { x: add(s.x, mul(K, y)), P: add(mul(mul(A, s.P), flip(A)), mul(mul(K, R), flip(K))), y, S, K, d2: mul(mul(flip(y), inverse(S)), y)[0][0] }
}
/** One step back: what the later belief says about the earlier one. */
export function lookBack(now: Gauss, F: Matrix, ahead: Gauss, later: Gauss): Gauss {
  const C = mul(mul(now.P, flip(F)), inverse(ahead.P))
  return { x: add(now.x, mul(C, add(later.x, ahead.x, -1))), P: add(now.P, mul(mul(C, add(later.P, ahead.P, -1)), flip(C))) }
}

/* A boat, a sensor, and a filter with one, two or three numbers. */
export interface PilotSetup {
  /** What really happens: steady, stop (at tick `at`), turn, faster (`accel`), wave (`size`, `period`), pushed (random pushes of spread `push`). */
  course: 'steady' | 'stop' | 'turn' | 'faster' | 'wave' | 'pushed'
  /**
   * The truth: start, speed, at, accel, size, period, push, and `jog`: random steps of that spread on top, and `drift`: a current that carries the boat along as well. The sensor: noise, bias, echo (0 to 1: how much of its error it repeats).
   * The filter: order, q, r, x0, v0, p0, pv, u (a speed it is told), told (0 to 1: how much of the boat's own speed it is told, whatever that is at the time), gate (0: none), every (a reading every so many ticks), lag (ticks to look back, −1: none).
   * A second sensor: noise2, r2, every2, kind2 (0: place, 1: speed).
   */
  set: Set
  n: number
  dt: number
  seed: number
  sliders?: Range[]
  /** Ticks without a reading, from and to. */
  gap?: Window
  /** Wild readings: tick, and how far off. */
  wild?: [number, number][]
  /** Errors count from this tick on. */
  from?: number
  goal?: PilotGoal
}
export interface PilotGoal {
  text: string
  error?: Window
  speed?: Window
  inside?: Window
  nis?: Window
  lean?: Window
  echo?: Window
  worst?: Window
  lag?: Window
  claim?: Window
  thrown?: Window
  gain?: Window
  set?: Record<string, Window>
}
export interface Pilot {
  truth: Pt[]
  /** The speed the filter was told at every tick. */
  told: number[]
  z: (number | null)[]
  z2: (number | null)[]
  x: number[]
  v: number[]
  sx: number[]
  sv: number[]
  back?: number[]
  sback?: number[]
  y: (number | null)[]
  S: (number | null)[]
  K: number[]
  out: boolean[]
  error: number
  raw: number
  speed: number
  inside: number
  nis: number
  lean: number
  echo: number
  worst: number
  lag: number
  claim: number
  thrown: number
  /** The gain of the last reading that was taken in. */
  gain: number
}
export function pilot(p: PilotSetup, set: Set, seed = p.seed): Pilot {
  const s: Set = { start: 0, speed: 0, at: p.n / 2, accel: 0, size: 0, period: 20, push: 0, jog: 0, drift: 0, told: 0, noise: 1, bias: 0, echo: 0, order: 2, q: 0.1, v0: 0, p0: 10, pv: 3, u: 0, gate: 0, every: 1, lag: -1, noise2: 0, every2: 1, kind2: 0, ...p.set, ...set }
  const r = s.r ?? s.noise, r2 = s.r2 ?? s.noise2, { dt, n } = p
  const chance = seeded(seed), more = seeded(seed + 500), steps1 = seeded(seed + 900)
  const truth: Pt[] = []
  let [at, v, moved] = [s.start, s.speed, 0]
  const told: number[] = []
  for (let k = 1; k <= n; k++) {
    const t = k * dt, T = s.at * dt, before = at
    if (p.course === 'pushed') { const a = s.push * bell(more); at += v * dt + (a * dt * dt) / 2; v += a * dt }
    else if (p.course === 'steady') at = s.start + s.speed * t
    else if (p.course === 'stop') { at = s.start + s.speed * Math.min(t, T); v = t < T ? s.speed : 0 }
    else if (p.course === 'turn') { at = s.start + s.speed * (t < T ? t : 2 * T - t); v = t < T ? s.speed : -s.speed }
    else if (p.course === 'faster') { at = s.start + s.speed * t + (s.accel * t * t) / 2; v = s.speed + s.accel * t }
    else { const w = (2 * Math.PI) / (s.period * dt); at = s.start + s.speed * t + s.size * Math.sin(w * t); v = s.speed + s.size * w * Math.cos(w * t) }
    if (s.jog) moved += s.jog * bell(steps1)
    told.push(s.u + (s.told * (at - before)) / dt)
    truth.push([at + moved + s.drift * t, v + s.drift])
  }
  let e = 0
  const wild = new Map(p.wild)
  const z = truth.map(([x], i) => {
    e = s.echo * e + Math.sqrt(1 - s.echo * s.echo) * bell(chance)
    const k = i + 1
    return (k % s.every && s.every > 1) || (p.gap && k >= p.gap[0] && k <= p.gap[1]) ? null : x + s.bias + s.noise * e + (wild.get(k) ?? 0)
  })
  const z2 = truth.map((t, i) => { const g = bell(more); return s.noise2 > 0 && (i + 1) % s.every2 === 0 ? t[s.kind2] + s.noise2 * g : null })
  const order = s.order, { F, Q } = motion(order, dt, s.q)
  const H = [eye(order)[0]], push = (k: number) => eye(order).map((_, i) => [i ? 0 : told[k] * dt])
  const steps: { ahead: Gauss; now: Gauss }[] = []
  let now: Gauss = { x: [[s.x0 ?? s.start], [s.v0], [0]].slice(0, order), P: eye(order).map((row, i) => row.map((v) => v * [s.p0, s.pv, 1][i] ** 2)) }
  const o: Pilot = { truth, told, z, z2, x: [], v: [], sx: [], sv: [], y: [], S: [], K: [], out: [], error: 0, raw: 0, speed: 0, inside: 0, nis: 0, lean: 0, echo: 0, worst: 0, lag: 0, claim: 0, thrown: 0, gain: 0 }
  for (let k = 0; k < n; k++) {
    const ahead = predict(now, F, Q, push(k))
    now = ahead
    let [y, S, K, out]: [number | null, number | null, number, boolean] = [null, null, 0, false]
    if (z[k] !== null) {
      const u = update(now, H, [[r * r]], [[z[k]!]])
      ;[y, S, K] = [u.y[0][0], u.S[0][0], u.K[0][0]]
      out = s.gate > 0 && u.d2 > s.gate ** 2
      if (out) K = 0
      else now = u
    }
    if (z2[k] !== null) now = update(now, [eye(order)[Math.min(order - 1, s.kind2)]], [[r2 * r2]], [[z2[k]!]])
    steps.push({ ahead, now })
    o.x.push(now.x[0][0]); o.sx.push(Math.sqrt(now.P[0][0]))
    o.v.push(order > 1 ? now.x[1][0] : told[k]); o.sv.push(order > 1 ? Math.sqrt(now.P[1][1]) : 0)
    o.y.push(y); o.S.push(S); o.K.push(K); o.out.push(out)
  }
  if (s.lag >= 0) {
    o.back = []; o.sback = []
    for (let k = 0; k < n; k++) {
      const end = Math.min(n - 1, k + s.lag)
      let b = steps[end].now
      for (let j = end - 1; j >= k; j--) b = lookBack(steps[j].now, F, steps[j + 1].ahead, b)
      o.back.push(b.x[0][0]); o.sback.push(Math.sqrt(b.P[0][0]))
    }
  }
  const from = (p.from ?? 1) - 1, line = o.back ?? o.x
  const off = line.map((x, k) => x - truth[k][0])
  o.error = rms(off.slice(from))
  o.raw = rms(z.map((v, k) => (v === null ? null : v - truth[k][0])).slice(from).filter((v) => v !== null))
  o.speed = rms(o.v.map((v, k) => v + (order > 1 ? told[k] : 0) - truth[k][1]).slice(from))
  const seen = o.y.map((y, k) => (y === null || o.out[k] || k < from ? null : y / Math.sqrt(o.S[k]!))).filter((v) => v !== null)
  o.inside = 100 * mean(seen.map((d) => (Math.abs(d) <= 2 ? 1 : 0)))
  o.nis = mean(seen.map((d) => d * d))
  o.lean = mean(seen)
  o.echo = seen.slice(1).reduce((t, d, k) => t + d * seen[k], 0) / Math.max(1e-9, seen.reduce((t, d) => t + d * d, 0))
  o.worst = Math.max(...off.slice(from).map(Math.abs))
  o.lag = -mean(off.slice(-5))
  o.claim = (o.sback ?? o.sx).at(-1)!
  o.thrown = o.out.filter(Boolean).length
  o.gain = o.K.filter((k) => k > 0).at(-1) ?? 0
  return o
}
export function pilotSolved(p: PilotSetup, set: Set, seed = p.seed) {
  const g = p.goal
  if (!g) return false
  if (!Object.entries(g.set ?? {}).every(([k, w]) => within(set[k], w))) return false
  const t = pilot(p, set, seed)
  return (['error', 'speed', 'inside', 'nis', 'lean', 'echo', 'worst', 'lag', 'claim', 'thrown', 'gain'] as const).every((k) => within(t[k], g[k]))
}
export const pilotGoal = (p: PilotSetup): Verdict => judge(pilotSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => pilotSolved(p, set)))

/* When to look: the doubt doesn't depend on what the readings say, so a plan can be made before the trip. */
export interface ScheduleSetup {
  order: 1 | 2
  dt: number
  /** The spread of an unknown push, of a reading, and of the belief at the start (place, speed). */
  q: number
  r: number
  p0: Window
  /** 1: a reading at this tick, 0: none. */
  plan: string
  goal?: { text: string; reads?: Window; worst?: Window; end?: Window; from?: number }
}
export function schedule(p: ScheduleSetup, plan = p.plan) {
  const { F, Q } = motion(p.order, p.dt, p.q), H = [eye(p.order)[0]]
  let s: Gauss = { x: eye(p.order).map(() => [0]), P: eye(p.order).map((row, i) => row.map((v) => v * p.p0[i] ** 2)) }
  const line: Pt[] = [[0, p.p0[0]]], from = p.goal?.from ?? 0
  let worst = 0
  ;[...plan].forEach((c, i) => {
    s = predict(s, F, Q)
    const before = Math.sqrt(s.P[0][0])
    line.push([i + 1, before])
    if (i + 1 >= from) worst = Math.max(worst, before)
    if (c === '1') { s = update(s, H, [[p.r * p.r]], [[0]]); line.push([i + 1, Math.sqrt(s.P[0][0])]) }
  })
  return { line, worst, end: line.at(-1)![1], reads: [...plan].filter((c) => c === '1').length }
}
export const scheduleSolved = (p: ScheduleSetup, plan: string) => {
  if (!p.goal) return false
  const t = schedule(p, plan)
  return within(t.reads, p.goal.reads) && within(t.worst, p.goal.worst) && within(t.end, p.goal.end)
}
export const scheduleGoal = (p: ScheduleSetup): Verdict => judge(scheduleSolved(p, p.plan), () => {
  const n = p.plan.length
  for (let m = 0; m < 2 ** n; m++) if (scheduleSolved(p, m.toString(2).padStart(n, '0'))) return true
  return false
})

/* How large every matrix is, for n numbers in the state, m readings at a time, and k commands. */
export type Equation = 'state' | 'doubt' | 'surprise' | 'spread' | 'gain' | 'correct' | 'less'
export interface BlocksSetup {
  show: Equation[]
  sliders: Range[]
  set?: { n?: number; m?: number; k?: number }
  goal?: { text: string; n?: Window; m?: Window; k?: Window; gain?: Window; flip?: Window; doubt?: Window; sees?: Window }
}
export const sizes = (p: BlocksSetup, set: Set) => {
  const { n, m, k } = { n: 2, m: 1, k: 1, ...p.set, ...set }
  // The doubt is symmetric: only one half and the diagonal say something new.
  return { n, m, k, gain: n * m, flip: m, doubt: (n * (n + 1)) / 2, sees: m * n }
}
export const blocksSolved = (p: BlocksSetup, set: Set) => { const s = sizes(p, set); return !!p.goal && (['n', 'm', 'k', 'gain', 'flip', 'doubt', 'sees'] as const).every((k) => within(s[k], p.goal![k])) }
export const blocksGoal = (p: BlocksSetup): Verdict => judge(blocksSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => blocksSolved(p, set)))

/* A whole trip as weights on springs: every reading and every step pulls at a place. */
export interface Spring {
  /** Between place a and place b (b − a should be `z`), or from the ground to place a (which should be at `z`). */
  a: number
  b?: number
  z: number
  /** The spread: a small one makes a stiff spring. A setting of the same name as `sd` goes first. */
  sd: number | string
  /** Not there at the start. */
  off?: boolean
  /** Can't be taken out. */
  fixed?: boolean
}
export interface SpringsSetup {
  places: number
  springs: Spring[]
  sliders?: Range[]
  goal?: { text: string; free?: boolean; count?: Window; place?: number; at?: Window; spread?: Window; worst?: Window }
}
export const springsStart = (p: SpringsSetup) => p.springs.map((s) => !s.off)
export function rest(p: SpringsSetup, on: boolean[], set: Set) {
  const n = p.places, A: Matrix = Array.from({ length: n }, () => Array<number>(n).fill(0)), b: Matrix = Array.from({ length: n }, () => [0])
  const sd = (s: Spring) => (typeof s.sd === 'number' ? s.sd : set[s.sd])
  p.springs.forEach((s, i) => {
    if (!on[i]) return
    const w = 1 / sd(s) ** 2
    A[s.a][s.a] += w
    if (s.b === undefined) b[s.a][0] += w * s.z
    else { A[s.b][s.b] += w; A[s.a][s.b] -= w; A[s.b][s.a] -= w; b[s.a][0] -= w * s.z; b[s.b][0] += w * s.z }
  })
  // A group of places with no spring to the ground can slide, and then there's no single answer.
  const group = Array.from({ length: n }, (_, i) => i)
  const root = (i: number): number => (group[i] === i ? i : root(group[i]))
  p.springs.forEach((s, i) => { if (on[i] && s.b !== undefined) group[root(s.a)] = root(s.b) })
  const held = Array.from({ length: n }, (_, i) => p.springs.some((s, k) => on[k] && s.b === undefined && root(s.a) === root(i)))
  const free = held.some((h) => !h)
  if (free) return { x: undefined, sd: undefined, held, free, energy: NaN, pull: [], stretch: [] }
  const P = inverse(A), x = mul(P, b).map((r) => r[0])
  const stretch = p.springs.map((s, i) => (on[i] ? (s.b === undefined ? x[s.a] - s.z : x[s.b] - x[s.a] - s.z) : 0))
  const pull = p.springs.map((s, i) => (on[i] ? (stretch[i] / sd(s)) ** 2 / 2 : 0))
  return { x, sd: P.map((r, i) => Math.sqrt(r[i])), held, free, energy: pull.reduce((t, v) => t + v, 0), pull, stretch }
}
export function springsSolved(p: SpringsSetup, on: boolean[], set: Set) {
  const g = p.goal
  if (!g) return false
  const t = rest(p, on, set)
  if (g.free !== undefined && g.free !== t.free) return false
  if (!within(on.filter(Boolean).length, g.count)) return false
  if (g.at || g.spread || g.worst) return !t.free && within(t.x![g.place ?? 0], g.at) && within(t.sd![g.place ?? 0], g.spread) && within(Math.max(...t.sd!), g.worst)
  return true
}
export const springsGoal = (p: SpringsSetup): Verdict => judge(springsSolved(p, springsStart(p), starts(p.sliders)), () => {
  const loose = p.springs.flatMap((s, i) => (s.fixed ? [] : [i]))
  for (let m = 0; m < 2 ** loose.length; m++) {
    const on = p.springs.map((_, i) => !loose.includes(i) || !!((m >> loose.indexOf(i)) & 1))
    if (anySetting(p.sliders, (set) => springsSolved(p, on, set))) return true
  }
  return false
})

/* Something thrown, and a camera: where will it come down? */
export interface TossSetup {
  /** Metres and seconds. The truth: speed, angle, height, drag (per metre). */
  set: Set
  dt: number
  seed: number
  sliders?: Range[]
  /** seen: how many pictures the filter has got. The filter: q (m/s²), r. g is known. */
  goal?: { text: string; seen?: Window; spread?: Window; miss?: Window; covers?: boolean; set?: Record<string, Window> }
}
export function toss(p: TossSetup, set: Set, seed = p.seed) {
  const s: Set = { speed: 12, angle: 45, height: 1.5, drag: 0, noise: 0.2, q: 0.1, seen: 5, gap: 0, ...p.set, ...set }
  const g = 9.81, dt = p.dt, chance = seeded(seed), r = s.r ?? s.noise
  const a = (s.angle * Math.PI) / 180
  const path: Pt[] = [[0, s.height]]
  let [x, y, vx, vy] = [0, s.height, s.speed * Math.cos(a), s.speed * Math.sin(a)]
  const land = { x: 0, t: 0 }
  const fine = 200
  for (let k = 0; !land.t && k < 400; k++) {
    for (let i = 0; i < fine; i++) {
      const h = dt / fine, v = Math.hypot(vx, vy), y0 = y, x0 = x
      vx -= s.drag * v * vx * h; vy -= (g + s.drag * v * vy) * h
      x += vx * h; y += vy * h
      if (y <= 0) { const f = y0 / (y0 - y); land.x = x0 + f * (x - x0); land.t = k * dt + (i + f) * h; break }
    }
    if (!land.t) path.push([x, y])
  }
  const seen = path.map(([u, v]): Pt => [u + s.noise * bell(chance), v + s.noise * bell(chance)])
  const n = Math.min(Math.round(s.seen), path.length)
  const { F, Q } = motion(2, dt, s.q), H = [[1, 0]], R = [[r * r]]
  const fall = [[(-g * dt * dt) / 2], [-g * dt]]
  let [X, Y]: Gauss[] = [0, 1].map((i) => ({ x: [[seen[0][i]], [0]], P: [[r * r, 0], [0, 400]] }))
  const track: Pt[] = [[X.x[0][0], Y.x[0][0]]]
  for (let k = 1; k < n; k++) {
    X = update(predict(X, F, Q), H, R, [[seen[k][0]]])
    Y = update(predict(Y, F, Q, fall), H, R, [[seen[k][1]]])
    track.push([X.x[0][0], Y.x[0][0]])
  }
  // From here the filter only predicts: fine steps down to the water.
  const now = (n - 1) * dt
  const [px, pvx, py, pvy] = [X.x[0][0], X.x[1][0], Y.x[0][0], Y.x[1][0]]
  const left = (pvy + Math.sqrt(Math.max(0, pvy * pvy + 2 * g * Math.max(0, py)))) / g
  const ahead = Array.from({ length: 41 }, (_, i): Pt => { const t = (left * i) / 40; return [px + pvx * t, py + pvy * t - (g * t * t) / 2] })
  const spot = px + pvx * left
  // The spread at the landing: the doubt in x carried on, plus the doubt in the time of landing times the speed along the ground.
  const grow = (P: Matrix, q: number) => P[0][0] + 2 * left * P[0][1] + left * left * P[1][1] + (q * q * dt * left ** 3) / 3
  const down = Math.max(0.5, g * left - pvy)
  const sd = Math.sqrt(grow(X.P, s.q) + (pvx / down) ** 2 * grow(Y.P, s.q))
  return { path, land: land.x, seen, n, all: path.length, track, ahead, spot, sd, miss: spot - land.x, now, left, time: land.t }
}
export function tossSolved(p: TossSetup, set: Set, seed = p.seed) {
  const g = p.goal
  if (!g) return false
  if (!Object.entries(g.set ?? {}).every(([k, w]) => within(set[k], w))) return false
  const t = toss(p, set, seed)
  return within(t.n, g.seen) && within(t.sd, g.spread) && within(Math.abs(t.miss), g.miss) && (g.covers === undefined || g.covers === Math.abs(t.miss) <= 2 * t.sd)
}
export const tossGoal = (p: TossSetup): Verdict => judge(tossSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => tossSolved(p, set)))

/* Several spots on the radar, and only one of them is the boat: you decide which. */
export interface SuspectsSetup {
  /** The belief at the start: place and speed, east and north, and how unsure. */
  start: [number, number, number, number]
  p0: number
  pv: number
  q: number
  r: number
  dt: number
  /** For every look: all spots. */
  looks: Pt[][]
  /** Which spot is the boat (−1: it was missed). */
  boat: number[]
  view: { x: Window; y: Window }
  gate: number
  goal: { text: string; right: number }
}
export interface Suspected { E: Gauss; N: Gauss; picks: number[]; line: Pt[] }
export const suspectsStart = (p: SuspectsSetup): Suspected => {
  const P = [[p.p0 ** 2, 0], [0, p.pv ** 2]]
  return { E: { x: [[p.start[0]], [p.start[2]]], P }, N: { x: [[p.start[1]], [p.start[3]]], P }, picks: [], line: [[p.start[0], p.start[1]]] }
}
/** What the filter expects at the next look, and how far off a spot may be (one spread). */
export function suspectsAhead(p: SuspectsSetup, s: Suspected) {
  const { F, Q } = motion(2, p.dt, p.q)
  const [E, N] = [predict(s.E, F, Q), predict(s.N, F, Q)]
  return { E, N, at: [E.x[0][0], N.x[0][0]] as Pt, spread: Math.sqrt(E.P[0][0] + p.r ** 2) }
}
export const spreadsTo = (p: SuspectsSetup, s: Suspected, spot: Pt) => { const a = suspectsAhead(p, s); return Math.hypot(spot[0] - a.at[0], spot[1] - a.at[1]) / a.spread }
export function suspectsPick(p: SuspectsSetup, s: Suspected, pick: number): Suspected {
  const a = suspectsAhead(p, s), spot = p.looks[s.picks.length][pick]
  const one = (g: Gauss, z: number) => (spot ? update(g, [[1, 0]], [[p.r ** 2]], [[z]]) : g)
  const [E, N] = [one(a.E, spot?.[0]), one(a.N, spot?.[1])]
  return { E, N, picks: [...s.picks, pick], line: [...s.line, [E.x[0][0], N.x[0][0]]] }
}
export const suspectsRight = (p: SuspectsSetup, s: Suspected) => s.picks.filter((k, i) => k === p.boat[i]).length
export const suspectsSolved = (p: SuspectsSetup, s: Suspected) => s.picks.length === p.looks.length && suspectsRight(p, s) >= p.goal.right
/** Solvable if the nearest spot inside the gate is always the boat. */
export const suspectsGoal = (p: SuspectsSetup): Verdict => judge(suspectsSolved(p, suspectsStart(p)), () => {
  let s = suspectsStart(p)
  for (const spots of p.looks) {
    const far = spots.map((spot) => spreadsTo(p, s, spot)), best = Math.min(...far)
    s = suspectsPick(p, s, best <= p.gate ? far.indexOf(best) : -1)
  }
  return suspectsSolved(p, s)
})

/* Many trips, one filter: is it as good as it says? */
export interface FleetSetup {
  /** The truth: push (m/s²), noise (m). The filter: q, r. */
  set: Set
  runs: number
  n: number
  dt: number
  seed: number
  sliders?: Range[]
  goal?: { text: string; inside?: Window; average?: Window; error?: Window }
}
export function fleet(p: FleetSetup, set: Set, seed = p.seed) {
  const s: Set = { push: 0.2, noise: 2, q: 0.2, r: 2, p0: 2, pv: 1, ...p.set, ...set }
  const { F, Q } = motion(2, p.dt, s.q), H = [[1, 0]], R = [[s.r * s.r]], { dt, n, runs } = p
  // The doubt is the same in every run, so it is worked out once.
  let P: Matrix = [[s.p0 ** 2, 0], [0, s.pv ** 2]]
  const plan = Array.from({ length: n }, () => {
    const a = predict({ x: [[0], [0]], P }, F, Q), u = update(a, H, R, [[0]])
    P = u.P
    return { K: [u.K[0][0], u.K[1][0]], P: u.P, back: inverse(u.P) }
  })
  const off: number[][] = [], nees: number[] = Array<number>(n).fill(0)
  for (let i = 0; i < runs; i++) {
    const c = seeded(seed * 1000 + i)
    // Only the error matters: e = belief − truth.
    let [e, f] = [s.p0 * bell(c), s.pv * bell(c)]
    off.push(plan.map(({ K, back }, k) => {
      const a = s.push * bell(c)
      const [e1, f1] = [e + dt * f - (a * dt * dt) / 2, f - a * dt]
      const y = s.noise * bell(c) - e1
      ;[e, f] = [e1 + K[0] * y, f1 + K[1] * y]
      nees[k] += (back[0][0] * e * e + 2 * back[0][1] * e * f + back[1][1] * f * f) / runs
      return e
    }))
  }
  const room = 2 * Math.sqrt(4 / runs)
  const later = nees.slice(Math.floor(n / 3))
  return { off, sd: plan.map((q) => Math.sqrt(q.P[0][0])), nees, band: [2 - room, 2 + room] as Window, inside: 100 * mean(nees.map((v) => (Math.abs(v - 2) <= room ? 1 : 0))), average: mean(later), error: rms(off.flatMap((l) => l.slice(Math.floor(n / 3)))) }
}
export function fleetSolved(p: FleetSetup, set: Set, seed = p.seed) {
  if (!p.goal) return false
  const t = fleet(p, set, seed)
  return within(t.inside, p.goal.inside) && within(t.average, p.goal.average) && within(t.error, p.goal.error)
}
export const fleetGoal = (p: FleetSetup): Verdict => judge(fleetSolved(p, starts(p.sliders)), () => anySetting(p.sliders, (set) => fleetSolved(p, set)))
