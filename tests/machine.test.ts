import { describe, expect, it } from 'vitest'
import { ada, assign, bestCut, border, currents, em, entropy, farApart, forest, gini, grow, hauls, inertia, islandsOf, crowdOf, leaves, leftovers, loglik, mainAxes, near, neighbours, pca, price, rms, settleDown, silhouette, softmax, solveSym, spots, treeModel, verdictOf, wiggle, wrong, type P2, type Spot } from '../src/engine/machine'
import { banditAt, cheapest, cutoffAt, cutsSolved, descentAt, foldsAt, huddleSolved, huddleSpots, huddleStart, huddleStep, islandsAt, landAt, mixupsAt, pilesAt, pilesSolved, roomsOf, SCENE, softmaxAt, tintAt, tryFirst, unrollAt, verdictAt } from '../src/engine/machinePics'
import { MACHINE_MODELS as M } from '../src/engine/machinePlots'
import { seeded } from '../src/engine/filters'

const S = (x: number, y: number, c: number): Spot => ({ x, y, c })

describe('neighbours and borders', () => {
  const four = [S(1, 1, 0), S(2, 1, 0), S(8, 8, 1), S(9, 8, 1)]
  it('finds the nearest by Pythagoras, and stretching an axis changes who that is', () => {
    expect(neighbours(four, 3, 2, 2)).toEqual([1, 0])
    const two = [S(5, 1, 0), S(1, 2, 1)]
    expect(neighbours(two, 1, 1, 1)).toEqual([1])
    expect(neighbours(two, 1, 1, 1, 10)).toEqual([0])
  })
  it('one neighbour never errs on what it has learnt by heart', () => {
    const l = spots(0, 60, 2, 1)
    expect(wrong(near(l, 2, 1), l)).toBe(0)
    expect(wrong(near(l, 2, 1), spots(0, 400, 2, 9))).toBeGreaterThan(0.1)
  })
  it('a straight border splits two far clouds, and a price keeps its numbers small', () => {
    const l = spots(0, 60, 0.6, 1), free = border(l, 2), dear = border(l, 2, { lambda: 0.1 })
    expect(wrong(free.model, l)).toBeLessThan(0.1)
    const big = (w: number[][]) => Math.max(...w.flatMap((r) => r.slice(1).map(Math.abs)))
    expect(big(dear.weights)).toBeLessThan(big(free.weights))
  })
})

describe('trees and teams', () => {
  it('measures mess like the textbook', () => {
    expect(gini([0.5, 0.5])).toBeCloseTo(0.5)
    expect(entropy([0.5, 0.5])).toBeCloseTo(1)
    expect(gini([0, 49 / 54, 5 / 54])).toBeCloseTo(0.168, 3)
    expect(entropy([0, 49 / 54, 5 / 54])).toBeCloseTo(0.445, 3)
  })
  it('finds the cut that sorts everything', () => {
    const l = [S(1, 5, 0), S(2, 4, 0), S(7, 5, 1), S(8, 4, 1)], c = bestCut(l, 2)!
    expect(c).toMatchObject({ by: 0 })
    expect(c.at).toBeCloseTo(4.5)
    expect(price(l, 2, 0, 4.5).cost).toBe(0)
  })
  it('a tree without limits learns everything by heart, a limited one has few leaves', () => {
    const l = spots(1, 100, 3, 2)
    expect(wrong(treeModel(grow(l, 2)), l)).toBe(0)
    expect(leaves(grow(l, 2, { depth: 2 }))).toBeLessThanOrEqual(4)
  })
  it('a forest beats its single tree on fresh patches, on average over several draws', () => {
    let tree = 0, team = 0
    for (let s = 1; s <= 6; s++) { const l = spots(1, 100, 2.5, s), t = spots(1, 400, 2.5, s + 500); tree += wrong(treeModel(grow(l, 2)), t); team += wrong(forest(l, 2, { trees: 40, seed: s }).model, t) }
    expect(team).toBeLessThan(tree)
  })
  it('AdaBoost gives more say to the better stump, and its weights add up to one', () => {
    const a = ada(spots(1, 80, 1, 1), 5)
    for (const q of a.team) expect(q.say).toBeCloseTo(Math.log((1 - q.err) / q.err))
    expect(a.w.reduce((x, y) => x + y, 0)).toBeCloseTo(1)
  })
  it('boosting learns the leftovers: more trees, smaller error on its own days', () => {
    const pts: P2[] = Array.from({ length: 30 }, (_, i) => [i, 20 + 10 * Math.sin(i / 4)]), err = (n: number) => { const q = leftovers(pts, n, 0.3, 2); return rms(pts.map(([x, y]) => y - q.f(x))) }
    expect(err(40)).toBeLessThan(err(5) / 3)
  })
})

