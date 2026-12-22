/*
 * Arrows and 2 by 2 matrices. Used by the boards you can drag on, and tested on its own, so the
 * answers in the maths lessons can be checked against it. A matrix is written as its two rows.
 */

export type Vec = [number, number]
export type Mat = [[number, number], [number, number]]

export const I2: Mat = [
  [1, 0],
  [0, 1],
]
export const add = (v: Vec, w: Vec): Vec => [v[0] + w[0], v[1] + w[1]]
export const sub = (v: Vec, w: Vec): Vec => [v[0] - w[0], v[1] - w[1]]
export const scale = (c: number, v: Vec): Vec => [c * v[0], c * v[1]]
export const dot = (v: Vec, w: Vec) => v[0] * w[0] + v[1] * w[1]
export const size = (v: Vec) => Math.hypot(v[0], v[1])
/** The signed area of the parallelogram on v and w: positive if w lies anticlockwise from v. */
export const area = (v: Vec, w: Vec) => v[0] * w[1] - v[1] * w[0]
/** Degrees between two arrows, 0 to 180. NaN if one of them has no length. */
export const angleBetween = (v: Vec, w: Vec) => (size(v) && size(w) ? (Math.acos(Math.max(-1, Math.min(1, dot(v, w) / size(v) / size(w)))) * 180) / Math.PI : NaN)
/** The shadow of w on the line through v. */
export const shadow = (w: Vec, v: Vec): Vec => (size(v) ? scale(dot(v, w) / dot(v, v), v) : [0, 0])

export const apply = (m: Mat, v: Vec): Vec => [m[0][0] * v[0] + m[0][1] * v[1], m[1][0] * v[0] + m[1][1] * v[1]]
export const columns = (i: Vec, j: Vec): Mat => [
  [i[0], j[0]],
  [i[1], j[1]],
]
export const column = (m: Mat, k: 0 | 1): Vec => [m[0][k], m[1][k]]
/** a after b. */
export const times = (a: Mat, b: Mat): Mat => columns(apply(a, column(b, 0)), apply(a, column(b, 1)))
export const det = (m: Mat) => m[0][0] * m[1][1] - m[0][1] * m[1][0]
export const blend = (a: Mat, b: Mat, t: number): Mat => a.map((row, r) => row.map((x, c) => x + (b[r][c] - x) * t)) as Mat
export const turn = (degrees: number): Mat => {
  const a = (degrees * Math.PI) / 180
  return [
    [Math.cos(a), -Math.sin(a)],
    [Math.sin(a), Math.cos(a)],
  ]
}
/** Turn after stretch and slant: what the sliders of the grid build. */
export const build = ({ angle = 0, sx = 1, sy = 1, slant = 0 }: { angle?: number; sx?: number; sy?: number; slant?: number }): Mat =>
  times(turn(angle), [
    [sx, slant],
    [0, sy],
  ])

/** The real directions a matrix keeps, longest stretch first. Empty for a turn; two equal axes for a plain stretch. */
export function keeps(m: Mat): { value: number; dir: Vec }[] {
  const half = (m[0][0] + m[1][1]) / 2
  const gap = half * half - det(m)
  if (gap < -1e-9) return []
  const root = Math.sqrt(Math.max(0, gap))
  const values = root < 1e-6 ? [half] : [half + root, half - root].sort((a, b) => Math.abs(b) - Math.abs(a))
  const flat = Math.abs(m[0][1]) < 1e-9 && Math.abs(m[1][0]) < 1e-9 && Math.abs(m[0][0] - m[1][1]) < 1e-9
  if (flat)
    return [
      { value: half, dir: [1, 0] },
      { value: half, dir: [0, 1] },
    ]
  return values.map((value) => {
    // Both rows of m − λ stand at right angles to the direction; the longer one is the safer one to use.
    const a: Vec = [m[0][1], value - m[0][0]]
    const b: Vec = [value - m[1][1], m[1][0]]
    const d = size(a) >= size(b) ? a : b
    return { value, dir: scale(1 / size(d), d) }
  })
}

export interface ArrowGoal {
  mode: 'add' | 'combine' | 'dot' | 'length' | 'area'
  v?: Vec
  w?: Vec
  drag?: ('v' | 'w')[]
  r?: number
  snap?: number
  most?: number
  step?: number
  goal: { text: string; at?: Vec; is?: number }
}
const START: Record<ArrowGoal['mode'], [Vec, Vec]> = {
  add: [[3, 1], [-1, 2]],
  combine: [[2, 1], [-1, 1]],
  dot: [[4, 1], [2, 3]],
  length: [[3, 2], [0, 0]],
  area: [[3, 1], [1, 2]],
}
export const arrowStart = (mode: ArrowGoal['mode']) => START[mode]
/** What the board works out from its two arrows: a point, or a number. */
export const arrowResult = (mode: ArrowGoal['mode'], v: Vec, w: Vec, two = true, c = 1, d = 0): { at?: Vec; is?: number } =>
  mode === 'add' ? { at: add(v, w) } : mode === 'combine' ? { at: add(scale(c, v), scale(d, w)) } : mode === 'dot' ? { is: dot(v, w) } : mode === 'area' ? { is: area(v, w) } : { is: size(two ? sub(w, v) : v) }
