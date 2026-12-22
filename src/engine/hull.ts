/*
 * A boat cut straight across and seen from behind, the same all along its length. It floats by
 * Archimedes at any angle: no small-angle formulas, so the lessons' formulas can be checked against it.
 * Heel is positive to starboard (right on the screen). y is to starboard of the centre line, z up from the keel.
 */
export interface HullSpec {
  length: number
  /** Breadth of the hull, or of each of the two. */
  beam: number
  /** Keel to deck. */
  depth: number
  hulls: number
  /** Between the centre lines of two hulls. */
  spacing: number
  /** Everything that floats, except loose water. */
  mass: number
  /** Height of its centre of gravity, and how far that is to starboard. */
  kg: number
  yg: number
  /** Density of the water outside, kg/m³. */
  rho: number
  /** Loose fresh water inside, in kg, in this many cells side by side. */
  water: number
  cells: number
  /** Part of the mass hangs from a rope: kg, height of the hook, length of rope. */
  hang: number
  hook: number
  rope: number
}
export const BOAT: HullSpec = {
  length: 1.5,
  beam: 0.4,
  depth: 0.3,
  hulls: 1,
  spacing: 0.8,
  mass: 60,
  kg: 0.145,
  yg: 0,
  rho: 1000,
  water: 0,
  cells: 1,
  hang: 0,
  hook: 0.6,
  rope: 0.4,
}

export type Pt = [number, number]
export const RAD = Math.PI / 180
const G = 9.81

/** From the boat to the world: tilted about the keel. */
export const tilt = ([y, z]: Pt, heel: number): Pt => {
  const [c, s] = [Math.cos(heel), Math.sin(heel)]
  return [y * c + z * s, z * c - y * s]
}
const box = (y0: number, y1: number, top: number): Pt[] => [
  [y0, 0],
  [y1, 0],
  [y1, top],
  [y0, top],
]
export const sections = (h: HullSpec): Pt[][] =>
  h.hulls === 2 ? [-1, 1].map((side) => box((side * h.spacing) / 2 - h.beam / 2, (side * h.spacing) / 2 + h.beam / 2, h.depth)) : [box(-h.beam / 2, h.beam / 2, h.depth)]

/** The part of a convex shape below a level, with its area and centre. */
function below(shape: Pt[], level: number): { shape: Pt[]; area: number; at: Pt } {
  const out: Pt[] = []
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length]
    if (p[1] <= level) out.push(p)
    if (p[1] <= level !== q[1] <= level) out.push([p[0] + ((q[0] - p[0]) * (level - p[1])) / (q[1] - p[1]), level])
  })
  let [area, y, z] = [0, 0, 0]
  out.forEach((p, i) => {
    const q = out[(i + 1) % out.length]
    const cross = p[0] * q[1] - q[0] * p[1]
    area += cross / 2
    y += ((p[0] + q[0]) * cross) / 6
    z += ((p[1] + q[1]) * cross) / 6
  })
  return {
    shape: out,
    area: Math.abs(area),
    at: area ? [y / area, z / area] : [0, 0],
  }
}

/** Fills shapes with the same water level until they hold `area`. */
function fill(shapes: Pt[][], area: number) {
  const heights = shapes.flat().map((p) => p[1])
  let [lo, hi] = [Math.min(...heights), Math.max(...heights)]
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2
    if (shapes.reduce((s, shape) => s + below(shape, mid).area, 0) < area) lo = mid
    else hi = mid
  }
  const parts = shapes.map((shape) => below(shape, hi))
  const total = parts.reduce((s, p) => s + p.area, 0) || 1
  return {
    level: hi,
    parts,
    at: [0, 1].map((k) => parts.reduce((s, p) => s + p.at[k] * p.area, 0) / total) as Pt,
  }
}

export interface Floating {
  /** Height of the water above the keel point, in the world. */
  level: number
  /** Centres of buoyancy and of everything's weight, in the world. */
  b: Pt
  g: Pt
  /** How far buoyancy acts to the low side of the weight. Positive turns the boat back. */
  gz: number
  loose: Pt[][]
  sinks: boolean
}

