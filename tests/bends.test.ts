import { describe, expect, it } from 'vitest'
import { adjoint, askAt, bentAt, fanAt, fixAt, fold, heap, hold, join, RAD, sight, undo, unhold, type FixSetup, type Pose } from '../src/engine/bends'
import { BEND_MODELS as M } from '../src/engine/bendPlots'
import { dialAt, helm, swingAt, voyage, type HelmSetup, type VoyageSetup } from '../src/engine/heading'
import { flip, mul } from '../src/engine/matrix'
import { bestTags, comb, copiesOf, counts, draws, loudAt, nearestTags, swarmAt, swarmRound, swarmStart, swarmStep, tagsAt, weighted, type SwarmSetup, type TagsSetup, type VoteSetup } from '../src/engine/swarm'
import { seeded } from '../src/engine/filters'
import { angleOf, arrowOf, bestLay, laid, middle, on, overlayAt, overlayPose, overlayPress, patternAt, relaxAt, spinAt, turned, type OverlaySetup, type V3 } from '../src/engine/turns'

const near = (a: number, b: number, by = 1e-6) => expect(Math.abs(a - b), `${a} against ${b}`).toBeLessThan(by)

describe('a bell through a bent rule', () => {
  it('a square: the averages and spreads that can be worked out on paper', () => {
    const [m, s] = [3, 0.8], b = bentAt({ rule: 'square', set: { m, s, k: 1 } })
    near(b.true.m, m * m + s * s); near(b.true.s ** 2, 4 * m * m * s * s + 2 * s ** 4, 1e-4)
    near(b.ruler.m, m * m); near(b.ruler.s, 2 * m * s)
    // With kappa = 2 the asked points get both right, with another kappa only the average.
    near(b.points.m, b.true.m); near(b.points.s, b.true.s, 1e-4)
    const c = bentAt({ rule: 'square', set: { m, s, k: 1, kappa: 0.5 } })
    near(c.points.m, b.true.m); near(c.points.s ** 2, 4 * m * m * s * s + 0.5 * s ** 4)
  })
  it('a straight rule: all three agree, and 95% lie within two spreads', () => {
    const b = bentAt({ rule: 'line', set: { m: 2, s: 1.5, k: -3, c: 4 } })
    for (const v of [b.true, b.ruler, b.points]) { near(v.m, -2, 1e-6); near(v.s, 4.5, 1e-4) }
    near(b.inside, 95.45, 0.3)
  })
  it('the way ahead of a shaken angle falls short by e^(−s²/2)', () => near(bentAt({ rule: 'ahead', set: { m: 0, s: 20, far: 50 } }).true.m, 50 * Math.exp(-((20 * RAD) ** 2) / 2), 1e-4))
  it('the drawn heap holds everything that lies in the picture', () => near(heap(bentAt({ rule: 'square', set: { m: 3, s: 0.3 } }).out, 0, 20).reduce((a, p) => a + (p[1] * 20) / 60, 0), 1, 1e-3))
})

describe('one fix off a landmark', () => {
  it('the slopes are those of the bent rule', () => {
    const at: [number, number] = [3, -4], mark: [number, number] = [-5, 9], d = 1e-6
    const s = sight('both', mark, at)
    for (const c of [0, 1]) { const q: [number, number] = [at[0], at[1]]; q[c] += d; const z = sight('both', mark, q).z; s.H.forEach((h, i) => near((z[i] - s.z[i]) / d, h[c], 1e-5)) }
    near(sight('bearing', [0, 10], [0, 0]).z[0], 0); near(sight('bearing', [10, 0], [0, 0]).z[0], Math.PI / 2)
  })
  const p: FixSetup = { prior: { at: [0, 0], long: 10, short: 10, turn: 0 }, marks: [{ at: [20, 10], kind: 'both' }], truth: [6, -5], set: { sr: 1, sb: 5 } }
  it('with little doubt before, ruler, second ruler and points agree with the truth', () => {
    for (const way of [0, 1, 2]) { const f = fixAt({ ...p, truth: [0.4, -0.3] }, { way, n: 3, wide: 0.05 }, 4); near(f.off, 0, 0.02); near(f.inside, 86.5, 2) }
  })
  it('with a lot of doubt the ruler is too sure, and laying it again helps', () => {
    const [once, again] = [fixAt(p, { way: 0 }, 40), fixAt(p, { way: 1, n: 4 }, 40)]
    expect(once.inside).toBeLessThan(70); expect(again.inside).toBeGreaterThan(80); expect(again.off).toBeLessThan(once.off / 10)
  })
})

