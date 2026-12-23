import { describe, expect, it } from 'vitest'
import { circleAt, effect, everything, shareAt, shares, slantAt, type Motor } from '../src/engine/hullforces'
import { aimAt, aimGoal, chaseAt, crestsAt, curvesAt, driftAt, driftGoal, dubins, followAt, legOf, manyTrips, OTTER, otterRates, otterShare, RAD, ssa, type FollowSetup } from '../src/engine/sea'
import { SEA_MODELS as M } from '../src/engine/seaPlots'

const north: Pick<FollowSetup, 'pts' | 'from'> = { pts: [[0, 0], [0, 100]], from: [0, 0, 0] }

describe('following a line', () => {
  it('measures along and beside a leg, starboard positive', () => {
    expect(legOf([0, 0], [0, 10], 3, 4)).toMatchObject({ pi: 0, s: 4, y: 3 })
    const g = legOf([0, 0], [10, 0], 4, 3)
    expect(g.s).toBeCloseTo(4); expect(g.y).toBeCloseTo(-3)
  })
  it('a current leaves the plain law a steady gap of Δ·Vc/√(U² − Vc²)', () => {
    const q = followAt(north, { current: 0.5, T: 90 })
    expect(q.out.end).toBeCloseTo((8 * 0.5) / Math.sqrt(1.5 ** 2 - 0.5 ** 2), 2)
    expect(q.out.crab).toBeCloseTo(Math.asin(1 / 3) / RAD, 1)
  })
  it('an integral, a learned crab angle and a measured course all close the gap', () => {
    for (const law of [2, 3, 4]) expect(followAt(north, { law, current: 0.5, T: 90 }).out.gap).toBeLessThan(0.15)
    expect(followAt(north, { law: 3, current: 0.5, T: 90 }).beta / RAD).toBeCloseTo(19.4, 0)
  })
  it('swings when she looks too near, and goes round the corners either way', () => {
    const off = { pts: north.pts, from: [12, 0, 0] as [number, number, number] }
    expect(followAt(off, { delta: 1 }).out.over).toBeGreaterThan(2)
    expect(followAt(off, { delta: 8 }).out.over).toBeLessThan(0.1)
    const pts: [number, number][] = [[0, 0], [0, 40], [40, 40]]
    expect(followAt({ pts, from: [0, 0, 0] }, { R: 6, T: 90 }).out.worst).toBeLessThan(followAt({ pts, from: [0, 0, 0] }, { R: 1, T: 90 }).out.worst)
    expect(followAt({ pts, from: [0, 0, 0] }, { R: 1, T: 90 }).out.legs).toBe(2)
  })
  it('many trips: harder surprises, fewer good ones', () => {
    const p: FollowSetup = { r: 60, ...north, set: { current: 0.3, law: 2, T: 90 } }
    expect(manyTrips(p, { tough: 0 }).out.ok).toBe(100)
    expect(manyTrips(p, { tough: 3 }).out.ok).toBeLessThan(manyTrips(p, { tough: 1 }).out.ok)
  })
})

describe('the Otter', () => {
  it('reaches her published top speed at full thrust', () => {
    let x = [0, 0, 0, OTTER.nmax, OTTER.nmax]
    for (let i = 0; i < 4000; i++) { const k = otterRates(x, [OTTER.nmax, OTTER.nmax]); x = x.map((v, j) => v + 0.02 * k[j]) }
    expect(x[0]).toBeGreaterThan(3); expect(x[0]).toBeLessThan(3.15)
    expect(x[2]).toBeCloseTo(0)
  })
  it('turns to starboard when the port propeller pushes harder', () => {
    const [a, b] = otterShare(60, 10)
    expect(a).toBeGreaterThan(b)
    expect(otterRates([1, 0, 0, a, b], [a, b])[2]).toBeGreaterThan(0)
    expect(OTTER.kpos * (a * a + b * b)).toBeCloseTo(60)
    expect(OTTER.arm * OTTER.kpos * (a * a - b * b)).toBeCloseTo(10)
  })
})

