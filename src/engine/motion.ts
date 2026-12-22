/*
 * Things that move by a rule: dx/dt = f(x). Used by the phase portrait, the pole plane and several
 * plots. Everything here is plain numbers, so the answers in lessons can be tested against it.
 */

export type Vec2 = [number, number]
type Params = Record<string, number>
type Rule = (x: number, y: number, p: Params) => Vec2

export interface Range {
  label: string
  min: number
  max: number
  unit?: string
}
export interface Flow {
  f: Rule
  x: Range
  y: Range
  /** Default settings; a lesson or a slider can change them. */
  p: Params
  /** How long a motion is followed, in the flow's own time. */
  T: number
  time: string
  /** Something like energy: never negative, zero at rest. */
  energy?: (x: number, y: number, p: Params) => number
  /** The picture beside the portrait: what the state looks like in the real world. */
  scene?: 'hull' | 'pendulum'
}

const RAD = Math.PI / 180
const G = 9.81

/** One small step of a moving state, by the classic fourth-order rule. */
export function rk4<T extends number[]>(f: (x: T) => T, x: T, h: number): T {
  const add = (a: T, b: T, s: number) => a.map((v, i) => v + s * b[i]) as T
  const k1 = f(x)
  const k2 = f(add(x, k1, h / 2))
  const k3 = f(add(x, k2, h / 2))
  const k4 = f(add(x, k3, h))
  return x.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) as T
}

export const FLOWS = {
  /** A boat pushed off the jetty: metres out, metres a second, drag c (1/s), thrust u (m/s²). */
  coast: {
    f: (_x, v, p) => [v, p.u - p.c * v],
    x: { label: 'Distance from the jetty', min: 0, max: 12, unit: 'm' },
    y: { label: 'Speed', min: -2, max: 2, unit: 'm/s' },
    p: { c: 0.25, u: 0 },
    T: 30,
    time: 's',
  },
  /** A boat rolling: lean in degrees, roll rate in degrees a second. Period P, damping ratio z. */
  roll: {
    f: (a, r, p) => {
      const w = (2 * Math.PI) / p.P
      return [r, (-w * w * Math.sin(a * RAD)) / RAD - 2 * p.z * w * r]
    },
    x: { label: 'Lean', min: -60, max: 60, unit: '°' },
    y: { label: 'Roll rate', min: -200, max: 200, unit: '°/s' },
    p: { P: 1.6, z: 0.06 },
    T: 12,
    time: 's',
    energy: (a, r, p) => ((2 * Math.PI) / p.P) ** 2 * (1 - Math.cos(a * RAD)) + (r * RAD) ** 2 / 2,
    scene: 'hull',
  },
  /** A stick balanced on its end, in scaled time: 0 is upright, π hangs down. Friction c. */
  pendulum: {
    f: (a, r, p) => [r, Math.sin(a) - p.c * r],
    x: { label: 'Angle from upright', min: -7, max: 7, unit: 'rad' },
    y: { label: 'Rate', min: -3, max: 3 },
    p: { c: 0.3 },
    T: 40,
    time: '',
    energy: (a, r) => 1 + Math.cos(a) + (r * r) / 2,
    scene: 'pendulum',
  },
  /** Any linear system in two states. */
  linear: {
    f: (x, y, p) => [p.a * x + p.b * y, p.c * x + p.d * y],
    x: { label: 'x₁', min: -1, max: 1 },
    y: { label: 'x₂', min: -1, max: 1 },
    p: { a: 0, b: 1, c: -1, d: 0 },
    T: 20,
    time: '',
  },
  /** The oscillator of Åström & Murray eq. 5.6: every motion ends on the unit circle. */
  cycle: {
    f: (x, y) => [y + x * (1 - x * x - y * y), -x + y * (1 - x * x - y * y)],
    x: { label: 'x₁', min: -2, max: 2 },
    y: { label: 'x₂', min: -2, max: 2 },
    p: {},
    T: 25,
    time: '',
  },
  /** Hares and lynxes, Åström & Murray eq. 4.32, years. */
  lynx: {
    f: (h, l, p) => [p.r * h * (1 - h / p.k) - (p.a * h * l) / (p.c + h), (p.b * p.a * h * l) / (p.c + h) - p.d * l],
    x: { label: 'Hares', min: 0, max: 130 },
    y: { label: 'Lynxes', min: 0, max: 90 },
    p: { a: 3.2, b: 0.6, c: 50, d: 0.56, k: 125, r: 1.6 },
    T: 70,
    time: 'years',
  },
  /** A large ship steering, Åström & Murray ex. 5.8. Sideways speed, turn rate; the unit of time is one ship length sailed. Rudder in degrees. */
  tanker: {
    f: (v, r, p) => [-0.6 * v - 0.3 * r - 2 * v * Math.abs(v) + 0.1 * p.rudder * RAD, -5 * v - 2 * r - 0.8 * p.rudder * RAD],
    x: { label: 'Sideways speed', min: -0.15, max: 0.15 },
    y: { label: 'Turn rate', min: -0.4, max: 0.4 },
    p: { rudder: 0 },
    T: 80,
    time: 'lengths',
  },
  /** A boat with its weight near the metacentre: GM and BM in cm, radius of gyration 0.35 m, wall-sided formula. */
  loll: {
    f: (a, r, p) => {
      const t = Math.tan(a * RAD)
      return [r, (-(G / 0.35 ** 2) * ((p.GM + (p.BM / 2) * t * t) / 100) * Math.sin(a * RAD)) / RAD - p.c * r]
    },
    x: { label: 'Lean', min: -45, max: 45, unit: '°' },
    y: { label: 'Roll rate', min: -80, max: 80, unit: '°/s' },
    p: { GM: 4, BM: 15, c: 0.6 },
    T: 20,
    time: 's',
    scene: 'hull',
  },
} satisfies Record<string, Flow>
export type FlowName = keyof typeof FLOWS