describe('lines, curves and prices', () => {
  it('solves equations and fits a parabola exactly', () => {
    expect(solveSym([[2, 1], [1, 3]], [5, 10])).toEqual([expect.closeTo(1), expect.closeTo(3)])
    const q = wiggle([[0, 1], [10, 6], [20, 21], [40, 81]], 2)
    expect(q.f(30)).toBeCloseTo(46)
  })
  it('the lasso puts a small number at exactly zero, the ridge never does', () => {
    expect(cheapest([3, 0.5], [1, 0, 1], 1, 1)).toEqual([expect.closeTo(2), 0])
    const [a, b] = cheapest([3, 0.5], [1, 0, 1], 1, 0)
    expect(a).toBeCloseTo(1.5); expect(b).toBeCloseTo(0.25)
  })
  it('steps downhill as worked out by hand', () => {
    expect(M.slide({ rate: 0.1, steps: 1 }).out.at).toBeCloseTo(0.6)
    const { out } = descentAt({ land: 'bowl', from: [4, 0] }, { rate: 0.5, steps: 2 })
    expect(out.far).toBeCloseTo(1)
    expect(descentAt({ land: 'bowl', from: [4, 1] }, { rate: 0.25, ratio: 10 }).out.away).toBe(1)
  })
  it('knows the slope of its landscape', () => {
    const s = { ratio: 6, tilt: 30 }, h = 1e-5
    for (const land of ['bowl', 'two'] as const) { const q = landAt({ land }, s, 1.2, -0.7); expect(q.slope[0]).toBeCloseTo((landAt({ land }, s, 1.2 + h, -0.7).loss - landAt({ land }, s, 1.2 - h, -0.7).loss) / (2 * h), 4); expect(q.slope[1]).toBeCloseTo((landAt({ land }, s, 1.2, -0.7 + h).loss - landAt({ land }, s, 1.2, -0.7 - h).loss) / (2 * h), 4) }
  })
  it('softmax shares add up to one; heat levels them', () => {
    const q = softmaxAt({ names: ['a', 'b', 'c'], truth: 0 }, { s0: 2, s1: 1, s2: 0 })
    expect(q.shares.reduce((a, b) => a + b, 0)).toBeCloseTo(1)
    expect(q.out.p0).toBeCloseTo(66.52, 1)
    expect(q.out.loss).toBeCloseTo(0.4076, 3)
    expect(softmax([2, 1, 0], 100)[0]).toBeCloseTo(0.337, 2)
  })
})

describe('exams', () => {
  it('counts the four cases of a cutoff', () => {
    const { out } = cutoffAt({ set: { n: 100, part: 0.2 } }, { bar: 0 })
    expect(out).toMatchObject({ tp: 20, fp: 80, fn: 0, tn: 0, recall: 100, precision: 20 })
    expect(Number.isNaN(cutoffAt({ set: { n: 100, part: 0.2 } }, { bar: 100 }).out.precision)).toBe(true)
  })
  it('reads a table of mix-ups by row and by column', () => {
    expect(mixupsAt([[8, 2], [5, 15]], 1)[1]).toEqual([25, 75])
    expect(mixupsAt([[8, 2], [5, 15]], 2)[1][0]).toBeCloseTo(500 / 13)
    expect(mixupsAt([[8, 2], [5, 15]], 3)[0]).toEqual([0, 20])
  })
  it('lets every patch sit the exam once', () => {
    const q = foldsAt({ shape: 1, names: ['a'] }, { K: 4 })
    expect(q.a).toHaveLength(4); expect(q.out).toMatchObject({ fits: 4, per: 45 })
  })
  it('shuffled trips look better in the exam than on new trips', () => {
    const p = { trips: ['a', 'b', 'c', 'd', 'e', 'f'].map((name, i) => ({ name, tag: i % 2 ? 'rain' : 'sun', n: 30 })), goal: { text: '', shares: [[50, 70], [10, 25], [10, 35]] as [[number, number], [number, number], [number, number]] } }
    for (let seed = 1; seed <= 6; seed++) { const q = pilesAt({ ...p, seed }, [3, 3, 3, 3, 3, 3]); expect(q.exam).toBeGreaterThan(q.real + 15) }
    expect(pilesSolved(p, [3, 3, 3, 3, 3, 3])).toBe(false)
    expect(pilesSolved(p, [0, 0, 0, 1, 2, 2])).toBe(true)
  })
  it('knows a few chances exactly', () => {
    expect(M.majority({ q: 60, n: 3 }).out.team).toBeCloseTo(64.8)
    expect(M.leftout({ m: 2 }).out.out).toBeCloseTo(25)
    expect(M.adding({ s: 0, n: 5 }).out.plus).toBeCloseTo(100 / 7)
    expect(M.roc({ sep: 0, bar: 0.7 }).out.auc).toBeCloseTo(0.5)
    expect(M.surprise({ p: 50 }).out.loss).toBeCloseTo(Math.LN2)
    expect(M.lonely({ d: 2, edge: 10 }).out.skin).toBeCloseTo(36)
  })
})

