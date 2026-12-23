/*
 * A small boat on her round while something breaks (drill), a simple guard beside a clever planner (guardian),
 * and a camera that can't look everywhere at once (gaze). Metres, seconds; y is north, headings in radians from north.
 */
import { anySetting, bell, judge, starts } from './longrun'
import { RAD, seaSolved, ssa, type Pic } from './sea'
import { seeded } from './filters'

type Set = Record<string, number>
type P2 = [number, number]
const goalOf = <P extends Pic>(p: P, run: (p: P, set: Set) => { out: Set }) => judge(seaSolved(p, run, starts(p.sliders)), () => anySetting(p.sliders, (v) => seaSolved(p, run, v)))
const kept = new Map<string, unknown>()
const once = <T>(key: string, make: () => T): T => { if (!kept.has(key)) { if (kept.size > 400) kept.clear(); kept.set(key, make()) } return kept.get(key) as T }

/* ---------- Something breaks ---------- */
export const FAULTS = ['nothing', 'GNSS gone', 'compass 40° off', 'left motor dead', 'camera dark', 'radio gone', 'battery nearly flat', 'program hangs'] as const
export const REACTS = ['carry on', 'motors off', 'stay on the spot', 'drop the anchor', 'home by GNSS', 'home by compass'] as const
export const HOME: P2 = [-45, -40], ROUND: P2[] = [HOME, [-20, -15], [30, -15], [30, 10], [-20, 10], HOME], ROCKS = 48, CANOE: P2 = [4, 10], SHALLOW = -2, DRILL_T = 300, STREAM = 0.2
export const ENDS: Record<number, string> = { [-2]: 'She ran into the canoe.', [-1]: 'She’s on the rocks.', 0: 'She’s adrift.', 1: 'She’s lost, under power.', 2: 'She’s waiting, safely.', 3: 'She’s home.' }
export interface DrillStep { t: number; x: number; y: number; h: number; /** Where she thinks she is. */ ex: number; ey: number; state: string }
/** fault, react: numbers in the lists above. when: second of the fault. late: seconds until it is noticed. */
export function drillAt(p: Pick<Pic, 'set'>, vals: Set) {
  const s = { fault: 1, react: 0, when: 45, late: 3, ...p.set, ...vals }
  return once(JSON.stringify(s), () => {
    const dt = 0.1, U = 1.5, film: DrillStep[] = [], dice = seeded(6)
    let [x, y] = HOME, h = Math.PI / 4, u = 0, r = 0, ex = x, ey = y, leg = 0, wish = 0, turn = 0, energy = 1, end = -9, rocks = 99, canoe = 99, driven = 0, off = 0, side = 0, stopAt: P2 | null = null, state = 'working', kn: P2 = HOME, held = false
    for (let i = 0; i <= DRILL_T / dt; i++) {
      const t = i * dt, broken = t >= s.when ? s.fault : 0, noticed = broken > 0 && t >= s.when + s.late, act = noticed ? s.react : 0
      // What she knows about herself.
      const hm = h + (broken === 2 ? 40 * RAD : 0)
      if (broken !== 1) { ex = x + 0.3 * bell(dice); ey = y + 0.3 * bell(dice) } else { ex += u * Math.sin(hm) * dt; ey += u * Math.cos(hm) * dt }
      // What she wants. A program that hangs changes nothing any more: only what works without it still can.
      if (broken !== 7) {
        const to = (a: P2, b: P2) => { const c = Math.atan2(b[0] - a[0], b[1] - a[1]), dx = ex - a[0], dy = ey - a[1], along = dx * Math.sin(c) + dy * Math.cos(c), off = dx * Math.cos(c) - dy * Math.sin(c); return { c: c - Math.atan(off / 8), left: Math.hypot(b[0] - a[0], b[1] - a[1]) - along } }
        let goal = U, course = h
        if (act === 1) { goal = 0; state = 'motors off' }
        else if (act === 3) { goal = 0; state = held ? 'at anchor' : 'anchor drags' }
        else if (act === 2) { stopAt ??= [ex, ey]; const dx = stopAt[0] - ex, dy = stopAt[1] - ey, d = Math.hypot(dx, dy); goal = Math.min(1, 0.35 * d); course = d > 0.6 ? Math.atan2(dx, dy) : hm; state = 'staying' }
        else if (act === 4 && broken === 1) { goal = 0; state = 'waiting for a fix' }
        else if (act >= 4) {
          if (!stopAt) { stopAt = [ex, ey]; driven = 0 }
          // By compass: point home, and count how far she has gone through the water.
          if (act === 5) { course = Math.atan2(HOME[0] - stopAt[0], HOME[1] - stopAt[1]); state = 'going home'; if (driven >= Math.hypot(HOME[0] - stopAt[0], HOME[1] - stopAt[1]) - 2) { goal = 0; state = 'thinks she’s home' } }
          else { const q = to(stopAt, HOME); course = q.c; state = 'going home'; if (q.left < 2) { goal = 0; state = 'thinks she’s home' } }
        } else {
          const q = to(ROUND[leg], ROUND[leg + 1]); course = q.c; state = 'working'
          if (broken) { const a = ROUND[leg], b = ROUND[leg + 1], c = Math.atan2(b[0] - a[0], b[1] - a[1]); off = Math.max(off, Math.abs((x - a[0]) * Math.cos(c) - (y - a[1]) * Math.sin(c))) }
          if (q.left < 4 && leg < ROUND.length - 2) leg++
          else if (q.left < 2 && leg === ROUND.length - 2) { goal = 0; state = 'thinks she’s home' }
          // With eyes she goes round the canoe, about ten metres off, and keeps to the side she chose.
          if (broken !== 4) { const cx = CANOE[0] - x, cy = CANOE[1] - y, d = Math.hypot(cx, cy), at = Math.atan2(cx, cy), clear = Math.asin(Math.min(1, 10 / d)), miss = ssa(q.c - at); if (d > 24) side = 0; else if (side || Math.abs(miss) < clear) { side ||= miss < 0 ? -1 : 1; if (Math.abs(ssa(q.c - at)) < 1.7) course = hm - h + at + side * clear } }
        }
        wish = goal; turn = Math.max(-0.35, Math.min(0.35, 0.8 * ssa(course - hm)))
      } else { if (act === 1) { wish = 0; turn = 0; state = 'motors off' } else if (act === 3) { wish = 0; turn = 0; state = held ? 'at anchor' : 'anchor drags' } else state = 'motors stuck' }
      if (broken === 3 && wish > 0) { wish = Math.min(wish, 0.6); turn = -0.3 }
      if (broken === 6) { if (energy > 0) energy -= ((wish / U) ** 2) * dt / 85; if (energy <= 0) { wish = 0; turn = 0; if (act !== 3) state = 'battery empty' } }
      // How she moves.
      u += ((wish - u) * dt) / 3; r += ((wish > 0.05 ? turn : 0) - r) * dt; h = ssa(h + r * dt)
      if (act === 3) held = held || y < SHALLOW
      const c = act === 3 ? (held ? 0 : STREAM / 2) : STREAM
      x += (u * Math.sin(h) + c) * dt; y += u * Math.cos(h) * dt; if (stopAt) driven += u * Math.max(0, Math.cos(hm - Math.atan2(HOME[0] - stopAt[0], HOME[1] - stopAt[1]))) * dt
      rocks = Math.min(rocks, ROCKS - x); canoe = Math.min(canoe, Math.hypot(x - CANOE[0], y - CANOE[1]))
      if (i % 10 === 0) film.push({ t, x, y, h, ex, ey, state })
      if (x >= ROCKS) { end = -1; film.push({ t, x, y, h, ex, ey, state: 'on the rocks' }); break }
      if (canoe < 2) { end = -2; film.push({ t, x, y, h, ex, ey, state: 'hit the canoe' }); break }
      if (t > s.when + 5 || !s.fault) { if (Math.hypot(x - HOME[0], y - HOME[1]) < 20 && (state === 'thinks she’s home' || state === 'battery empty')) { end = 3; film.push({ t, x, y, h, ex, ey, state: 'home' }); break } }
      kn = [x, y]
    }
    if (end === -9) end = state === 'at anchor' || (state === 'staying' && Math.hypot(kn[0] - (stopAt?.[0] ?? 0), kn[1] - (stopAt?.[1] ?? 0)) < 5) ? 2 : ['motors off', 'anchor drags', 'battery empty', 'thinks she’s home', 'staying', 'waiting for a fix'].includes(state) ? 0 : 1
    const last = film.at(-1)!
    return { s, film, end, out: { end, rocks: Math.max(0, rocks), canoe, secs: last.t, off, home: Math.hypot(last.x - HOME[0], last.y - HOME[1]) } as Set }
  })
}
export const drillGoal = (p: Pic) => goalOf(p, drillAt)