/** Follows a motion from one start. Stops early when it leaves the picture by a long way. */
export function follow(name: FlowName, start: Vec2, set: Params = {}, T?: number, n = 1200): { t: number; x: number; y: number }[] {
  const flow: Flow = FLOWS[name]
  const p = { ...flow.p, ...set }
  const h = (T ?? flow.T) / n
  const wide = (r: Range) => 3 * (r.max - r.min)
  const out = [{ t: 0, x: start[0], y: start[1] }]
  let s = start
  for (let k = 1; k <= n; k++) {
    // Two half steps: quick swings stay accurate over a long time.
    for (let j = 0; j < 2; j++) s = rk4((v) => flow.f(v[0], v[1], p), s, h / 2)
    if (!Number.isFinite(s[0] + s[1]) || Math.abs(s[0]) > wide(flow.x) || Math.abs(s[1]) > wide(flow.y)) break
    out.push({ t: k * h, x: s[0], y: s[1] })
  }
  return out
}

/** The two eigenvalues of [[a, b], [c, d]], as real and imaginary parts. */
export function eigen(a: number, b: number, c: number, d: number): { re: number; im: number }[] {
  const half = (a + d) / 2
  const disc = half * half - (a * d - b * c)
  const root = Math.sqrt(Math.abs(disc))
  return disc >= 0
    ? [
        { re: half + root, im: 0 },
        { re: half - root, im: 0 },
      ]
    : [
        { re: half, im: root },
        { re: half, im: -root },
      ]
}

export type Kind = 'sink' | 'source' | 'saddle' | 'centre' | 'undecided'
export function kindOf(l: { re: number; im: number }[]): Kind {
  const [a, b] = l
  const z = 1e-6 * (1 + Math.hypot(a.re, a.im))
  if (a.re < -z && b.re < -z) return 'sink'
  if (a.re > z && b.re > z) return 'source'
  if (a.re * b.re < -z * z) return 'saddle'
  return Math.abs(a.re) <= z && a.im > z ? 'centre' : 'undecided'
}

