import type { Pt } from '../engine/plotModels'

/** An arrow from one circle to another, in picture units. `bend` pushes it sideways, so that the way there and the way back don't lie on each other. */
export function link(a: Pt, b: Pt, ra: number, rb: number, bend: number) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const long = Math.hypot(dx, dy)
  const [nx, ny] = [-dy / long, dx / long]
  const c: Pt = [(a[0] + b[0]) / 2 + nx * bend * 2, (a[1] + b[1]) / 2 + ny * bend * 2]
  const to = (p: Pt, r: number): Pt => { const [x, y] = [c[0] - p[0], c[1] - p[1]]; const l = Math.hypot(x, y); return [p[0] + (x / l) * r, p[1] + (y / l) * r] }
  const start = to(a, ra + 1)
  const tip = to(b, rb + 2)
  const [ux, uy] = [(b[0] - c[0]) / Math.hypot(b[0] - c[0], b[1] - c[1]), (b[1] - c[1]) / Math.hypot(b[0] - c[0], b[1] - c[1])]
  const back: Pt = [tip[0] - ux * 9, tip[1] - uy * 9]
  const f = (p: Pt) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`
  // The middle of the part you see. Between circles that nearly touch it lies further out than the bend.
  const mid: Pt = [(start[0] + 2 * c[0] + back[0]) / 4, (start[1] + 2 * c[1] + back[1]) / 4]
  const out = 10 * Math.sign(bend || 1)
  return {
    line: `M${f(start)}Q${f(c)} ${f(back)}`,
    head: `M${f(tip)}L${f([back[0] - uy * 4.5, back[1] + ux * 4.5])}L${f([back[0] + uy * 4.5, back[1] - ux * 4.5])}Z`,
    /** Beside the middle of the arrow, on the outside of the bend. */
    label: [mid[0] + nx * out, mid[1] + ny * out] as Pt,
  }
}
/** A short loop from a circle back to itself, on the side `way` points to. */
export function round(p: Pt, r: number, way: Pt) {
  const l = Math.hypot(...way) || 1
  const [ux, uy] = [way[0] / l, way[1] / l]
  const at = (turn: number, d: number): Pt => [p[0] + d * (ux * Math.cos(turn) - uy * Math.sin(turn)), p[1] + d * (ux * Math.sin(turn) + uy * Math.cos(turn))]
  const f = (q: Pt) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`
  const [a, b, tip] = [at(-0.42, r + 1), at(0.5, r + 9), at(0.42, r + 2)]
  const [vx, vy] = [(tip[0] - b[0]) / Math.hypot(tip[0] - b[0], tip[1] - b[1]), (tip[1] - b[1]) / Math.hypot(tip[0] - b[0], tip[1] - b[1])]
  return { line: `M${f(a)}C${f(at(-0.62, r + 25))} ${f(at(0.62, r + 25))} ${f(b)}`, head: `M${f(tip)}L${f([b[0] - vy * 4.5, b[1] + vx * 4.5])}L${f([b[0] + vy * 4.5, b[1] - vx * 4.5])}Z`, label: at(0, r + 27) }
}