/* ---------- A simple one that watches the clever one ---------- */
export const ZONE = { x: 10, y: 4, R: 16 }, BOTTLES: P2[] = [[-30, -28], [-34, 6], [-20, 24], [-6, -30], [4, 4], [-9, 9], [16, 26], [30, 30], [34, 4], [26, -22], [18, -2], [-24, -8], [2, -14], [38, -34]]
/** on: the guard is awake. look: how many seconds ahead it looks. tell: the planner hears what the guard refused. */
export function guardianAt(p: Pick<Pic, 'set'>, vals: Set) {
  const s = { on: 1, look: 4, tell: 1, T: 160, v: 1.8, ...p.set, ...vals }
  return once(`g${JSON.stringify(s)}`, () => {
    const dt = 0.1, film: { t: number; x: number; y: number; h: number; guard: boolean; got: number; goal: number }[] = [], left = new Set(BOTTLES.map((_, i) => i)), no = new Set<number>()
    let x = -44, y = -40, h = 0.6, u = 0, r = 0, guard = 0, inside = 0, near = 99, takes = 0, aim = -1
    for (let i = 0; i <= s.T / dt; i++) {
      const t = i * dt
      for (const b of [...left]) if (Math.hypot(BOTTLES[b][0] - x, BOTTLES[b][1] - y) < 2) left.delete(b)
      aim = [...left].filter((b) => !no.has(b)).sort((a, b) => Math.hypot(BOTTLES[a][0] - x, BOTTLES[a][1] - y) - Math.hypot(BOTTLES[b][0] - x, BOTTLES[b][1] - y))[0] ?? -1
      let wish = aim < 0 ? 0 : s.v, course = aim < 0 ? h : Math.atan2(BOTTLES[aim][0] - x, BOTTLES[aim][1] - y)
      const d = Math.hypot(x - ZONE.x, y - ZONE.y) - ZONE.R
      if (s.on) {
        // Straight on for so many seconds, at the speed she has: would she be inside?
        let hits = d < 0; for (let k = 0; k <= 10 && !hits; k++) { const q = (s.look * k) / 10; hits = Math.hypot(x + u * Math.sin(h) * q - ZONE.x, y + u * Math.cos(h) * q - ZONE.y) < ZONE.R + 0.5 }
        if (hits && guard <= 0) { takes++; if (s.tell && aim >= 0) no.add(aim) }
        if (hits) guard = 2.5; else guard -= dt
        if (guard > 0) { course = Math.atan2(x - ZONE.x, y - ZONE.y); wish = Math.abs(ssa(course - h)) > 1 ? 0 : 0.6 * s.v }
      }
      const want = Math.max(-0.6, Math.min(0.6, 1.2 * ssa(course - h)))
      u += ((wish - u) * dt) / 2.5; r += ((want - r) * dt) / 0.6; h = ssa(h + r * dt)
      x += u * Math.sin(h) * dt; y += u * Math.cos(h) * dt
      const e = Math.hypot(x - ZONE.x, y - ZONE.y) - ZONE.R; near = Math.min(near, e); inside = Math.max(inside, -e)
      if (i % 5 === 0) film.push({ t, x, y, h, guard: guard > 0 && !!s.on, got: BOTTLES.length - left.size, goal: aim })
    }
    return { s, film, out: { into: Math.max(0, inside), near, got: BOTTLES.length - left.size, takes } as Set }
  })
}
export const guardianGoal = (p: Pic) => goalOf(p, guardianAt)

