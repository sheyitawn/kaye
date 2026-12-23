import { describe, expect, it } from 'vitest'
import { mul, type Matrix } from '../src/engine/matrix'
import { backwards, bottom, calmest, diag, fromPoles, lqr, MACHINES, pair, place, plus, poles, rank, reach, seen, ticked, times, watch, wishGain, type Pole } from '../src/engine/steer'
import { crossesAt, dockAt, dockEdge, ease, ghostAt, holds, kicksAt, laneAt, loadsAt, marks, partOf, partsGoal, pushed, standAt, type CrossesSetup, type GhostSetup } from '../src/engine/steerPics'
import { STEER_MODELS as M } from '../src/engine/steerPlots'

const near = (a: number, b: number, by = 1e-6) => expect(Math.abs(a - b), `${a} against ${b}`).toBeLessThan(by)
const same = (a: number[], b: number[], by = 1e-6) => { expect(a.length).toBe(b.length); a.forEach((v, i) => near(v, b[i], by)) }
const { boat, glider, heading, tanks, robot } = MACHINES

describe('steering with the whole state', () => {
  it('gives unit 6 its own gains back', () => {
    // Speed boat with PI for w0 = 1, z = 0.8 and the heading autopilot with PD for w0 = 1.5, z = 0.8.
    same(place(boat.A, boat.B, fromPoles(pair(1, 0.8))), [50, 55])
    same(place(heading.A, heading.B, fromPoles(pair(1.5, 0.8))), [11.25, 7])
    near(wishGain(boat.A, boat.B, boat.C, [[50, 55]]), 50)
  })
  it('puts the poles of the leaning robot where they are asked', () => {
    expect(rank(reach(robot.A, robot.B))).toBe(4)
    const wish = fromPoles([...pair(4, 0.7), ...pair(1, 0.7)]), K = place(robot.A, robot.B, wish)
    same(bottom(plus(robot.A, mul(robot.B, [K]), -1)), wish, 1e-6)
    same(K, [-16, -414.4, -28, -98], 1e-6)
  })
  it('knows what cannot be steered or seen', () => {
    // Two loads on ropes of one length: only two ways, however many kicks.
    const two = (a: number, b: number): [Matrix, Matrix] => [[[0, 1, 0, 0], [-a, 0, 0, 0], [0, 0, 0, 1], [0, 0, -b, 0]], [[0], [-1], [0], [-b / a]]]
    expect(rank(reach(...two(4.9, 4.9)))).toBe(2); expect(rank(reach(...two(4.9, 7)))).toBe(4)
    expect(rank(seen(boat.A, [[1, 0]]))).toBe(2); expect(rank(seen(boat.A, [[0, 1]]))).toBe(1)
  })
  it('an observer is the mirror image of a feedback', () => {
    const wish = fromPoles([[-1, 0], [-1, 0]]), L = watch(tanks.A, tanks.C, wish)
    same(L, [3.4, 1.5]); same(bottom(plus(tanks.A, mul(L.map((l) => [l]), tanks.C), -1)), wish)
  })
  it('best gains: the glider has 1 and √2, and the price equation holds', () => {
    const { K, S } = lqr(glider.A, glider.B, diag([1, 1]), [[1]])
    // For equal prices on both states the speed gain is √3; for a price on the place alone it is √2.
    same(K[0], [1, Math.sqrt(3)]); same(lqr(glider.A, glider.B, diag([1, 0]), [[1]]).K[0], [1, Math.SQRT2])
    const t = glider.A[0].map((_, j) => glider.A.map((r) => r[j]))
    const left = plus(plus(plus(mul(t, S), mul(S, glider.A)), mul(mul(S, glider.B), mul([[0, 1]], S)), -1), diag([1, 1]))
    left.flat().forEach((v) => near(v, 0, 1e-8))
  })
  it('the best gain costs no more than its neighbours', () => {
    const cost = (k1: number, k2: number) => { const p = M.frontier({ own: 1, k1, k2 }).out; return p.error + p.work }
    const best = cost(1, Math.SQRT2)
    near(best, Math.SQRT2, 1e-6)
    for (const [a, b] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) expect(cost(1 + a, Math.SQRT2 + b)).toBeGreaterThan(best)
  })
  it('tick by tick, long before the end, the gain is the one for ever', () => {
    const { F, G } = ticked(glider.A, glider.B, 0.01), { gains } = backwards(F, G, diag([0.01, 0]), [[0.01]], 3000, diag([0, 0]))
    same(gains[0][0], [1, Math.SQRT2], 0.02)
  })
  it('the filter gain is the best gain of the mirror image', () => {
    const { L, P } = calmest(glider.A, glider.C, diag([0, 0.01]), [[1]]), m = lqr([[0, 0], [1, 0]], [[1], [0]], diag([0, 0.01]), [[1]])
    same(L.map((l) => l[0]), m.K[0], 1e-6); same(P.flat(), m.S.flat(), 1e-6)
  })
})

