import { describe, expect, it } from 'vitest'
import { ahead, corrected, track } from '../src/engine/filters'
import { fleet, inverse, lookBack, motion, pilot, predict, rest, schedule, scheduleGoal, sizes, springsGoal, suspectsAhead, suspectsPick, suspectsStart, suspectsGoal, toss, update, type Gauss, type PilotSetup, type SpringsSetup, type SuspectsSetup } from '../src/engine/kalman'
import { KALMAN_MODELS as M } from '../src/engine/kalmanPlots'
import { mul } from '../src/engine/matrix'

const near = (a: number, b: number, by = 1e-6) => expect(Math.abs(a - b), `${a} against ${b}`).toBeLessThan(by)

describe('the filter with matrices', () => {
  it('turns a matrix round', () => {
    const a = [[0, 2, 1], [1, 1, 0], [3, 0, 1]]
    mul(a, inverse(a)).forEach((r, i) => r.forEach((v, j) => near(v, i === j ? 1 : 0)))
  })
  it('agrees with the two-number filter that was written out by hand', () => {
    const { F, Q } = motion(2, 0.5, 0.3)
    const s: Gauss = { x: [[3], [1]], P: [[4, 0.5], [0.5, 2]] }
    const a = predict(s, F, Q), b = ahead([3, 1], [4, 0.5, 2], 0.5, 0.3)
    near(a.x[0][0], b.x[0]); near(a.P[0][0], b.P[0]); near(a.P[0][1], b.P[1]); near(a.P[1][1], b.P[2])
    const u = update(a, [[1, 0]], [[1.44]], [[5]]), c = corrected(b.x, b.P, 5, 1.2)
    near(u.x[0][0], c.x[0]); near(u.x[1][0], c.x[1]); near(u.P[0][0], c.P[0]); near(u.P[0][1], c.P[1]); near(u.P[1][1], c.P[2]); near(u.K[1][0], c.K[1])
  })
  it('two readings at once, or one after the other: the same', () => {
    const s: Gauss = { x: [[3], [1]], P: [[4, 0.5], [0.5, 2]] }
    const both = update(s, [[1, 0], [0, 1]], [[1, 0], [0, 0.5]], [[5], [0]])
    const one = update(update(s, [[1, 0]], [[1]], [[5]]), [[0, 1]], [[0.5]], [[0]])
    both.x.forEach((r, i) => near(r[0], one.x[i][0]))
    both.P.forEach((r, i) => r.forEach((v, j) => near(v, one.P[i][j])))
  })
})

const steady: PilotSetup = { course: 'steady', set: { speed: 1, noise: 2, order: 1, q: 1.5, r: 2, p0: 5, u: 0 }, n: 30, dt: 1, seed: 4 }
describe('a boat and its filter', () => {
  it('with one number: the same as the filter of the maths course', () => {
    const p = pilot(steady, {})
    const t = track({ course: 'steady', set: { speed: 1, noise: 2, P0: 25, Q: 2.25, R: 4, u: 0 }, n: 30, seed: 4, filter: 'kalman' }, {})
    t.x.forEach((v, k) => near(p.x[k], v))
    near(p.nis, t.surprise.reduce((a, y, k) => a + (y * y) / t.S[k], 0) / 30)
  })
  it('two numbers learn the speed, and a known push leaves only the rest to learn', () => {
    const p = pilot({ ...steady, set: { ...steady.set, order: 2, q: 0.02, pv: 2 } }, {})
    near(p.v.at(-1)!, 1, 0.25)
    const c = pilot({ ...steady, set: { ...steady.set, order: 2, q: 0.02, pv: 2, u: 0.6 } }, {})
    near(c.v.at(-1)!, 0.4, 0.25)
    // A current nobody measures: the boat turns round, the filter is told so, and finds the rest.
    const lake: PilotSetup = { course: 'turn', set: { speed: 1.5, at: 40, drift: -0.4, told: 1, noise: 2, order: 2, q: 0.005, r: 2, p0: 2, pv: 1 }, n: 80, dt: 1, seed: 1 }
    const d = pilot(lake, {})
    near(d.v.at(-1)!, -0.4, 0.1); near(d.told[0], 1.5); near(d.told[60], -1.5); near(d.truth[79][0], -0.4 * 80)
    expect(d.error).toBeLessThan(pilot(lake, { told: 0 }).error / 3)
  })
  it('is honest when it is told the truth, on average over many trips', () => {
    const all = Array.from({ length: 60 }, (_, i) => pilot({ course: 'pushed', set: { speed: 1, push: 0.3, noise: 2, order: 2, q: 0.3, r: 2, p0: 0.001, v0: 1, pv: 0.001 }, n: 60, dt: 1, seed: i + 1 }, {}))
    const mean = (f: (p: ReturnType<typeof pilot>) => number) => all.reduce((a, p) => a + f(p), 0) / all.length
    near(mean((p) => p.nis), 1, 0.05)
    near(mean((p) => p.lean), 0, 0.05)
    near(mean((p) => p.echo), 0, 0.05)
    near(mean((p) => p.inside), 95.4, 1.2)
  })
  it('random steps: the filter with one number is honest about them', () => {
    const all = Array.from({ length: 60 }, (_, i) => pilot({ ...steady, set: { ...steady.set, u: 1, jog: 1.5, p0: 0.001 }, n: 60, seed: i + 1 }, {}))
    near(all.reduce((a, p) => a + p.nis, 0) / 60, 1, 0.05)
  })
  it('throws out a wild reading, and goes on without a gap in the line', () => {
    const w: PilotSetup = { ...steady, set: { ...steady.set, order: 2, q: 0.05, pv: 2 }, wild: [[20, 40]] }
    expect(pilot(w, { gate: 4 }).thrown).toBe(1)
    expect(pilot(w, { gate: 4 }).worst).toBeLessThan(pilot(w, {}).worst)
  })
  it('knows less during a gap', () => {
    const g = pilot({ ...steady, gap: [10, 15] }, {})
    expect(g.z[12]).toBeNull()
    expect(g.sx[14]).toBeGreaterThan(g.sx[8])
  })
})

