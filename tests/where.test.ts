import { describe, expect, it } from 'vitest'
import { chanceOf, coastAt, gridmapAt, hatchAt, oddsOf, placesGoal, policyAt, postsDrive, postsLook, postsStart, postsTie, routeLong, shortest, slamAt, slamRun, webFull, webStart, webTake, type PlacesSetup } from '../src/engine/drawmap'
import { MAP_MODELS as M } from '../src/engine/mapPlots'
import { ashore, cast, causeAt, causeBest, causeLog, causeRound, causeScore, clouds, gatesDrive, gatesLook, gatesNear, gatesStart, harbourCarry, harbourNear, harbourRound, harbourStart, hop, hopFor, orderFor, probeAt, ringAt, sail, scanAt, spreadsFor, stampAt, storiesAt, toLand, wobbleAt, wrap, type CausesSetup, type GatesSetup, type HarbourSetup, type Pose, type ScanSetup, type WobbleSetup } from '../src/engine/where'

const deg = Math.PI / 180
describe('moves', () => {
  it('sails an arc: a quarter circle to the right ends beside and ahead', () => {
    const [e, n, h] = sail([0, 0, 0], 1, 90 * deg, 1)
    expect(e).toBeCloseTo(2 / Math.PI, 9)
    expect(n).toBeCloseTo(2 / Math.PI, 9)
    expect(h).toBeCloseTo(Math.PI / 2, 9)
  })
  it('finds the order that led from one pose to another, also with an extra turn at the end', () => {
    for (const [v, w, g] of [[1.2, 0.2, 0.02], [0.8, -0.3, 0], [2, 1e-7, 0.1], [-1, 0.1, 0]]) {
      const from: Pose = [2, 1, 0.5], a = sail(from, v, w, 5), o = orderFor(from, [a[0], a[1], a[2] + 5 * g], 5)
      expect(o.v).toBeCloseTo(v, 5)
      expect(o.w).toBeCloseTo(w, 5)
      expect(o.g).toBeCloseTo(g, 5)
    }
  })
  it('splits a move into turn, way and turn', () => {
    const o = hopFor([1, 2, 0.4], hop([1, 2, 0.4], 0.3, 5, -0.2))
    expect([o.a, o.way, o.b].map((v) => +v.toFixed(9))).toEqual([0.3, 5, -0.2])
  })
  it('spreads the guesses the way the numbers say', () => {
    const p: WobbleSetup = { kind: 'order', r: 15, start: [0, 0, 0], legs: [[2, 0, 5]], seed: 3, set: { a1: 10, a3: 2, n: 4000 } }
    const w = wobbleAt(p)
    expect(spreadsFor('order', w.s, [2, 0, 5])).toEqual([0.2, 4, 0])
    // One metre ahead; sideways about half the turn times the way; and the turn itself.
    expect(w.along).toBeGreaterThan(0.95)
    expect(w.along).toBeLessThan(1.1)
    expect(w.turn).toBeCloseTo(20, 0)
    expect(w.across).toBeGreaterThan(1.6)
    expect(w.across).toBeLessThan(1.85)
  })
  it('loses guesses on land, and guesses behind the quay only if the whole way is checked', () => {
    const p: WobbleSetup = { kind: 'order', r: 20, start: [0, 0, 0], legs: [[2, 0, 7]], seed: 3, set: { a1: 15, n: 1000 }, map: 'quay' }
    const [end, way] = [wobbleAt(p), wobbleAt(p, { check: 1 })]
    expect(end.beyond).toBeGreaterThan(50)
    expect(way.beyond).toBe(0)
    expect(way.left).toBeLessThan(end.left)
  })
  it('judges a place by the order it would have needed', () => {
    const p: WobbleSetup = { kind: 'order', r: 15, start: [0, 0, 0], legs: [[2, 0, 5]], seed: 3, set: { a1: 10, a3: 2, a5: 1 } }
    expect(probeAt(p, {}, [0, 10, 0]).odd).toBeCloseTo(0, 6)
    expect(probeAt(p, {}, [0, 11, 0]).odd).toBeCloseTo(1, 6)
    expect(probeAt(p, {}, [0, 10, 10 * deg]).odd).toBeCloseTo(1, 6)
  })
})
describe('beams', () => {
  it('run until they meet land', () => {
    expect(cast('basin', 0, 0, 0, 60)).toBeCloseTo(22, 9)
    expect(cast('basin', 0, 0, Math.PI, 60)).toBeCloseTo(22, 9)
    expect(cast('basin', -20, 0, -Math.PI / 2, 60)).toBeCloseTo(4, 9)
    expect(cast('open', 0, 0, 1, 40)).toBe(40)
    expect(toLand('basin', 0, 0)).toBeCloseTo(Math.hypot(4, 6), 9)
    expect(ashore('basin', 0, 0)).toBe(false)
    expect(ashore('basin', 0, 25)).toBe(true)
  })
  it('have four causes whose chances add up to one', () => {
    const s = { hit: 60, short: 20, max: 5, rand: 15, sd: 0.7, len: 6 }
    let t = 0
    for (let z = 0.0005; z < 20; z += 0.001) t += 0.001 * causeAt(z, 12, 20, s).parts.reduce((a, b) => a + b, 0)
    expect(t + causeAt(20, 12, 20, s).parts[2]).toBeCloseTo(1, 3)
  })
  it('set their own numbers from a log, and never get worse', () => {
    const p: CausesSetup = { d: 30, max: 50, truth: { hit: 70, short: 14, max: 8, rand: 8, sd: 0.8, len: 9 }, set: {}, n: 600, seed: 5 }, log = causeLog(p)
    let s: Record<string, number> = { hit: 25, short: 25, max: 25, rand: 25, sd: 3, len: 5 }, was = -Infinity
    for (let i = 0; i < 12; i++) { const now = causeScore(p, log, s); expect(now).toBeGreaterThanOrEqual(was - 1e-9); was = now; s = causeRound(p, log, s) }
    expect(Math.abs(s.hit - 70)).toBeLessThan(5)
    expect(Math.abs(s.max - 8)).toBeLessThan(3)
    expect(Math.abs(s.sd - 0.8)).toBeLessThan(0.15)
    expect(causeScore(p, log, causeBest(p, log))).toBeGreaterThanOrEqual(was - 1e-6)
  })
  it('fit the map best from where they were taken', () => {
    for (const mode of ['beam', 'field'] as const) {
      const p: ScanSetup = { map: 'basin', truth: [-14, 8, 60], start: [0, -5, 0], max: 35, mode, set: { turn: 60 }, seed: 2 }
      const good = scanAt(p, {}, [-14, 8])
      expect(good.behind).toBeCloseTo(0, 9)
      for (const q of [[0, -5], [-10, 8], [10, 0]] as [number, number][]) { const s = scanAt(p, {}, q); expect(s.behind).toBeGreaterThan(1); expect(s.miss).toBeGreaterThan(good.miss) }
    }
  })
  it('cannot tell two halves of a harbour apart that look the same', () => {
    const p: ScanSetup = { map: 'twin', truth: [-14, 8, 60], start: [0, 0, 0], max: 35, mode: 'beam', set: { turn: 240 }, seed: 2 }
    expect(scanAt(p, {}, [14, -8]).behind).toBeCloseTo(0, 6)
    expect(scanAt({ ...p, map: 'shed' }, {}, [14, -8]).behind).toBeGreaterThan(1)
  })
})
describe('maps on maps, rings, gates and stories', () => {
  it('a piece fits perfectly where it was cut out', () => {
    const chart = ['.....', '.##..', '.#...', '.....'], piece = ['##', '#.']
    expect(stampAt({ chart, piece, start: [0, 0] }, [1, 1])).toMatchObject({ clash: 0, land: 100 })
    expect(stampAt({ chart, piece, start: [0, 0] }, [1, 1]).fit).toBeCloseTo(1, 9)
    expect(stampAt({ chart, piece, start: [0, 0] }, [3, 0]).fit).toBe(0)
  })
  it('a mark is seen the same from every place on its ring', () => {
    const p = { r: 15, marks: [{ name: 'A', at: [2, 3] as [number, number] }, { name: 'B', at: [-6, 1] as [number, number] }], truth: [-4, -5, 30] as Pose, set: { marks: 2 }, seed: 1 }
    for (const where of [0, 90, 200]) { const s = ringAt(p, { where }); expect(Math.hypot(s.at[0] - 2, s.at[1] - 3)).toBeCloseTo(10, 9); expect(wrap(Math.atan2(2 - s.at[0], 3 - s.at[1]) - s.at[2])).toBeCloseTo(s.first.b, 9) }
    const back = Math.atan2(-6, -8) / deg
    expect(ringAt(p, { where: back }).off).toBeCloseTo(0, 9)
    expect(ringAt(p, { where: back }).second).toBeCloseTo(0, 9)
  })
  it('three gates: a look raises them all, a drive and a second look leave one', () => {
    const p: GatesSetup = { n: 30, gates: [4, 9, 20], cell: 2, see: [0.85, 0.1], miss: [0.1, 0.8, 0.1], step: 5, at: 4 }
    const a = gatesLook(p, gatesStart(p))
    expect(a.said).toBe(true)
    expect(a.bel[4]).toBeCloseTo(0.85 / (3 * 0.85 + 27 * 0.1), 9)
    expect(a.bel[4]).toBeCloseTo(a.bel[20], 12)
    const b = gatesLook(p, gatesDrive(p, a))
    expect(b.bel.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 9)
    expect(gatesNear(b)).toBeGreaterThan(50)
    expect(b.bel[9]).toBe(Math.max(...b.bel))
  })
  it('keeps several stories, and the right one wins', () => {
    const p = { lights: [10, 22, 40, 52, 75], length: 90, first: [[7, 9, 1]] as [number, number, number][], at: 7, drives: [6, 9, 8, 10], off: [0.2, -0.3, 0.1, 0], set: { keep: 6 } }
    const one = storiesAt(p, { k: 1 }), end = storiesAt(p, { k: 4 })
    expect(one.list.length).toBeGreaterThan(1)
    expect(end.off).toBeLessThan(1)
    expect(end.top.w).toBeGreaterThan(0.95)
  })
})
describe('hundreds of guesses', () => {
  const p: HarbourSetup = { map: 'basin', truth: [-14, 8, 60], carry: [17, -16, 0], max: 35, seed: 7, set: { n: 400, wide: 2 } }
  const run = (set: Record<string, number>, rounds: number) => { let q = harbourStart(p, set); for (let i = 0; i < 8; i++) q = harbourRound(p, set, q); const before = harbourNear(q); q = harbourCarry(p, q); for (let i = 0; i < rounds; i++) q = harbourRound(p, set, q); return { before, after: harbourNear(q) } }
  it('keep the boat, but lose her when somebody carries her off', () => {
    const q = run({}, 20)
    expect(q.before).toBeGreaterThan(95)
    expect(q.after).toBeLessThan(5)
  })
  it('find her again if fresh guesses come in when the sweeps stop fitting', () => {
    const q = run({ auto: 1 }, 20)
    expect(q.before).toBeGreaterThan(95)
    expect(q.after).toBeGreaterThan(90)
  })
  it('counts clouds', () => {
    const blob = (e: number, n: number): Pose[] => Array.from({ length: 50 }, (_, i) => [e + 0.01 * i, n, 0])
    expect(clouds(blob(0.5, 0.5))).toBe(1)
    expect(clouds([...blob(0.5, 0.5), ...blob(20.5, 20.5)])).toBe(2)
  })
})
describe('drawing the map', () => {
  it('turns odds into chances and back', () => { expect(chanceOf(oddsOf(0.83))).toBeCloseTo(0.83, 12) })
  it('knows more water with every sweep, and draws nothing wrong with a true heading', () => {
    const p = { map: 'basin' as const, truth: [-14, 8, 60] as Pose, max: 25, cell: 2, seed: 3, set: {} }
    const [a, b] = [gridmapAt(p, { k: 8 }), gridmapAt(p, { k: 25 })]
    expect(b.known).toBeGreaterThan(a.known)
    expect(b.wrongCells).toBe(0)
    expect(gridmapAt(p, { k: 25, lean: 1 }).wrongCells).toBeGreaterThan(20)
  })
  it('loses a gap to a wide cone, square by square, and keeps it as a whole map', () => {
    const wall = ['............................', '............................', '############....############', '............................', '............................', '............................']
    const p = { wall, cell: 0.5, below: 2, gap: 0.4, set: { k: 28, wide: 30 } }
    expect(hatchAt(p, { way: 0 }).open).toBe(0)
    expect(hatchAt(p, { way: 1 })).toMatchObject({ open: 100, firm: 100 })
    expect(hatchAt(p, { way: 0, wide: 6 }).open).toBe(100)
  })
})
describe('map and place at once', () => {
  const p = { posts: [{ name: 'A', at: 8 }, { name: 'B', at: 25 }], step: 10, sd: 1, sr: 0.3 }
  it('one look at an old post helps the boat and the other post', () => {
    const three = postsLook(p, postsDrive(p, postsLook(p, postsStart(p), 0)), 1), four = postsLook(p, three, 0)
    // A new post tells the boat next to nothing: before the look it could be 100 m either way.
    expect(Math.sqrt(three.P[0][0])).toBeCloseTo(1, 3)
    expect(Math.sqrt(four.P[2][2])).toBeLessThan(0.55)
    expect(Math.sqrt(four.P[0][0])).toBeLessThan(0.45)
    expect(postsTie(three.P, 0, 2)).toBeGreaterThan(0.9)
    // The first post can't get better than its first look: the start is known exactly.
    expect(Math.sqrt(four.P[1][1])).toBeGreaterThan(0.28)
  })
  it('a closed loop pulls the boat and the newest landmarks tight', () => {
    const setup = { r: 25, marks: [[-3, -20], [6, -21], [16, -13], [22, -2], [16, 11], [5, 20], [-6, 19], [-17, 11], [-22, -1], [-14, -13], [0, -11], [10, 3], [-9, 4]] as [number, number][], round: [16, 14] as [number, number], steps: 48, set: {}, seed: 6 }
    const run = slamRun(setup), [before, after] = [slamAt(setup, { k: 41 }, run), slamAt(setup, { k: 48 }, run)]
    expect(before.boat.long).toBeGreaterThan(1.5)
    expect(after.boat.long).toBeLessThan(0.3)
    expect(after.worst).toBeLessThan(0.5 * before.worst)
    for (const m of after.marks) expect(Math.hypot(m.at[0] - setup.marks[m.id][0], m.at[1] - setup.marks[m.id][1])).toBeLessThan(4 * m.long + 0.3)
    expect(slamAt(setup, { k: 48 }, slamRun(setup, { known: 0 })).marks.length).toBeGreaterThan(13)
  })
  it('taking a node out ties its neighbours', () => {
    const p = { nodes: ['a', 'b', 'c', 'd'].map((name) => ({ name, at: [0, 0] as [number, number], kind: 'pose' as const })), links: [[0, 1], [0, 2], [0, 3]] as [number, number][] }
    const s = webTake(webStart(p), 0)
    expect(s.fresh).toHaveLength(3)
    expect(webFull(p, s)).toBe(100)
    expect(webTake(webStart(p), 1).added).toBe(0)
  })
})
describe('plans', () => {
  const rows = ['#######', '#....G#', '#.##.X#', '#.....#', '#######'], p = { rows, pay: { G: 100, X: -100 }, start: [4, 3] as [number, number], set: { cost: 1 } }
  it('the short way when moves go as ordered', () => {
    const q = policyAt(p)
    expect(q.there).toBe(true)
    expect(q.way.length - 1).toBe(3)
    expect(q.value).toBeCloseTo(97, 9)
  })
  it('the value is what the best action is worth', () => {
    const q = policyAt(p, { slip: 20, keep: 95 })
    for (const [x, y] of [[1, 1], [4, 3], [1, 3]] as [number, number][]) expect(Math.max(...q.act(x, y))).toBeCloseTo(q.V[y * q.w + x], 6)
  })
  it('along the lights it is longer and surer', () => {
    const c = { r: 20, from: [-16, -10] as [number, number], to: [16, -10] as [number, number], lights: [[-12, 8], [0, 10], [12, 8]] as [number, number][], bends: [], set: {} }
    const [a, b] = [coastAt(c, [[0, -10]]), coastAt(c, [[10, 4]])]
    expect(a.long).toBeCloseTo(32, 6)
    expect(b.long).toBeGreaterThan(a.long)
    expect(b.spread).toBeLessThan(a.spread)
    expect(b.safe).toBeGreaterThan(a.safe)
  })
})
describe('plot models for maps', () => {
  it('guesses needed for a hit', () => { const q = M.enough({ near: 2, water: 2500, turn: 180 }).out; expect(1 - (1 - q.one / 100) ** q.need).toBeGreaterThanOrEqual(0.95) })
  it('the cheapest place: top, middle or average, by what a miss costs', () => {
    expect(M.lossy({ kind: 0 }).out.best).toBeCloseTo(10, 6)
    const [mid, mean] = [M.lossy({ kind: 1 }).out.best, M.lossy({ kind: 2 }).out.best]
    expect(mean).toBeCloseTo(0.45 * 10 + 0.55 * 22, 0)
    expect(mid).toBeLessThan(mean)
    expect(M.lossy({ kind: 3 }).out.best).toBeLessThan(mid)
  })
  it('a look is never worth less than nothing when it is free', () => { for (let b = 0; b <= 100; b += 5) expect(M.peek({ b, cost: 0 }).out.gain).toBeGreaterThanOrEqual(-1e-9) })
  it('the shortest route through a map of places', () => {
    const p: PlacesSetup = { places: ['A', 'B', 'C', 'D'].map((name, i) => ({ name, at: [i, 0] })), ways: [[0, 1, 50], [1, 3, 50], [0, 2, 30], [2, 3, 60], [0, 3, 95]], from: 0, to: 3 }
    expect(shortest(p)).toMatchObject({ route: [0, 2, 3], long: 90 })
    expect(shortest({ ...p, shut: [3] })).toMatchObject({ route: [0, 3], long: 95 })
    expect(shortest({ ...p, shut: [0, 2, 4] })).toBeNull()
    expect(routeLong(p, [0, 1, 3])).toBe(100)
    expect(placesGoal({ ...p, goal: { text: '', metres: [0, 90] } })).toBe('open')
    expect(placesGoal({ ...p, goal: { text: '', metres: [0, 80] } })).not.toBe('open')
  })
  it('big boxes swallow small moves', () => { expect(M.boxes({ cell: 1, v: 0.1 }).out.behind).toBeCloseTo(6, 9); expect(M.boxes({ cell: 1, v: 0.1, how: 1 }).out.behind).toBeCloseTo(0, 9) })
  it('a glass wall vanishes when two sensors are added up', () => { const q = M.glass({}).out; expect(q.sum).toBeLessThan(20); expect(q.worst).toBeGreaterThan(90) })
})
