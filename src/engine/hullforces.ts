/* Forces on a hull: what a slanting stream does, how a ship turns, and how motors share a load. Lengths in metres from the middle, ahead and to starboard positive. */
import type { Range } from './chance'
import { anySetting, judge, starts } from './longrun'
import type { Pt } from './plotModels'
import { met, RAD, type Pic } from './sea'

type Set = Record<string, number>
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/* ---------- A hull in a slanting stream, and after a nudge ---------- */
export interface SlantSetup extends Pic { view: 'flow' | 'nudge'; r?: number }
/** Straight-line numbers of a small boat: 50 kg, 70 kg more water sideways than ahead. fin: area aft in cm². cg: weight ahead of the middle, m. kr: what a gyro adds against turning, N m s. */
export function slantAt(p: SlantSetup, vals: Set) {
  const s = { U: 1.5, beta: 10, fin: 0, cg: 0, kr: 0, T: 40, ...p.set, ...vals }, { U } = s, m = 50, more = 70, lift = 0.5 * 1025 * (s.fin / 1e4) * 3 * U, at = -0.9
  const Yv = -50 * U - lift, Nv = -more * U - at * lift, Yr = -5 * U - at * lift, Nr = -15 * U - at * at * lift - s.kr
  const C = Yv * (Nr - m * s.cg * U) + Nv * (m * U - Yr)
  // Sideways through the water, to starboard if the stream comes from starboard.
  const v = U * Math.sin(s.beta * RAD), side = Yv * v, hull = -more * U * v, fin = -at * lift * v
  const out = { hull, fin, moment: hull + fin, side, C: C / 1000, steady: C > 0 ? 1 : 0, off: 0, wide: 0 }
  const way: { at: Pt; h: number }[] = []
  if (p.view === 'nudge') {
    // Weight and moment of inertia with the water that goes along; at large turn rates the drag grows.
    let [e, n, h, vv, r] = [0, 0, 0, 0, 8 * RAD]
    const dt = 0.02, a = m + 75, b = m * s.cg, I = 34, det = a * I - b * b
    for (let i = 0; i <= s.T / dt; i++) {
      if (i % 25 === 0) way.push({ at: [e, n], h })
      const Y = Yv * vv + (Yr - m * U) * r - 60 * vv * Math.abs(vv), N = Nv * vv + (Nr - m * s.cg * U) * r - 60 * r * Math.abs(r)
      vv += (dt * (I * Y - b * N)) / det; r += (dt * (a * N - b * Y)) / det; h += dt * r
      e += dt * (U * Math.sin(h) + vv * Math.cos(h)); n += dt * (U * Math.cos(h) - vv * Math.sin(h))
    }
    out.off = Math.abs(h) / RAD; out.wide = Math.abs(r) / RAD
  }
  return { s, way, out }
}

/* ---------- A ship turns ---------- */
export interface CircleSetup extends Pic { view: 'track' | 'start' }
/** An invented harbour ferry. All in ship lengths and the time she takes for one length. */
export const FERRY = { L: 20, U: 5, mv: 0.015, iz: 0.0009, Yv: -0.012, Yr: -0.005, Yd: -0.0028, Nv: -0.003, Nr: -0.0018, Nd: 0.0014, Yvv: -0.18, Nrr: -0.0012, slow: 0.9 }
export function circleAt(p: CircleSetup, vals: Set) {
  const s = { rudder: 20, T: 60, side: 1, ...p.set, ...vals }, f = FERRY, d = Math.sin(s.rudder * RAD), unit = f.L / f.U, dt = 0.01
  let [x, y, h, u, v, r] = [0, 0, 0, 1, 0, 0], kick = 0, first = 0
  const film: { t: number; at: Pt; h: number; drift: number; pivot: number; rate: number; speed: number; v: number; stern: Pt }[] = []
  const N = Math.round(s.T / unit / dt)
  let advance = 0, transfer = NaN, tactical = NaN, big = 0
  for (let i = 0; i <= N; i++) {
    const deg = h / RAD
    if (i % 10 === 0) film.push({ t: i * dt * unit, at: [y * f.L, x * f.L], h, drift: -Math.atan2(v, u) / RAD, pivot: Math.abs(r) > 1e-6 ? -v / r : 0, rate: (r / RAD) / unit, speed: u * f.U, v: v * f.U, stern: [(y - Math.sin(h) / 2) * f.L, (x - Math.cos(h) / 2) * f.L] })
    if (y < kick) { kick = y; first = i * dt * unit }
    if (deg < 90) { advance = x; transfer = y } if (deg < 180) tactical = y
    big = Math.max(big, y)
    const q = s.side * d * u * u, w = Math.hypot(u, v)
    const Y = (f.Yv * v + f.Yr * r) * u + f.Yd * q + f.Yvv * v * Math.abs(v), M = (f.Nv * v + f.Nr * r) * u + f.Nd * d * u * u + f.Nrr * r * Math.abs(r)
    v += (dt * Y) / f.mv; r += (dt * M) / f.iz; u += dt * (0.3 * (1 - u * u) - f.slow * r * r * w * 0.8)
    h += dt * r; x += dt * (u * Math.cos(h) - v * Math.sin(h)); y += dt * (u * Math.sin(h) + v * Math.cos(h))
  }
  const e = film.at(-1)!, turned = h / RAD
  return { film, out: { kick: -kick * f.L, stern: -Math.min(...film.map((q) => q.stern[0])), first, advance: turned >= 90 ? advance * f.L : Infinity, transfer: turned >= 90 ? transfer * f.L : Infinity, tactical: turned >= 180 ? tactical * f.L : Infinity, drift: e.drift, pivot: e.pivot * f.L, rate: e.rate, speed: e.speed, radius: Math.hypot(e.speed, e.v) / (e.rate * RAD), lost: 100 * (1 - e.speed / f.U), rudder: s.rudder } }
}