describe('small motions in the plane', () => {
  const list: Pose[] = [[1, 0.2, 0.7], [2, -1, -2.1], [0.3, 0, 0], [0, 0, 1e-9]]
  it('holding and letting go undo each other, and so do a pose and its way back', () => list.forEach((v) => { unhold(hold(v)).forEach((q, i) => near(q, v[i], 1e-7)); join(v, undo(v)).forEach((q) => near(q, 0)) }))
  it('holding for one second is the same as two halves', () => { const v: Pose = [1.2, 0.4, 0.9], h = hold(v.map((x) => x / 2) as Pose); join(h, h).forEach((q, i) => near(q, hold(v)[i])) })
  it('the adjoint moves a small push from behind a pose to in front of it', () => {
    const T: Pose = [3, -2, 0.8], e: Pose = [1e-4, -2e-4, 3e-4], f = mul(adjoint(T), e.map((v) => [v])).map((r) => r[0]) as Pose
    join(T, hold(e)).forEach((q, i) => near(q, join(hold(f), T)[i], 1e-6))
  })
  it('only the first heading is in doubt: the bell of small motions is honest at any size, the ellipse is not', () => {
    const f = fanAt({ set: { n: 1, go: 40, sh: 0.01, sg: 0.05, s0: 20 }, seed: 4 })
    near(f.bent, 90, 5); expect(f.ruler).toBeLessThan(60)
    const g = fanAt({ set: { n: 10, go: 1, sh: 1, sg: 0.1 }, seed: 4 })
    near(g.bent, 90, 5); near(g.ruler, 90, 5)
  })
})

describe('directions', () => {
  it('350, 10 and 20 degrees: the numbers are nonsense, the arrows are not', () => { const d = dialAt({ start: [], snap: 1 }, [350, 10]); near(d.mean % 360, 0, 1e-6); near(d.plain, 180); near(d.length, Math.cos(10 * RAD)) })
  it('opposite directions have no middle', () => expect(dialAt({ start: [], snap: 1 }, [90, 270]).mean).toBeNaN())
  it('folding', () => { near(fold(3 * Math.PI) ** 2, Math.PI ** 2); near(fold(-0.2 + 4 * Math.PI), -0.2) })
  it('iron on board: a fixed pull gives one wave per turn, and taking it off again gives nothing', () => {
    const s = swingAt({ set: { x: 20, y: 0 }, seed: 1 })
    near(s.worst, Math.asin(0.2) / RAD, 0.1)
    near(swingAt({ set: { x: 20, y: -10, k: 15 }, seed: 1 }, { fx: 20, fy: -10, fk: 15 }).worst, 0)
  })
})

const course: HelmSetup = { course: 'zigzag', set: { rate: 6, leg: 10, bias: 0.5, start: 350 }, n: 400, dt: 0.5, seed: 1, since: 60 }
describe('a heading filter', () => {
  const many = (set: Record<string, number>) => Array.from({ length: 20 }, (_, i) => helm(course, set, i + 1)), mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length
  it('finds the bias of the gyro, and says honestly how sure it is', () => { const l = many({}); near(mean(l.map((h) => h.biasoff)), 0, 0.06); expect(mean(l.map((h) => h.inside))).toBeGreaterThan(91) })
  it('without the bias in the state it runs beside the truth', () => expect(mean(many({ order: 1 }).map((h) => h.error))).toBeGreaterThan(2 * mean(many({}).map((h) => h.error))))
  it('without the short way round, north throws it off', () => expect(mean(many({ wrap: 0 }).map((h) => h.worst))).toBeGreaterThan(90))
  it('another setting of the filter does not change the noise', () => expect(helm(course, { r: 9 }).compass).toEqual(helm(course).compass))
})