describe('without answers', () => {
  it('k-means ends where nobody moves, and never gets worse on the way', () => {
    const p = { shape: 0, n: 80, seed: 2, k: 4 }, pts = huddleSpots(p)
    let h = { mids: huddleStart(p, 4, 1), of: null as number[] | null, rounds: 0, still: false }, last = Infinity
    while (!h.still) { h = huddleStep(pts, h); const now = inertia(pts, h.mids); expect(now).toBeLessThanOrEqual(last + 1e-9); last = now }
    expect(huddleSolved({ ...p, goal: { text: '', k: [4, 4] } }, h)).toBe(true)
    expect(assign(pts, h.mids)).toEqual(h.of)
  })
  it('four clouds: the silhouette is highest at four', () => {
    const s = [2, 3, 4, 5, 6].map((k) => M.howmany({ k, seed: 2 }).out.s)
    expect(s.indexOf(Math.max(...s))).toBe(2)
    const pts = crowdOf(0, 80, 2), q = settleDown(pts, farApart(pts, 4, seeded(1)))
    expect(silhouette(pts, q.of)).toBeGreaterThan(0.4)
  })
  it('islands: two moons stay two groups, whatever their shape', () => {
    const q = islandsAt({ shape: 1, n: 160, seed: 1 }, { eps: 1, min: 5 })
    expect(q.out.groups).toBe(2)
    expect(islandsOf([[0, 0], [9, 9]], 1, 2).odd).toBe(2)
  })
  it('EM climbs and finds the bells it was fed', () => {
    const xs = hauls(300, 3), start = [2, 5, 8].map((m) => ({ w: 1 / 3, m: m + 0.7, s: 1.2 }))
    let last = -Infinity
    for (let r = 0; r <= 30; r += 3) { const f = loglik(xs, em(xs, start, r)); expect(f).toBeGreaterThanOrEqual(last - 1e-6); last = f }
    const mix = em(xs, start, 100).sort((a, b) => a.m - b.m)
    expect(mix.map((b) => b.m)).toEqual([expect.closeTo(2, 0), expect.closeTo(5, 0), expect.closeTo(8.4, 0)])
    expect(mix[0].w).toBeCloseTo(0.5, 1)
  })
  it('main axes stand at right angles and rebuild a day', () => {
    const { axes } = mainAxes([[2, 1], [1, 2]])
    expect(Math.abs(axes[0][0])).toBeCloseTo(Math.SQRT1_2)
    const rows = currents(60, 0.05, 4), q = pca(rows)
    expect(q.axes[0].reduce((s, v, i) => s + v * q.axes[1][i], 0)).toBeCloseTo(0, 6)
    expect(q.part.reduce((a, b) => a + b, 0)).toBeCloseTo(1)
    const back = q.back(q.notes(rows[0], 24)); rows[0].forEach((v, i) => expect(back[i]).toBeCloseTo(v, 5))
  })
  it('unrolling keeps neighbours, pressing flat doesn’t', () => {
    expect(unrollAt({}, { way: 1, open: 100 }).out.kept).toBeGreaterThan(95)
    expect(unrollAt({}, { way: 0, angle: 0 }).out.kept).toBeLessThan(60)
  })
  it('a small bottle only gets its own colour when there are enough colours', () => {
    expect(SCENE.filter((d) => d.what === 4)).toHaveLength(6)
    expect(tintAt({}, { k: 2 }).out.own).toBeLessThan(10)
    expect(tintAt({}, { k: 8 }).out.own).toBeGreaterThan(tintAt({}, { k: 2 }).out.own)
  })
})

describe('learning by trying', () => {
  const p = { places: [{ name: 'a', p: 0.2 }, { name: 'b', p: 0.7 }], trips: 20, seed: 3 }
  it('the luck of a place doesn’t depend on the order of the visits', () => {
    const a = banditAt(p, [0, 1, 0, 1]), b = banditAt(p, [1, 1, 0, 0])
    expect(a.hits).toEqual(b.hits); expect(a.left).toBe(16)
  })
  it('trying first uses all trips', () => expect(tryFirst(p, 3)).toHaveLength(20))
})

describe('the map of decisions', () => {
  it('says what it learnt from and what it gets wrong', () => {
    const q = verdictAt({ kind: 'near', shape: 1, names: ['a', 'b'] }, { k: 3 }, [5, 5])
    expect(q.asked).toHaveLength(3); expect(q.here!.reduce((a, b) => a + b, 0)).toBeCloseTo(1)
    expect(verdictOf(q.model, 5, 5)).toBe(q.here!.indexOf(Math.max(...q.here!)))
  })
  it('cutting boxes counts what is in the wrong one', () => {
    const p = { shape: 0, n: 20, seed: 1, names: ['a', 'b'], axes: ['x', 'y'] as [string, string], goal: { text: '', cuts: 1, wrong: 20 } }
    expect(roomsOf(spots(0, 20, 1, 1), [{ on: 0, by: 0, at: 5 }]).reduce((s, r) => s + r.spots.length, 0)).toBe(20)
    expect(cutsSolved(p, [{ on: 0, by: 0, at: 5 }])).toBe(true)
    expect(cutsSolved(p, [{ on: 0, by: 0, at: 5 }, { on: 0, by: 1, at: 5 }])).toBe(false)
  })
})