/* ---------- Motors share a load ---------- */
export interface Motor { name: string; at: Pt; /** Which way it pushes, degrees from ahead, clockwise. */ dir: number; max: number; min: number }
export interface ShareSetup extends Pic { motors: Motor[]; /** Which wishes count: ahead and turning, or sideways as well. */ wishes: 'XN' | 'XYN'; /** Shows everything the motors can do together. */ plane?: { X: number; N: number } }
/** What a motor does to the boat: ahead, to starboard, and turning to starboard. */
export const effect = (m: Motor): [number, number, number] => { const [c, s] = [Math.cos(m.dir * RAD), Math.sin(m.dir * RAD)], tidy = (v: number) => (Math.abs(v) < 1e-12 ? 0 : v); return [tidy(c), tidy(s), tidy(m.at[0] * s - m.at[1] * c)] }
function solve(A: number[][], b: number[]) {
  const M = A.map((r, i) => [...r, b[i]]), n = b.length
  for (let i = 0; i < n; i++) {
    const p = M.reduce((best, r, k) => (k >= i && Math.abs(r[i]) > Math.abs(M[best][i]) ? k : best), i); [M[i], M[p]] = [M[p], M[i]]
    if (Math.abs(M[i][i]) < 1e-9) return null
    for (let k = 0; k < n; k++) if (k !== i) { const q = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= q * M[i][j] }
  }
  return M.map((r, i) => r[n] / r[i])
}
/** The cheapest shares that give the wish: weights say how much each motor minds. */
export function shares(motors: Motor[], wish: number[], rows: number[], weight: number[]) {
  const B = rows.map((r) => motors.map((m) => effect(m)[r])), A = B.map((a) => B.map((b) => a.reduce((s, v, i) => s + (v * b[i]) / weight[i], 0))), l = solve(A, wish)
  return l && motors.map((_, i) => B.reduce((s, r, k) => s + r[i] * l[k], 0) / weight[i])
}
export function shareAt(p: ShareSetup, vals: Set) {
  // rule: 0 cut each motor off at its limit, 1 shrink the whole order, 2 turning first (two motors only). w1, w2, …: weights.
  const s = { X: 0, Y: 0, N: 0, rule: 0, ...p.set, ...vals } as Set, rows = p.wishes === 'XN' ? [0, 2] : [0, 1, 2], wish = rows.map((r) => [s.X, s.Y, s.N][r])
  const raw = shares(p.motors, wish, rows, p.motors.map((_, i) => s[`w${i + 1}`] ?? 1))
  const cut = (f: number, m: Motor) => clamp(f, m.min, m.max)
  let given = (raw ?? p.motors.map(() => 0)).map((f, i) => cut(f, p.motors[i]))
  if (raw && s.rule === 1) { const k = Math.min(1, ...raw.map((f, i) => (f > p.motors[i].max ? p.motors[i].max / f : f < p.motors[i].min ? p.motors[i].min / f : 1))); given = raw.map((f) => f * k) }
  if (s.rule === 2) {
    const [a, b] = p.motors, arm = Math.abs(a.at[1]), most = arm * (a.max - a.min), N = clamp(s.N, -most, most), half = Math.abs(N) / (2 * arm), X = clamp(s.X, 2 * (a.min + half), 2 * (a.max - half))
    given = [cut(X / 2 + N / (2 * arm), a), cut(X / 2 - N / (2 * arm), b)]
  }
  const got = [0, 1, 2].map((r) => p.motors.reduce((t, m, i) => t + effect(m)[r] * given[i], 0))
  const out: Set = { X: got[0], Y: got[1], N: got[2], power: given.reduce((t, f) => t + Math.abs(f) ** 1.5, 0), top: Math.max(...given.map(Math.abs)), lost: Math.hypot(...rows.map((r, k) => got[r] - wish[k])), possible: raw ? 1 : 0, dX: Math.abs(got[0] - s.X), dN: Math.abs(got[2] - s.N) }
  given.forEach((f, i) => { out[`f${i + 1}`] = f; out[`r${i + 1}`] = raw?.[i] ?? NaN })
  return { s, raw, given, got, out }
}
/** The corners of everything the motors can do together, in the plane of push ahead and turning moment. */
export function everything(motors: Motor[]): Pt[] {
  // Adding up intervals in different directions: walk round the edge, motor by motor in order of direction.
  const parts = motors.map((m) => { const [x, , n] = effect(m); return n > 0 || (n === 0 && x > 0) ? { x, n, lo: m.min, hi: m.max } : { x: -x, n: -n, lo: -m.max, hi: -m.min } }).sort((a, b) => Math.atan2(a.n, a.x) - Math.atan2(b.n, b.x))
  let at: Pt = [parts.reduce((s, q) => s + q.x * q.lo, 0), parts.reduce((s, q) => s + q.n * q.lo, 0)]
  const out: Pt[] = [at]
  for (const side of [1, -1]) for (const q of parts) { at = [at[0] + side * q.x * (q.hi - q.lo), at[1] + side * q.n * (q.hi - q.lo)]; out.push(at) }
  return out.slice(0, -1)
}
const goalOf = <P extends Pic & { sliders?: Range[] }>(p: P, run: (p: P, v: Set) => { out: Set }) => { const ok = (v: Set) => met(p.goal, run(p, v).out, { ...p.set, ...v }); return judge(ok(starts(p.sliders)), () => anySetting(p.sliders, ok)) }
export const slantGoal = (p: SlantSetup) => goalOf(p, slantAt)
export const circleGoal = (p: CircleSetup) => goalOf(p, circleAt)
export const shareGoal = (p: ShareSetup) => goalOf(p, shareAt)