const trip: VoyageSetup = { legs: [[40, 0], [15, 6], [40, 0], [15, 6], [40, 0], [15, 6], [40, 0]], set: {}, seed: 1, since: 20 }
describe('the filter of the boat', () => {
  const err = (set: Record<string, number>, gap?: [number, number]) => Array.from({ length: 8 }, (_, i) => voyage({ ...trip, gap }, set, i + 1)).reduce((a, v) => a + (gap ? v.gap : v.error), 0) / 8
  it('does better than a bare fix, and each correction pays', () => {
    const plain = err({})
    expect(plain).toBeLessThan(1.5)
    expect(err({ arm: 3 })).toBeGreaterThan(2.5); near(err({ arm: 3, armtold: 3 }), plain, 0.15)
    expect(err({ late: 1.5 })).toBeGreaterThan(2.5); near(err({ late: 1.5, latetold: 1.5 }), plain, 0.3)
    expect(err({}, [95, 125])).toBeGreaterThan(2 * plain)
    const head = (set: Record<string, number>) => Array.from({ length: 8 }, (_, i) => voyage(trip, set, i + 1).headerr).reduce((a, b) => a + b, 0) / 8
    expect(head({ order: 1 })).toBeGreaterThan(3 * head({})); expect(head({ wrap: 0 })).toBeGreaterThan(20)
  })
})

describe('copying guesses', () => {
  const w = [0.1, 0.2, 0.3, 0.4]
  it('the comb never strays by more than one copy, whatever its start', () => { for (let r = 0; r < 1; r += 0.05) copiesOf({ names: [], weights: w, teeth: 10, start: 0, seed: 1 }, comb(w, 10, r)).forEach((c, i) => { expect(c).toBeGreaterThanOrEqual(Math.floor(10 * w[i] - 1e-9)); expect(c).toBeLessThanOrEqual(Math.ceil(10 * w[i] + 1e-9)) }) })
  it('with equal weights it copies each one exactly once; free draws don’t', () => {
    const even = Array<number>(50).fill(1)
    expect(comb(even, 50, 0.3)).toEqual(even.map((_, i) => i))
    expect(new Set(draws(even, 50, seeded(1))).size).toBeLessThan(40)
  })
  it('free draws are right on average', () => { const l = draws(w, 40000, seeded(2)); w.forEach((v, i) => near(l.filter((k) => k === i).length / 40000, v, 0.01)) })
  it('counts the guesses that count', () => { near(counts([0.25, 0.25, 0.25, 0.25]), 4); near(counts([1, 0, 0]), 1); near(counts(w), 1 / 0.3) })
  const p: SwarmSetup = { r: 20, marks: [[-10, 12], [14, 8]], kind: 'range', truth: [-4, -8], moves: [[2, 1]], set: { n: 600, shake: 0.4, noise: 0.5, told: 1 }, seed: 3, buttons: ['round'] }
  it('finds the boat from anywhere', () => { let q = swarmStart(p); for (let i = 0; i < 8; i++) q = swarmRound(p, {}, q); expect(swarmAt(q).off).toBeLessThan(1.2); near(q.at[0], 12); near(q.at[1], 0) })
  it('copying alone makes a swarm sure of nothing: free draws end with one ancestor', () => {
    let q = swarmStart(p, { n: 30, way: 0 })
    for (let i = 0; i < 300; i++) q = swarmStep(p, { n: 30, way: 0 }, q, 'copy')
    expect(swarmAt(q).kinds).toBe(1)
    let c = swarmStart(p, { n: 30, way: 1 })
    for (let i = 0; i < 50; i++) c = swarmStep(p, { n: 30, way: 1 }, c, 'copy')
    expect(swarmAt(c).kinds).toBe(30)
  })
})