/** Slopes of f at a point: the matrix of the straight-line model there. */
export function jacobian(name: FlowName, at: Vec2, set: Params = {}): [number, number, number, number] {
  const flow: Flow = FLOWS[name]
  const p = { ...flow.p, ...set }
  const ex = (flow.x.max - flow.x.min) * 1e-5
  const ey = (flow.y.max - flow.y.min) * 1e-5
  const r = flow.f(at[0] + ex, at[1], p)
  const l = flow.f(at[0] - ex, at[1], p)
  const u = flow.f(at[0], at[1] + ey, p)
  const d = flow.f(at[0], at[1] - ey, p)
  return [(r[0] - l[0]) / (2 * ex), (u[0] - d[0]) / (2 * ey), (r[1] - l[1]) / (2 * ex), (u[1] - d[1]) / (2 * ey)]
}

/** Every resting point inside the picture, with its kind. Newton's method from a grid of guesses. */
export function rests(name: FlowName, set: Params = {}): { at: Vec2; kind: Kind }[] {
  const flow: Flow = FLOWS[name]
  const p = { ...flow.p, ...set }
  const w = flow.x.max - flow.x.min
  const h = flow.y.max - flow.y.min
  const found: Vec2[] = []
  for (let i = 0; i <= 14; i++)
    for (let j = 0; j <= 6; j++) {
      let s: Vec2 = [flow.x.min + (w * (i + 0.013)) / 14, flow.y.min + (h * (j + 0.017)) / 6]
      let ok = false
      for (let k = 0; k < 40; k++) {
        const [a, b, c, d] = jacobian(name, s, set)
        const [fx, fy] = flow.f(s[0], s[1], p)
        const det = a * d - b * c
        if (Math.abs(det) < 1e-14) break
        const dx = (d * fx - b * fy) / det
        const dy = (a * fy - c * fx) / det
        s = [s[0] - dx, s[1] - dy]
        if (!Number.isFinite(s[0] + s[1])) break
        if (Math.abs(dx) < w * 1e-9 && Math.abs(dy) < h * 1e-9) {
          ok = true
          break
        }
      }
      const inside = s[0] >= flow.x.min - w * 1e-6 && s[0] <= flow.x.max + w * 1e-6 && s[1] >= flow.y.min - h * 1e-6 && s[1] <= flow.y.max + h * 1e-6
      if (ok && inside && !found.some((q) => Math.abs(q[0] - s[0]) < w * 1e-4 && Math.abs(q[1] - s[1]) < h * 1e-4)) found.push([Math.abs(s[0]) < w * 1e-8 ? 0 : s[0], Math.abs(s[1]) < h * 1e-8 ? 0 : s[1]])
    }
  return found.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((at) => ({ at, kind: kindOf(eigen(...jacobian(name, at, set))) }))
}

/** A 60 kg boat: force from the water at speed v, in newtons. Slow water sticks (c1), fast water piles up (c2). */
export const HULL_DRAG = { m: 60, c1: 4, c2: 16 }
export const drag = (v: number) => HULL_DRAG.c1 * v + HULL_DRAG.c2 * v * Math.abs(v)
/** The speed at which drag eats the whole thrust. */
export function cruise(F: number): number {
  const { c1, c2 } = HULL_DRAG
  return (Math.sign(F) * (-c1 + Math.sqrt(c1 * c1 + 4 * c2 * Math.abs(F)))) / (2 * c2)
}

/** Second-order step response, the usual numbers: rise 10 to 90%, overshoot in %, settling to 2%. */
export function stepNumbers(pts: Vec2[], final = 1): { rise: number; over: number; settle: number } {
  const cross = (level: number) => {
    const i = pts.findIndex((p) => p[1] >= level * final)
    if (i <= 0) return i === 0 ? pts[0][0] : NaN
    const [a, b] = [pts[i - 1], pts[i]]
    return a[0] + ((level * final - a[1]) / (b[1] - a[1])) * (b[0] - a[0])
  }
  let settle = 0
  for (const p of pts) if (Math.abs(p[1] - final) > 0.02 * Math.abs(final)) settle = p[0]
  return { rise: cross(0.9) - cross(0.1), over: Math.max(0, (Math.max(...pts.map((p) => p[1])) / final - 1) * 100), settle }
}

/** Free motion of a system with one pole pair σ ± jω, started at 1 (at rest if it swings). */
export const swing = (re: number, im: number, t: number) => Math.exp(re * t) * Math.cos(im * t)