/** Where a boat floats at an angle of heel in degrees. */
export function float(h: HullSpec, heel: number): Floating {
  const a = heel * RAD
  const hull = sections(h).map((s) => s.map((p) => tilt(p, a)))
  const total = h.mass + h.water
  const area = total / (h.rho * h.length)
  const room = h.hulls * h.beam * h.depth
  const f = fill(hull, Math.min(area, room))
  // What hangs, pulls at the hook.
  const kg = h.kg + (h.hang * h.rope) / h.mass
  const dry = tilt([h.yg, kg], a)
  let g: Pt = [dry[0] * h.mass, dry[1] * h.mass]
  const loose: Pt[][] = []
  if (h.water > 0) {
    const w = h.beam / h.cells
    for (let i = 0; i < h.cells; i++) {
      const cell = box(-h.beam / 2 + i * w, -h.beam / 2 + (i + 1) * w, h.depth).map((p) => tilt(p, a))
      const inside = fill([cell], h.water / h.cells / (1000 * h.length))
      loose.push(inside.parts[0].shape)
      g = [g[0] + (inside.at[0] * h.water) / h.cells, g[1] + (inside.at[1] * h.water) / h.cells]
    }
  }
  g = [g[0] / total, g[1] / total]
  return {
    level: f.level,
    b: f.at,
    g,
    gz: f.at[0] - g[0],
    loose,
    sinks: area >= room,
  }
}

/** The lever that turns it back, in metres, at an angle in degrees. */
export const gz = (h: HullSpec, heel: number) => float(h, heel).gz

/** Heights above the keel and the metacentric height, upright. */
export function upright(h: HullSpec) {
  const still = float({ ...h, yg: 0 }, 0)
  const tiny = 0.05
  const km = float({ ...h, yg: 0 }, tiny).b[0] / Math.sin(tiny * RAD)
  // The slope of the righting lever, so loose water and hanging loads count.
  return {
    draught: still.level,
    kb: still.b[1],
    km,
    bm: km - still.b[1],
    gm: gz({ ...h, yg: 0 }, tiny) / Math.sin(tiny * RAD),
  }
}

/** The lever against the angle. */
export const curve = (h: HullSpec, to = 180, steps = 90): Pt[] => Array.from({ length: steps + 1 }, (_, i): Pt => [(to * i) / steps, gz(h, (to * i) / steps)])

/**
 * Let it go at an angle and it rolls: the lever turns it, the water slows it down.
 * One step of `dt` seconds. The boat and the water it drags along turn like a mass 0.4 beams out.
 */
export function rollStep(h: HullSpec, s: { heel: number; rate: number }, dt: number, push = 0) {
  const wide = h.hulls === 2 ? h.spacing + h.beam : h.beam
  const k2 = (0.4 * wide) ** 2
  const damping = 0.24 * Math.sqrt((G * 0.05 * wide) / k2)
  const speedUp = (-G * (gz(h, s.heel) - push)) / k2 / RAD - damping * s.rate
  const rate = s.rate + speedUp * dt
  return { heel: s.heel + rate * dt, rate }
}

/** Where it ends up when let go: the angle it settles at. */
export function settle(h: HullSpec, heel: number): number {
  let s = { heel, rate: 0 }
  for (let i = 0; i < 24000; i++) {
    s = rollStep(h, s, 1 / 200)
    if (i > 400 && Math.abs(s.rate) < 0.02 && Math.abs(gz(h, s.heel)) < 2e-5) break
  }
  return s.heel
}

/**
 * A sudden steady push, as a lever in metres. `steady` is where it would lean if the push grew slowly;
 * `swing` is how far it goes when the push comes all at once and nothing slows it. Null: it goes over.
 */
export function gust(h: HullSpec, lever: number): { steady: number | null; swing: number | null } {
  const step = 0.25
  let steady: number | null = null
  let work = 0
  for (let a = 0; a < 180; a += step) {
    const net = gz(h, a + step / 2) - lever
    if (net >= 0 && steady === null) steady = a
    work += net * step
    if (steady !== null && work >= 0) return { steady, swing: a + step }
    if (steady !== null && net < 0 && a > steady + 1) return { steady, swing: null }
  }
  return { steady, swing: null }
}