describe('votes and matches', () => {
  const dots: [number, number][] = [[0, 1], [1, 1.5], [2, 2], [3, 2.5], [4, 9], [5, 3.5], [6, 4]]
  const p: VoteSetup = { dots, x: [0, 6], y: [0, 10], tol: 0.2, mode: 'loud', line: [1, 0.5], names: ['', ''], set: { cost: 2, scale: 0.5 } }
  it('plain squares are dragged along, weighing again lets go', () => { expect(loudAt(p, { rounds: 0 }).off).toBeGreaterThan(0.8); expect(loudAt(p, { rounds: 12 }).off).toBeLessThan(0.05) })
  it('the weighted line', () => { const l = weighted([[0, 1], [2, 5], [4, 9]], [1, 5, 2]); near(l[0], 1); near(l[1], 2) })
  const t: TagsSetup = { r: 20, marks: [{ name: 'A', at: [-8, 0] }, { name: 'B', at: [0, 0] }, { name: 'C', at: [8, 0] }, { name: 'D', at: [8, 10] }], spots: [[-3, 1], [5, 1], [13.2, 10.8]], own: 0.5, shared: 5, unit: 'm', goal: { text: '' } }
  it('all together they find the shift that each alone gets wrong', () => {
    expect(bestTags(t)[0].pick).not.toEqual(nearestTags(t))
    const best = bestTags(t)[0], at = (s: [number, number]) => best.pick.reduce((a, m, j) => a + ((t.marks[m].at[0] - t.spots[j][0] - s[0]) ** 2 + (t.marks[m].at[1] - t.spots[j][1] - s[1]) ** 2) / 0.25, 0) + (s[0] ** 2 + s[1] ** 2) / 25
    const { shift } = tagsAt(t, best.pick)
    near(at(shift), best.bill)
    for (const d of [0.01, -0.01]) { expect(at([shift[0] + d, shift[1]])).toBeGreaterThan(best.bill); expect(at([shift[0], shift[1] + d])).toBeGreaterThan(best.bill) }
  })
})

describe('turns in space', () => {
  const v: V3 = [0.4, -0.9, 0.3]
  it('an arrow, its turn, and back', () => { const R = turned(v); arrowOf(R).forEach((q, i) => near(q, v[i])); mul(R, flip(R)).forEach((r, i) => r.forEach((q, j) => near(q, i === j ? 1 : 0))); near(angleOf(R), Math.hypot(...v) / RAD) })
  it('turns clockwise and anticlockwise as they should', () => on(turned([0, 0, Math.PI / 2]), [1, 0, 0]).forEach((q, i) => near(q, [0, 1, 0][i])))
  it('small turns: both orders differ by about their product', () => near(spinAt({ mode: 'order', set: { a: 4, b: 6 }, seed: 1 }).apart * RAD, 4 * 6 * RAD * RAD, 1e-4))
  it('the middle of turns about one axis is the middle of the angles, and it is a rotation', () => { const m = middle([10, 20, 60].map((d) => turned([0, 0, d * RAD]))); near(arrowOf(m.R)[2] / RAD, 30); near(m.steps.at(-1)!, 0) })
  it('a shaken arrow is shorter on average, as the formula says', () => { const s = spinAt({ mode: 'doubt', set: { sx: 10, sy: 10, sz: 10 }, seed: 1 }); near(s.length, 1 - (10 * RAD) ** 2); near(s.seen, s.length, 0.01) })
})

const quay: [number, number][] = [[0, 0], [6, 0], [6, 4], [10, 4], [10, 9], [3, 11]]
describe('laying clouds on top of each other', () => {
  const pose: Pose = [2, -1, 0.4], back = undo(pose), p: OverlaySetup = { model: quay, scan: laid(quay, back), known: true, set: { x: 0, y: 0, turn: 0 }, x: [0, 1], y: [0, 1] }
  it('finds shift and turn in one go, and nothing nearby is better', () => {
    bestLay(p.scan, quay).forEach((v, i) => near(v, pose[i]))
    const rough = p.scan.map(([a, b], i): [number, number] => [a + 0.3 * Math.sin(5 * i), b + 0.2 * Math.cos(9 * i)]), best = bestLay(rough, quay), q = { ...p, scan: rough }, bill = overlayAt(q, best).bill
    for (const k of [0, 1, 2]) for (const d of [0.01, -0.01]) { const o: Pose = [...best]; o[k] += d; expect(overlayAt(q, o).bill).toBeGreaterThan(bill) }
  })
  it('middle on middle, then the best turn: the same place', () => near(overlayAt(p, overlayPress(p, overlayPress(p, overlayPose({}), 'middle'), 'turn')).bill, 0))
  it('without names: from close by it finds the place, round by round', () => { const q = { ...p, known: false }; let at: Pose = [1.4, -0.6, 0.3]; for (let i = 0; i < 6; i++) at = overlayPress(q, at, 'round'); near(overlayAt(q, at).bill, 0) })
})
describe('a loop pulled shut', () => {
  const steps = Array.from({ length: 24 }, (_, i): [number, number] => [5, i % 6 === 5 ? 90 : 0])
  it('the bill falls until nothing moves any more', () => {
    const r = relaxAt({ steps, set: { drift: 1.2, scale: 2, noise: 0.5, rounds: 6 }, seed: 2 })
    expect(r.gap).toBeLessThan(0.1); expect(r.worst).toBeLessThan(r.rawgap / 5); near(r.bills[5], r.bills[6], 1e-6); expect(r.bills[2]).toBeLessThan(r.bills[0] / 100)
  })
  it('without the spring everything stays as it was', () => { const r = relaxAt({ steps, set: { drift: 1.2, loop: 0, rounds: 2 }, seed: 2 }); near(r.gap, r.rawgap, 1e-4); near(r.bill, 0, 1e-6) })
  it('the table of a mapping problem is counted right', () => {
    const q = patternAt({ set: { poses: 6, marks: 12, sight: 3 } }), each = (i: number) => (i < 6 ? 6 : 3)
    near((100 * q.cells.flatMap((row, i) => row.map((v, j) => v * each(i) * each(j))).reduce((a, b) => a + b, 0)) / q.n ** 2, q.full)
  })
})