export const arrowSolved = (goal: { at?: Vec; is?: number }, got: { at?: Vec; is?: number }) => {
  const near = (a: number, b: number) => Math.abs(a - b) < 0.02
  return goal.at ? !!got.at && near(got.at[0], goal.at[0]) && near(got.at[1], goal.at[1]) : goal.is !== undefined && got.is !== undefined && near(got.is, goal.is)
}
const steps = (top: number, step: number) => Array.from({ length: 2 * Math.round(top / step) + 1 }, (_, i) => i * step - Math.round(top / step) * step)

/** Is a puzzle still open at the start, and is there a way to solve it? */
export function arrowGoal(p: ArrowGoal): 'open' | 'solved at the start' | 'impossible' {
  const [v, w] = [p.v ?? START[p.mode][0], p.w ?? START[p.mode][1]]
  const two = p.mode !== 'length' || !!p.w
  if (arrowSolved(p.goal, arrowResult(p.mode, v, w, two))) return 'solved at the start'
  if (p.mode === 'combine') {
    const all = steps(p.most ?? 3, p.step ?? 0.25)
    return all.some((c) => all.some((d) => arrowSolved(p.goal, arrowResult('combine', v, w, true, c, d)))) ? 'open' : 'impossible'
  }
  const r = p.r ?? 5
  const spots = steps(r, p.snap ?? 0.5).flatMap((x) => steps(r, p.snap ?? 0.5).map((y): Vec => [x, y]))
  const can = p.drag ?? ['v', 'w']
  return spots.some((q) => (can.includes('v') && size(q) > 0 && arrowSolved(p.goal, arrowResult(p.mode, q, w, two))) || (two && can.includes('w') && size(q) > 0 && arrowSolved(p.goal, arrowResult(p.mode, v, q, two)))) ? 'open' : 'impossible'
}

export interface GridGoal {
  text?: string
  m?: Mat
  shift?: Vec
  det?: number
  /** v lands on its own line. */
  keep?: boolean
}
const sameMat = (a: Mat, b: Mat) => a.every((row, i) => row.every((x, j) => Math.abs(x - b[i][j]) < 0.03))
export const gridSolved = (goal: GridGoal, m: Mat, shift: Vec, v: Vec) => {
  const image = apply(m, v)
  return (
    (!goal.m || sameMat(m, goal.m)) &&
    (!goal.shift || size(sub(shift, goal.shift)) < 0.03) &&
    (goal.det === undefined || Math.abs(det(m) - goal.det) < 0.03) &&
    (!goal.keep || (size(v) > 0 && Math.abs(area(v, image)) < 0.03 * size(v)))
  )
}
/** The same check for the grid. Only what can be dragged or slid can solve it. */
export function gridGoal(p: { m?: Mat; drag?: boolean; sliders?: { param: string; min: number; max: number; step: number; value: number }[]; shift?: Vec; v?: Vec; follow?: boolean; r?: number; snap?: number; goal?: GridGoal }): 'open' | 'solved at the start' | 'impossible' {
  const goal = p.goal!
  const r = p.r ?? 5
  const snap = p.snap ?? 0.5
  const shift = p.shift ?? [0, 0]
  const v = p.v ?? [2, 1]
  const sl = p.sliders ?? []
  const start = sl.length ? build(Object.fromEntries(sl.map((s) => [s.param, s.value]))) : (p.m ?? I2)
  if (gridSolved(goal, start, shift, v)) return 'solved at the start'
  const on = (x: number) => Math.abs(x / snap - Math.round(x / snap)) < 1e-6
  const inside = (q: Vec) => q.every((x) => on(x) && Math.abs(x) <= r)
  if (sl.length) {
    // Every setting of the sliders, one slider at a time inside the next.
    const sets = sl.reduce<Record<string, number>[]>((all, s) => all.flatMap((a) => Array.from({ length: Math.round((s.max - s.min) / s.step) + 1 }, (_, i) => ({ ...a, [s.param]: s.min + i * s.step }))), [{}])
    return sets.some((a) => gridSolved(goal, build(a), shift, v)) ? 'open' : 'impossible'
  }
  if (p.drag) {
    const s = goal.shift ?? shift
    const m = goal.m ?? (goal.det === undefined ? start : columns([1, 0], [0, goal.det]))
    return inside(add(column(m, 0), s)) && inside(add(column(m, 1), s)) && inside(s) ? 'open' : 'impossible'
  }
  if (p.follow && goal.keep) {
    const all = steps(r, snap)
    return all.some((x) => all.some((y) => gridSolved(goal, start, shift, [x, y]))) ? 'open' : 'impossible'
  }
  return 'impossible'
}