/* ---------- Where to look next? ---------- */
export const WAYS = 24
/** Towards the jetty things change quickly: boats leave, people jump in. */
export const JETTY = [15, 16, 17]
/** how: 0 round and round, 1 where she knows least, 2 where it moves most, 3 both, 4 both, but not back at once. A ferry crosses; elsewhere little moves, but what she knows grows old. */
export function gazeAt(p: Pick<Pic, 'set'>, vals: Set) {
  const s = { how: 0, T: 60, ...p.set, ...vals }
  return once(`z${JSON.stringify(s)}`, () => {
    const dice = seeded(9), doubt = Array.from({ length: WAYS }, () => 1), age = Array(WAYS).fill(0) as number[], film: { t: number; at: number; doubt: number[]; ferry: number; move: number[] }[] = []
    let at = 0, sum = 0, oldest = 0, onFerry = 0; const back = Array(WAYS).fill(0) as number[]
    for (let t = 0; t <= s.T; t++) {
      const ferry = (3 + t * 0.12) % WAYS, near = (i: number, j: number) => { const d = Math.abs(i - j) % WAYS; return Math.min(d, WAYS - d) }
      // Things that move strike the eye: the ferry much, waves a little here and there.
      const move = Array.from({ length: WAYS }, (_, i) => Math.max(0, 1 - near(i, ferry) / 1.6) + 0.12 * dice())
      for (let i = 0; i < WAYS; i++) { doubt[i] = Math.min(1, doubt[i] + (JETTY.includes(i) ? 0.07 : 0.018)); age[i]++; back[i] = Math.max(0, back[i] - 0.12) }
      const sees = (c: number) => [-1, 0, 1].map((k) => (c + k + WAYS) % WAYS), worth = (c: number) => sees(c).reduce((a, i) => a + (s.how === 1 ? doubt[i] : s.how === 2 ? move[i] : 0.75 * doubt[i] + 0.9 * move[i]) * (s.how === 4 ? 1 - back[i] : 1), 0)
      at = s.how === 0 ? (3 * t) % WAYS : Array.from({ length: WAYS }, (_, i) => i).reduce((b, i) => (worth(i) > worth(b) + 1e-9 ? i : b), 0)
      for (const i of sees(at)) { doubt[i] = 0.08; age[i] = 0; back[i] = 1 }
      if (near(at, ferry) <= 1.6) onFerry++
      if (t >= 16) { sum += doubt.reduce((a, b) => a + b, 0) / WAYS; oldest = Math.max(oldest, ...age) }
      film.push({ t, at, doubt: [...doubt], ferry, move })
    }
    return { s, film, out: { doubt: (100 * sum) / (s.T - 15), oldest, ferry: (100 * onFerry) / (s.T + 1) } as Set }
  })
}
export const gazeGoal = (p: Pic) => goalOf(p, gazeAt)