describe('plots', () => {
  it('two cameras: laying the ruler again walks to the top, not to the average', () => { const o = M.stereo({ n: 8 }).out; near(o.x, o.top, 0.02); expect(Math.abs(o.mean - o.x)).toBeGreaterThan(0.3) })
  it('drift of an inertial sensor', () => { near(M.strap({ tilt: 1, t: 10 }).out.off, (9.81 * RAD * 100) / 2); near(M.strap({ gyro: 3600, t: 6 }).out.off, (9.81 * RAD * 216) / 6) })
  it('straight on, a current and a wrong log look the same; after a turn they don’t', () => { near(M.prints({ turn: 0 }).out.left, 0, 1e-4); expect(M.prints({ turn: 90 }).out.left).toBeGreaterThan(40) })
  it('tries for a vote', () => { expect(M.tries({ n: 2, good: 50, sure: 99 }).out.need).toBe(17); expect(M.tries({ n: 1, good: 90, sure: 90 }).out.need).toBe(1) })
  it('drawn from the target itself, every guess counts', () => near(M.ratio({ gm: 1.5, gs: 1 }).out.eff, 100, 0.1))
})

describe('two uncertain numbers, asked at five points', () => {
  const p = { rule: 'polar' as const, at: [50, 90] as [number, number], long: [0.4, 20] as [number, number], seed: 3 }
  it('distance and angle to a place: the truth is e^(−s²/2) of the way, and the ruler sees nothing of it', () => {
    const a = askAt(p), s = 20 * RAD
    near(a.real.m[1], 50 * Math.exp(-s * s / 2), 1e-3); near(a.ruler.m[1], 50); near(a.ruler.m[0], 0)
    expect(Math.abs(a.points.m[1] - a.real.m[1])).toBeLessThan(0.1)
  })
  it('the weights always give back a straight rule: tiny doubts, whatever the spread of the points', () => {
    for (const alpha of [0.1, 0.5, 1]) for (const root of [0, 1]) {
      const a = askAt({ ...p, link: 0.6 }, { alpha, root, wide: 0.01 })
      a.points.m.forEach((v, i) => near(v, a.real.m[i], 1e-3)); a.points.P.forEach((v, i) => near(v, a.real.P[i], 1e-4))
    }
  })
})

describe('models over time', () => {
  it('learning the noise: a long memory is calm but late, a short one the other way round', () => {
    const [short, long] = [5, 60].map((last) => M.trail({ last }).out)
    expect(long.wobble).toBeLessThan(short.wobble); expect(long.late).toBeGreaterThan(short.late)
  })
  it('an inertial box alone runs away, and satellites hold it', () => {
    const o = M.aided({ seed: 5 }).out
    expect(o.alone).toBeGreaterThan(10 * o.worst)
  })
  it('two turns one after the other differ from both at once by half the cross product', () => {
    const q = spinAt({ mode: 'order', set: { a: 2, b: 2 }, seed: 1 })
    near(q.late, (0.5 * (2 * RAD) ** 2) / RAD, 1e-3); near(q.apart, ((2 * RAD) ** 2) / RAD, 1e-3)
  })
})