describe('looking back', () => {
  it('ends where the springs of the whole trip come to rest', () => {
    // Place only: a start, three steps of 1 with spread 0.5, four fixes with spread 2.
    const z = [0.3, 1.9, 1.2, 4.1]
    const p: SpringsSetup = { places: 4, springs: [{ a: 0, z: 0, sd: 3 }, ...z.map((v, a) => ({ a, z: v, sd: 2 })), ...[0, 1, 2].map((a) => ({ a, b: a + 1, z: 1, sd: 0.5 }))] }
    const r = rest(p, p.springs.map(() => true), {})
    const F = [[1]], Q = [[0.25]], push = [[1]]
    let now: Gauss = update({ x: [[0]], P: [[9]] }, [[1]], [[4]], [[z[0]]])
    const steps = [{ ahead: now, now }]
    for (const v of z.slice(1)) { const a = predict(now, F, Q, push); now = update(a, [[1]], [[4]], [[v]]); steps.push({ ahead: a, now }) }
    near(r.x![3], now.x[0][0]); near(r.sd![3], Math.sqrt(now.P[0][0]))
    let b = now
    for (let k = 2; k >= 0; k--) { b = lookBack(steps[k].now, F, steps[k + 1].ahead, b); near(r.x![k], b.x[0][0]); near(r.sd![k], Math.sqrt(b.P[0][0])) }
    expect(r.energy).toBeGreaterThan(0)
  })
  it('makes the line better than the filter’s, and never less sure', () => {
    const p: PilotSetup = { course: 'pushed', set: { speed: 1, push: 0.2, noise: 3, order: 2, q: 0.2, r: 3 }, n: 40, dt: 1, seed: 3 }
    const [f, b] = [pilot(p, {}), pilot(p, { lag: 40 })]
    expect(b.error).toBeLessThan(f.error)
    b.sback!.forEach((s, k) => expect(s).toBeLessThanOrEqual(f.sx[k] + 1e-9))
    pilot(p, { lag: 0 }).back!.forEach((v, k) => near(v, f.x[k]))
  })
  it('a cart without a spring to the ground can slide', () => {
    const p: SpringsSetup = { places: 2, springs: [{ a: 0, z: 0, sd: 1 }, { a: 0, b: 1, z: 1, sd: 1 }], goal: { text: '', free: true } }
    expect(rest(p, [true, false], {}).free).toBe(true)
    expect(rest(p, [true, true], {}).free).toBe(false)
    expect(springsGoal(p)).toBe('open')
  })
})