describe('pictures of steering', () => {
  it('a boat with drag: closed form against small steps', () => {
    let [x, v] = [1, -0.4]
    for (let i = 0; i < 20000; i++) { const a = 0.3 - 0.5 * v; x += v * 1e-4 + (a * 1e-8) / 2; v += a * 1e-4 }
    const q = pushed([1, -0.4], 0.3, 2, 0.5)
    near(q[0], x, 1e-4); near(q[1], v, 1e-4); same(pushed([0, 1], 2, 3), [12, 7])
  })
  it('two pushes stop a glider, and the edge of what it can reach holds every order', () => {
    const p = { dt: 2, sliders: ['u0', 'u1'].map((param) => ({ param, min: -1, max: 1, step: 0.1, value: 0 })), start: [-4, 0] as [number, number], x: [-6, 6] as [number, number], y: [-3, 3] as [number, number] }
    same(dockAt(p, { u0: 1, u1: -1 }).end, [0, 0])
    const edge = dockEdge([0, 0], 1, 4)
    for (const us of [[0.9, -0.9], [0.5, 0.5], [-0.8, 0.2], [0, 0.95]]) expect(holds(edge, pushed(pushed([0, 0], us[0], 2), us[1], 2)), String(us)).toBe(true)
    expect(holds(edge, [5, 0])).toBe(false); near(Math.max(...edge.map((q) => q[0])), 8, 1e-6)
  })
  it('kicks laid tip to tail end where the machine ends', () => {
    const F = [[1, 1], [0, 0.5]], G = [[0.5], [1]], sliders = ['u0', 'u1', 'u2'].map((param) => ({ param, min: -3, max: 3, step: 1, value: 0 }))
    const k = kicksAt({ F, G, sliders, r: 5, target: [0, 0] }, { u0: 2, u1: -1, u2: 3 })
    let x: Matrix = [[0], [0]]
    for (const u of [2, -1, 3]) x = plus(mul(F, x), times(G, u))
    same(k.end, x.map((r) => r[0])); expect(k.ways).toBe(2)
  })
  it('a second jerk half a swing later stops the load, and equal ropes always swing alike', () => {
    const w = Math.sqrt(9.8 / 2), l = loadsAt({ sliders: [] }, { l1: 2, l2: 2, k1: 0.5, k2: 0.5, pause: Math.PI / w })
    near(l.one, 0, 1e-9); near(l.speed, 1)
    for (const k2 of [-0.4, 0.2, 0.7]) { const q = loadsAt({ sliders: [] }, { l1: 2, l2: 2, k1: 0.5, k2, pause: 0.8 }); near(q.one, q.two); near(q.lean(2, 5), q.lean(2, 5)) }
    const q = loadsAt({ sliders: [] }, { l1: 1, l2: 2, k1: 0.5, k2: 0.3, pause: 0.8 }); expect(Math.abs(q.one - q.two)).toBeGreaterThan(1)
    // The size of what is left is the size the swing really has.
    near(Math.max(...Array.from({ length: 4000 }, (_, i) => Math.abs(q.lean(1, 2 + i / 500)))), q.one, 1e-3)
  })
  it('poles put down with an integral: no error under a steady push', () => {
    const p: CrossesSetup = { machine: 'boat', start: [[-1, 0.5], [-1, 0]], integral: true, push: -10, wish: 2, T: 20, re: [-4, 0.5], im: 3, units: ['m', 'N'] }
    near(crossesAt(p, p.start).end, 2, 1e-3)
    near(crossesAt({ ...p, integral: false, start: [[-1, 0.5]] }, [[-1, 0.5]]).end, 2 - 10 / 62.5, 1e-3)
  })
  it('overshoot and rise of a second-order step as in the table of the book', () => {
    const step = (z: number) => { const p: CrossesSetup = { machine: 'glider', start: [], wish: 1, T: 30, re: [-4, 0], im: 3, units: ['', ''] }; return crossesAt(p, [[-z, Math.sqrt(1 - z * z)]] as Pole[]) }
    near(step(0.5).over, 16.3, 0.2); near(step(Math.SQRT1_2).over, 4.3, 0.2); near(step(0.5).settle, 8, 0.2)
    expect(marks([[0, 0], [1, 2], [2, 1]], 1).over).toBe(100)
  })
  it('the robot stands up from a small lean and falls when the motors are too weak', () => {
    const p = { sliders: [], T: 10 }
    expect(standAt(p, { lean: 5 }).fell).toBe(0); expect(standAt(p, { lean: 5, limit: 5 }).fell).toBe(1)
    // To drive forward it first rolls back.
    const go = standAt(p, { wish: 2 }); expect(go.back).toBeGreaterThan(0.01); expect(go.fell).toBe(0); expect(go.settle).toBeLessThan(10)
  })
  it('the copy: its error follows A − LC, a push stays in it until it looks for pushes', () => {
    const p: GhostSetup = { sliders: [], T: 20, seed: 1, panels: [] }
    expect(ghostAt(p, { w: 2 }).miss).toBeLessThan(1e-3)
    expect(ghostAt(p, { w: 0 }).miss).toBeCloseTo(4, 6)
    // A push d leaves an error of d·b/ω² in the place.
    near(ghostAt(p, { w: 1, d: 10 }).miss, (0.02 * 10) / 1, 1e-3)
    const q = ghostAt({ ...p, T: 30 }, { w: 1, d: 10, learn: 1 }); near(q.found, 10, 0.05); near(q.miss, 0, 1e-3)
  })
  it('a plan starts and ends at rest, and the smoother one without a jump', () => {
    for (const o of [3, 5]) { same([...ease(o, 0)].slice(0, 2), [0, 0]); same([...ease(o, 1)].slice(0, 2), [1, 0]); near((ease(o, 0.401)[0] - ease(o, 0.399)[0]) / 0.002, ease(o, 0.4)[1], 1e-5) }
    near(ease(5, 0)[2], 0); near(ease(3, 0)[2], 6)
    const l = laneAt({ mode: 'side', sliders: [], limit: 10 }, { T: 20, go: 10, v: 1, order: 5 })
    // The turn rate adds up to the heading.
    const sum = l.run.slice(0, 101).reduce((a, r, i, q) => (i ? a + ((r.order + q[i - 1].order) / 2) * 0.1 : a), 0)
    near(sum, l.run[100].turn, 0.05); near(l.jump, 0)
  })
  it('wires: only what is reached and seen shows', () => {
    expect(partOf({ in: true, out: false })).toBe('reached, not seen')
    const states = [{ name: 'a', pole: -1, in: true, out: false }, { name: 'b', pole: 1, in: true, out: true, fixed: ['in' as const, 'out' as const] }]
    expect(partsGoal({ states, goal: { text: '', shows: ['a', 'b'] } })).toBe('open')
    expect(partsGoal({ states, goal: { text: '', shows: ['a'] } })).toBe('impossible')
  })
})

