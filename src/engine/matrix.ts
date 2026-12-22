/* Matrices of any size, as a list of rows. */
export type Matrix = number[][]

export const mul = (a: Matrix, b: Matrix): Matrix => a.map((row) => b[0].map((_, j) => row.reduce((sum, x, k) => sum + x * b[k][j], 0)))
export const flip = (a: Matrix): Matrix => a[0].map((_, j) => a.map((row) => row[j]))
/** Column k of a times row k of b: one layer of the product. */
export const layer = (a: Matrix, b: Matrix, k: number): Matrix => a.map((row) => b[k].map((x) => row[k] * x))

export type Vec3 = [number, number, number]
export const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
export const dot3 = (u: Vec3, v: Vec3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2]
/** The volume of the box on three arrows, with a sign: positive for a right-handed set. */
export const volume = (u: Vec3, v: Vec3, w: Vec3) => dot3(cross(u, v), w)

/** Arrows in space, some of them moved by sliders: "1z" is the z of arrow 1. */
export interface SpaceSetup {
  arrows: { to: Vec3 }[]
  cross?: [number, number]
  sliders?: { param: string; min: number; max: number; step: number; value: number }[]
  /** The sliders c and d mix the first two arrows; the third arrow is the target. */
  mix?: boolean
  /** near: the mix is as close to the target as it can be. square: the third arrow stands square to the first two. */
  goal?: { volume?: number; cross?: Vec3; near?: boolean; square?: boolean }
}
export const mixed = (u: Vec3, v: Vec3, set: Record<string, number>) => u.map((x, i) => (set.c ?? 0) * x + (set.d ?? 0) * v[i]) as Vec3
export const placed = (p: SpaceSetup, set: Record<string, number>) => p.arrows.map((a, n) => a.to.map((x, k) => set[`${n}${'xyz'[k]}`] ?? x) as Vec3)
export const spaceSolved = (p: SpaceSetup, set: Record<string, number>) => {
  const near = (a: number, b: number) => Math.abs(a - b) < 0.02
  const at = placed(p, set)
  const c = p.cross && cross(at[p.cross[0]], at[p.cross[1]])
  const [u, v, w] = at
  const gap = p.goal?.near ? (w.map((x, i) => x - mixed(u, v, set)[i]) as Vec3) : w
  if (p.goal?.square && dot3(w, w) < 1e-9) return false
  if ((p.goal?.near || p.goal?.square) && !(near(dot3(gap, u), 0) && near(dot3(gap, v), 0))) return false
  return !!p.goal && (p.goal.volume === undefined || near(Math.abs(volume(at[0], at[1], at[2])), p.goal.volume)) && (!p.goal.cross || (!!c && p.goal.cross.every((x, i) => near(x, c[i]))))
}
export function spaceGoal(p: SpaceSetup): 'open' | 'solved at the start' | 'impossible' {
  const sl = p.sliders ?? []
  if (spaceSolved(p, Object.fromEntries(sl.map((s) => [s.param, s.value])))) return 'solved at the start'
  const sets = sl.reduce<Record<string, number>[]>((all, s) => all.flatMap((a) => Array.from({ length: Math.round((s.max - s.min) / s.step) + 1 }, (_, i) => ({ ...a, [s.param]: s.min + i * s.step }))), [{}])
  return sets.some((a) => spaceSolved(p, a)) ? 'open' : 'impossible'
}