describe('plans, sizes, throws, spots and fleets', () => {
  it('a plan of readings', () => {
    const p = { order: 1 as const, dt: 1, q: 1, r: 2, p0: [2, 0] as [number, number], plan: '0100', goal: { text: '', reads: [0, 1] as [number, number], end: [0, 1.9] as [number, number] } }
    const s = schedule(p)
    near(s.line[2][1], Math.sqrt(6))
    near(s.line[3][1], Math.sqrt((6 * 4) / 10))
    near(s.end, Math.sqrt(2.4 + 2))
    expect(scheduleGoal(p)).toBe('open')
    expect(scheduleGoal({ ...p, goal: { ...p.goal, end: [0, 0.5] } })).toBe('impossible')
  })
  it('sizes', () => {
    expect(sizes({ show: [], sliders: [] }, { n: 4, m: 2 })).toMatchObject({ gain: 8, doubt: 10, sees: 8, flip: 2 })
  })
  it('a throw without drag lands where school physics says', () => {
    const p = { set: { speed: 10, angle: 45, height: 0, drag: 0, noise: 0.0001, q: 0.001, seen: 8 }, dt: 0.1, seed: 1 }
    const t = toss(p, {})
    near(t.land, 100 / 9.81, 0.03)
    near(t.spot, t.land, 0.05)
    expect(toss({ ...p, set: { ...p.set, drag: 0.05 } }, {}).land).toBeLessThan(t.land - 0.5)
  })
  it('its claimed spread at the landing is the real one, over many throws', () => {
    const p = { set: { speed: 12, angle: 40, height: 1.5, drag: 0, noise: 0.2, q: 0.05, seen: 7 }, dt: 0.1, seed: 1 }
    const d = Array.from({ length: 400 }, (_, i) => { const t = toss(p, {}, i + 1); return t.miss / t.sd })
    near(Math.sqrt(d.reduce((a, v) => a + v * v, 0) / d.length), 1, 0.15)
  })
  it('spots', () => {
    const p: SuspectsSetup = { start: [0, 0, 10, 0], p0: 2, pv: 1, q: 0.1, r: 2, dt: 1, looks: [[[10.5, 0], [0, 9]], [[3, 3]], [[30, 1], [22, 20]]], boat: [0, -1, 0], view: { x: [-5, 40], y: [-5, 25] }, gate: 3, goal: { text: '', right: 3 } }
    const s = suspectsStart(p)
    near(suspectsAhead(p, s).at[0], 10)
    expect(suspectsPick(p, s, 0).line[1][0]).toBeGreaterThan(10)
    expect(suspectsGoal(p)).toBe('open')
  })
  it('a fleet: honest settings give 2, too small a q gives far more', () => {
    const p = { set: { push: 0.3, noise: 2 }, runs: 60, n: 60, dt: 1, seed: 1 }
    near(fleet(p, { q: 0.3, r: 2 }).average, 2, 0.2)
    expect(fleet(p, { q: 0.05, r: 2 }).average).toBeGreaterThan(4)
    expect(fleet(p, { q: 1.5, r: 2 }).average).toBeLessThan(1.8)
  })
})

describe('curves', () => {
  it('any gain, and the best one', () => {
    const o = M.anygain({ P: 9, R: 4, K: 9 / 13 }).out
    near(o.real, 36 / 13); near(o.claim, o.real)
    expect(M.anygain({ P: 9, R: 4, K: 0.2 }).out.real).toBeGreaterThan(o.real)
  })
  it('a filter that has settled', () => {
    const b = M.fixedgain({ Q: 2, R: 12, K: 1 / 3 }).out
    near(b.real, 4); near(b.best, 1 / 3)
    const two = M.twogains({ k1: 0.36, k2: 0.12 }).out
    near(two.place, 5.76); near(two.speed, 1.64); near(two.best2, 0.12)
    expect(M.fixedgain({ Q: 2, R: 12, K: 0.5 }).out.real).toBeGreaterThan(4)
    near(M.cobweb({ Q: 2, R: 12, n: 60 }).out.now, 6)
    const t = M.tuned({ q: 0.05, r: 2, dt: 1 }).out
    // The two gains belong together: h = 2 (1 − √(1 − g))².
    near(t.h, 2 * (1 - Math.sqrt(1 - t.g)) ** 2, 1e-5)
    near(t.damping, 0.7071, 0.01)
    near(M.tuned({ q: 0.05, r: 2, dt: 1, kind: 0 }).line[0][1], 1 - t.g)
  })
  it('the others', () => {
    near(M.ticks({ a: 1, n: 4 }).out.push, 0.5)
    near(M.coast({ place: 3, speed: 0.4, t: 10 }).out.spread, 5)
    expect(M.digits({ digits: 7, zeros: 8 }).out.short).toBe(0)
    near(M.digits({ digits: 7, zeros: 8 }).out.long, 1)
    near(M.fair({ N: 50 }).out.high, 1.4)
  })
})