describe('plots of steering', () => {
  it('what is left of a steady push with state feedback, and nothing with an integral', () => {
    near(M.byhand({ k1: 50, k2: 55, kf: 50, d: 10, T: 30 }).out.end, 1.2, 1e-3)
    near(M.carry({ a: 0, T: 40 }).out.off, 0.2, 1e-3); near(M.carry({ a: 1, T: 40, real: 80 }).out.off, 0, 1e-3)
  })
  it('a slow boat that is just passing the wish has not arrived', () => {
    const slow = M.byhand({ tie: 1, wish: 1, d: 10, k1: 20, k2: 165 }).out; near(slow.end, 1, 0.1); near(slow.off, 0.5)
    near(M.byhand({ tie: 1, wish: 1, d: 10, k1: 125, k2: 90 }).out.off, 0.08)
  })
  it('one number: the best gain is where the two bills meet', () => {
    const p = M.cheap({ a: 0, q: 4, r: 1, k: 2 }).out; near(p.best, 2); near(p.error, p.work); near(p.over, 0)
    near(M.cheap({ a: 1, q: 1, r: 1 }).out.least, 1 + Math.SQRT2)
    const d = M.deadline({ a: 0, q: 1, r: 1, T: 4 }); near(d.out.first, Math.tanh(4), 1e-6)
  })
  it('the observer as calm as a Kalman filter: same speed error', () => {
    const { P } = calmest(glider.A, glider.C, diag([0, 0.01]), [[1]]), l = M.listen({ sa: 0.1, r: 1 }).out
    near(l.least, Math.sqrt(P[1][1]), 1e-3); near(l.best, Math.sqrt(0.1), 2e-3)
  })
  it('the doubt settles where the price equation says, and grows without a sensor', () => {
    const d = M.doubt({ a: 0.2, T: 60 }).out; near(d.end, d.keep, 1e-4); near(d.pole, -Math.sqrt(0.2 ** 2 + 0.2 ** 2), 1e-4)
    expect(M.doubt({ a: 0.1, c: 0, T: 40 }).out.end).toBeGreaterThan(100); near(M.doubt({ a: -0.1, c: 0, T: 80 }).out.end, M.doubt({ a: -0.1, c: 0 }).out.keep, 1e-3)
  })
  it('a plan asks for little, a swell with the right rhythm is taken off', () => {
    expect(M.planned({}).out.most).toBeLessThan(M.planned({ plan: 0 }).out.most / 5); expect(M.planned({}).out.gap).toBeLessThan(0.02)
    expect(M.swell({}).out.stays).toBeLessThan(M.swell({ learn: 0 }).out.stays / 20)
  })
  it('a wind meter that reads right leaves nothing to correct', () => { near(M.ahead({ trust: 100 }).out.worst, 0, 0.05); near(M.ahead({ trust: 50 }).out.worst, M.ahead({}).out.worst / 2, 0.05) })
  it('the detour cannot be undone: the exact answer still dips', () => {
    expect(M.undo({ w: 5 }).out.under).toBeGreaterThan(100); near(M.undo({ w: 1, a: 0 }).out.under, 0); near(M.undo({ w: 5 }).out.first, 25)
  })
  it('an unstable copy: Euler steps that are too long', () => { expect(M.looptime({ h: 0.5 }).out.fastest).toBeGreaterThan(1); expect(M.looptime({ h: 0.5, exact: 1 }).out.fastest).toBeLessThan(1); expect(poles([[0, 1], [-1, 0]]).map((p) => Math.abs(p[1]))).toEqual([1, 1]) })
})

it('no chart name is used twice', () => {
  const groups = Object.values(import.meta.glob<Record<string, unknown>>('../src/engine/*Plots.ts', { eager: true })).flatMap((m) => Object.entries(m).filter(([k]) => k.endsWith('_MODELS')).flatMap(([, v]) => Object.keys(v as object)))
  expect(groups.length).toBeGreaterThan(50)
  expect(groups.filter((n, i) => groups.indexOf(n) !== i)).toEqual([])
})