describe('geometry', () => {
  it('the lookahead law: 45° when she’s as far off as she looks ahead', () => {
    const p = { r: 20, from: [0, -10] as [number, number], to: [0, 10] as [number, number], boat: [8, 0] as [number, number], show: 'aim' as const, set: { delta: 8 } }
    expect(aimAt(p, [8, 0], {}).out).toMatchObject({ y: 8, far: 8 })
    expect(aimAt(p, [8, 0], {}).out.chi).toBeCloseTo(315)
    expect(aimGoal({ ...p, goal: { text: '', out: { far: [3, 3] } } })).toBe('open')
    expect(aimGoal({ ...p, goal: { text: '', out: { far: [90, 99] } } })).toBe('impossible')
  })
  it('the circle: aims at where it cuts the leg', () => {
    const q = aimAt({ r: 20, from: [0, -10], to: [0, 10], boat: [3, 0], show: 'circle', set: { delta: 5 } }, [3, 0], {})
    expect(q.out.ahead).toBeCloseTo(4)
    expect(q.out.bend).toBeCloseTo(-Math.atan2(3, 4) / RAD)
  })
  it('heading plus current: sin of the crab angle is current over speed', () => {
    const a = -Math.asin(0.5 / 1.5) / RAD
    expect(driftAt({ path: 0 }, { head: a }).out.miss).toBeCloseTo(0)
    expect(driftAt({ path: 0 }, { head: a }).out.ground).toBeCloseTo(Math.sqrt(2))
    expect(driftGoal({ path: 0, set: { current: 2 }, sliders: [{ param: 'head', min: -90, max: 90, step: 1, value: 0 }], goal: { text: '', out: { off: [0, 1] } } })).toBe('impossible')
  })
  it('Dubins: every curve ends at the goal, the shortest is never shorter than straight on', () => {
    let k = 7
    const r = () => (k = (k * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 300; i++) {
      const [a, b] = [[0, 0, 6.28 * r()], [30 * r() - 15, 30 * r() - 15, 6.28 * r()]], all = dubins(a, b, 4)
      for (const c of all) if (c.pts.length) expect(Math.hypot(c.pts.at(-1)![0] - b[0], c.pts.at(-1)![1] - b[1])).toBeLessThan(0.01)
      expect(Math.min(...all.map((c) => c.long))).toBeGreaterThanOrEqual(Math.hypot(b[0], b[1]) - 1e-6)
    }
    expect(curvesAt({ r: 20, from: [0, 0, 0], to: [10, 0, 180] }, { R: 5 }).out.long).toBeCloseTo(5 * Math.PI, 1)
  })
  it('the learned crab angle stays inside its fence, and the fence helps from far away', () => {
    const p = { pts: [[0, 0], [0, 200]] as [number, number][], from: [60, 0, 0] as [number, number, number] }, v = { law: 3, T: 130, gamma: 0.02, current: 0.4, toward: 90 }
    for (const bound of [10, 25]) expect(Math.abs(followAt(p, { ...v, bound }).out.beta)).toBeLessThanOrEqual(bound + 1e-9)
    expect(Math.abs(followAt(p, { ...v, bound: 20 }).out.end)).toBeLessThan(1)
  })
  it('a hundred trips are a hundred, also when the number stands in the picture and not in a slider', () => {
    const p = { pts: [[0, 0], [0, 30]] as [number, number][], from: [0, 0, 0] as [number, number, number], r: 20, set: { n: 7, T: 30, tough: 0 } }
    expect(manyTrips(p, {}).trips).toHaveLength(7); expect(manyTrips(p, { n: 3 }).trips).toHaveLength(3); expect(manyTrips(p, {}).out.ok).toBe(100)
  })
  it('meeting a drifter: with only a current she goes straight, with wind leading is quicker', () => {
    const p = { r: 30, boat: [-20, -20] as [number, number], target: [10, 15] as [number, number] }
    expect(chaseAt(p, { wind: 0, current: 0.8, toward: 120 }).out.bend).toBeLessThan(0.1)
    expect(chaseAt(p, { law: 1 }).out.time).toBeLessThan(chaseAt(p, { law: 0 }).out.time)
  })
  it('waves: 1.56 m times the period squared; against them more often, with them less', () => {
    const at = (head: number) => crestsAt({ r: 30 }, { period: 4, dir: 180, head }).out
    expect(at(0).long).toBeCloseTo(1.561 * 16, 1)
    expect(at(0).meet).toBeLessThan(4); expect(at(180).meet).toBeGreaterThan(4); expect(at(90).meet).toBeCloseTo(4)
  })
})

describe('forces on a hull', () => {
  it('a fin aft, weight ahead or a gyro make her hold her line', () => {
    const run = (v: Record<string, number>) => slantAt({ view: 'nudge' }, v).out
    expect(run({ fin: 50 }).steady).toBe(0); expect(run({ fin: 200 }).steady).toBe(1)
    expect(run({ fin: 100, cg: 0 }).C).toBeLessThan(run({ fin: 100, cg: 0.2 }).C)
    expect(run({ kr: 60 }).C).toBeGreaterThan(run({ kr: 0 }).C)
    expect(run({ fin: 50 }).off).toBeGreaterThan(90); expect(run({ fin: 200 }).off).toBeLessThan(20)
    expect(slantAt({ view: 'flow' }, { beta: 10 }).out.moment).toBeLessThan(0)
  })
  it('the ferry: first a little the wrong way, more rudder a tighter circle, turning about a point near her bow', () => {
    const at = (rudder: number) => circleAt({ view: 'track' }, { rudder, T: 90 }).out
    expect(at(20).kick).toBeGreaterThan(0); expect(at(20).stern).toBeGreaterThan(at(20).kick)
    expect(at(35).tactical).toBeLessThan(at(15).tactical); expect(at(35).lost).toBeGreaterThan(at(15).lost)
    expect(at(20).pivot).toBeGreaterThan(4); expect(at(20).pivot).toBeLessThan(7)
  })
  const two: Motor[] = [{ name: 'port', at: [-0.6, -0.4], dir: 0, max: 30, min: -18 }, { name: 'starboard', at: [-0.6, 0.4], dir: 0, max: 30, min: -18 }]
  it('two motors: half the push each, plus and minus the moment over the width', () => {
    expect(effect(two[0])).toEqual([1, 0, 0.4])
    expect(shares(two, [30, 6], [0, 2], [1, 1])!.map((v) => +v.toFixed(6))).toEqual([22.5, 7.5])
    const q = (rule: number) => shareAt({ motors: two, wishes: 'XN' }, { X: 50, N: 12, rule }).out
    expect(q(0).N).toBeCloseTo(8); expect(q(1).N / q(1).X).toBeCloseTo(12 / 50); expect(q(2).N).toBeCloseTo(12)
    const xs = everything(two).map((c) => c[1])
    expect(Math.max(...xs)).toBeCloseTo(0.4 * 48)
  })
  it('more motors than wishes: weights shift the load, the sum stays', () => {
    const four: Motor[] = [[0.7, -0.4, 45], [0.7, 0.4, -45], [-0.7, -0.4, -45], [-0.7, 0.4, 45]].map(([x, y, dir], i) => ({ name: `m${i}`, at: [x, y], dir, max: 99, min: -99 }))
    for (const w1 of [1, 10, 1e6]) { const o = shareAt({ motors: four, wishes: 'XYN' }, { X: 20, Y: 10, N: 5, w1 }).out; expect(o.X).toBeCloseTo(20); expect(o.Y).toBeCloseTo(10); expect(o.N).toBeCloseTo(5); if (w1 > 1e5) expect(o.f1).toBeCloseTo(0, 3) }
  })
})

describe('live plots at sea', () => {
  it('K and T: rate K·u, heading behind by K·u·T; a zigzag gives them back', () => {
    const o = M.helmstep({ K: 0.2, T: 2, u: 30, end: 30, what: 1 }).out
    expect(o.end).toBeCloseTo(6 * (30 - 2), 3)
    const z = M.zigzag({ K: 0.25, T: 1.6, u: 40, turn: 20 }).out
    expect((z.peak2 - z.peak1) / z.area).toBeCloseTo(0.25, 2)
  })
  it('the unsteady boat keeps turning, a crooked one keeps the same turn from both sides', () => {
    expect(M.letgo({ n1: -1 }).out.right).toBeCloseTo(Math.sqrt(20), 1); expect(M.letgo({ n1: -1 }).out.left).toBeCloseTo(-Math.sqrt(20), 1)
    expect(M.letgo({ bias: 10 }).out.apart).toBeLessThan(0.01); expect(M.letgo({ bias: 10 }).out.right).toBeGreaterThan(1)
    expect(M.spiral({ n1: -1 }).out.wide).toBeGreaterThan(10); expect(M.spiral({ n1: 1 }).out.wide).toBe(0)
  })
  it('a smooth wish with feedforward is followed closely; a slow rudder overshoots', () => {
    const p = { ref: 1, amax: 8, T: 1 }
    expect(M.wheelhouse({ ...p, ff: 1 }).out.apart).toBeLessThan(0.5); expect(M.wheelhouse(p).out.apart).toBeGreaterThan(5)
    expect(M.wheelhouse({ quick: 20 }).out.over).toBeGreaterThan(10); expect(M.wheelhouse({}).out.over).toBeLessThan(0.1)
    expect(M.wheelhouse({ wind: 20, tw: 12, end: 60 }).out.error).toBeCloseTo(-4, 1)
    expect(Math.abs(M.wheelhouse({ wind: 20, tw: 12, ki: 1, end: 80 }).out.error)).toBeLessThan(0.1)
  })
  it('looking ahead less than U/(2ζω) is unsteady', () => {
    expect(M.lookout({ delta: 0.75 }).out.damp).toBeCloseTo(0, 2); expect(M.lookout({ delta: 0.5 }).out.damp).toBeLessThan(0); expect(M.lookout({ delta: 10 }).out.damp).toBeGreaterThan(0.9)
  })
  it('waves: the highest third is close to Hs on a long record; the spectrum’s area is Hs²/16', () => {
    const line = M.swells({ Hs: 1, gamma: 3.3 }).line, area = line.slice(1).reduce((s, q, i) => s + ((q[1] + line[i][1]) / 2) * (q[0] - line[i][0]), 0)
    expect(area).toBeCloseTo(1 / 16, 3)
    expect(M.swells({ Hs: 1, what: 1, lines: 200, end: 600 }).out.third).toBeGreaterThan(0.8)
  })
  it('a wave filter: less shaking for the motors, and the observer without the delay', () => {
    const at = (sort: number) => M.sieve({ sort }).out
    expect(at(1).shake).toBeLessThan(at(0).shake / 2); expect(at(3).shake).toBeLessThan(at(2).shake)
    expect(at(1).over).toBeGreaterThan(at(3).over + 1)
  })
  it('switched on in a stream: water speed F/d either way, ground speed with the stream; no satellites: the doubt', () => {
    const o = M.adrift({ F: 30, c: -0.5, end: 60 }).out
    expect(o.water).toBeCloseTo(1.2, 3); expect(o.ground).toBeCloseTo(0.7, 3); expect(o.wrong).toBeCloseTo(1.2, 3)
    const b = M.blackout({ U: 1.2, cur: 0.15, bias: 0.1, log: 4 }).out
    expect(b.minute).toBeCloseTo(Math.hypot(9, 2.88, 3.77), 1); expect(b.two).toBeCloseTo(Math.hypot(18, 5.76, 15.08), 1)
  })
  it('model tests, propellers, drag', () => {
    expect(M.tub({ scale: 25 }).out).toMatchObject({ long: 1.6, speed: 1.2, force: 15625, time: 5 })
    expect(M.screw({ U: 0 }).out.T).toBeCloseTo(1025 * 400 * 0.2 ** 4 * 0.45, 3)
    expect(M.holds({}).out.top).toBeCloseTo(1.25); expect(M.revs({ fix: 1, dead: 5, wish: 50 }).out.got).toBeCloseTo(15)
    expect(ssa(3 * Math.PI)).toBeCloseTo(-Math.PI, 5)
  })
})
