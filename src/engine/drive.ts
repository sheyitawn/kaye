/*
 * A small robot seen from above, driven one tap at a time. Ground-robot axes: x ahead at the
 * start (up on the screen), y to the left, angles anticlockwise in radians.
 */
export interface Pose {
  x: number
  y: number
  phi: number
}
/** `diff` turns on the spot. A car turns only while moving; `car-forward` has no reverse gear. */
export type Vehicle = 'diff' | 'car' | 'car-forward'
export interface Move {
  id: 'left' | 'right' | 'ahead' | 'back' | 'ahead-left' | 'ahead-right' | 'back-left' | 'back-right'
  label: string
  /** Distance along the path in metres (negative is backwards) and turn in radians. */
  d: number
  turn: number
}

const DEG = Math.PI / 180
const STRAIGHT = 0.5
const STEP = 30 * DEG
/** The tightest circle a car can drive, in metres. */
export const RADIUS = 1

/** Follows an arc of length `d` while turning by `turn` (Modern Robotics, eqs. 13.35 and 13.36). */
export function roll(p: Pose, d: number, turn: number): Pose {
  const ahead = turn === 0 ? d : (d * Math.sin(turn)) / turn
  const left = turn === 0 ? 0 : (d * (1 - Math.cos(turn))) / turn
  return {
    x: p.x + ahead * Math.cos(p.phi) - left * Math.sin(p.phi),
    y: p.y + ahead * Math.sin(p.phi) + left * Math.cos(p.phi),
    phi: p.phi + turn,
  }
}

const arc = RADIUS * STEP
const CAR_AHEAD: Move[] = [
  { id: 'ahead-left', label: 'Ahead, steering left', d: arc, turn: STEP },
  { id: 'ahead', label: 'Ahead', d: STRAIGHT, turn: 0 },
  { id: 'ahead-right', label: 'Ahead, steering right', d: arc, turn: -STEP },
]
export const MOVES: Record<Vehicle, Move[]> = {
  diff: [
    { id: 'left', label: 'Turn left', d: 0, turn: 45 * DEG },
    { id: 'ahead', label: 'Ahead', d: STRAIGHT, turn: 0 },
    { id: 'back', label: 'Back', d: -STRAIGHT, turn: 0 },
    { id: 'right', label: 'Turn right', d: 0, turn: -45 * DEG },
  ],
  car: [
    ...CAR_AHEAD,
    { id: 'back-left', label: 'Back, steering left', d: -arc, turn: -STEP },
    { id: 'back', label: 'Back', d: -STRAIGHT, turn: 0 },
    { id: 'back-right', label: 'Back, steering right', d: -arc, turn: STEP },
  ],
  'car-forward': CAR_AHEAD,
}

const turnBetween = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
/** Close enough: within 16 cm and 10 degrees. */
export const parked = (p: Pose, goal: Pose) => Math.hypot(p.x - goal.x, p.y - goal.y) <= 0.16 && turnBetween(p.phi, goal.phi) <= 10 * DEG

/** The fewest taps that park it, or null when `most` taps aren't enough. */
export function fewestTaps(vehicle: Vehicle, goal: Pose, most = 14): number | null {
  const key = (p: Pose) => `${Math.round(p.x * 200)},${Math.round(p.y * 200)},${Math.round(Math.atan2(Math.sin(p.phi), Math.cos(p.phi)) * 100)}`
  let now: Pose[] = [{ x: 0, y: 0, phi: 0 }]
  const seen = new Set(now.map(key))
  for (let taps = 0; taps <= most; taps++) {
    if (now.some((p) => parked(p, goal))) return taps
    const next: Pose[] = []
    for (const p of now)
      for (const m of MOVES[vehicle]) {
        const q = roll(p, m.d, m.turn)
        if (Math.hypot(q.x, q.y) > 4 || seen.has(key(q))) continue
        seen.add(key(q))
        next.push(q)
      }
    now = next
  }
  return null
}
