import { describe, expect, it } from 'vitest'
import { backward, BEND_NAMES, BENDS, blame, copyNet, countWeights, dots, forward, makeNet, missed, nudge, pairsOf, priceOf, stepper, throwOut, train, type Knot, type Line, type Pair } from '../src/engine/net'
import { blameStart, blameStep, dropoutAt, hingeGap, hingeMore, hingesOf, hingeSum, neuronAt, playgroundAt, raceAt, raceLand } from '../src/engine/netPics'
import { BORROW, NET_MODELS as M } from '../src/engine/netPlots'
import { seeded } from '../src/engine/filters'

describe('one neuron', () => {
  it('says AND, OR and NOT, and two neurons with a third say either-or', () => {
    const right = (want: number[], set: Record<string, number>, two = false) => neuronAt({ want, two }, set).out.right
    expect(right([0, 0, 0, 1], { w1: 1, w2: 1, b: -1.5 })).toBe(4)
    expect(right([0, 1, 1, 1], { w1: 1, w2: 1, b: -0.5 })).toBe(4)
    expect(right([1, 1, 0, 0], { w1: -1, w2: 0, b: 0.5 })).toBe(4)
    expect(right([0, 1, 1, 0], { a1: 1, a2: 1, ab: -1.5, c1: 1, c2: 1, cb: -0.5, v1: -1, v2: 1, vb: -0.5 }, true)).toBe(4)
  })
  it('moves its line only when it was wrong, by the point itself', () => {
    expect(nudge([0, 0, 0], { x: [2, 1], y: 1 })).toEqual({ line: [0, 0, 0], said: 1, wrong: false })
    expect(nudge([0, 0, 0], { x: [2, 1], y: 0 }).line).toEqual([-2, -1, -1])
  })
  it('finds a line when there is one, and never does for opposite corners', () => {
    const go = (shape: number) => { const pts = pairsOf(dots(shape, 24, 0.4, 2)) as { x: number[]; y: number }[]; let l: Line = [1, -1, 0]; for (let i = 0; i < 4000; i++) l = nudge(l, pts[i % 24], 0.5).line; return pts.filter((p) => nudge(l, p).wrong).length }
    expect(go(0)).toBe(0); expect(go(6)).toBeGreaterThan(0)
  })
})

describe('news and bends', () => {
  it('carries news one neighbour further per round, and too many rounds make all alike', () => {
    for (const rounds of [0, 1, 3, 7]) expect(M.gossip({ rounds, listen: 0.4 }).out.heard).toBe(rounds + 1)
    expect(M.gossip({ rounds: 1, listen: 0.5 }).line.slice(0, 2)).toEqual([[1, 50], [2, 25]])
    expect(M.gossip({ rounds: 200, listen: 0.5 }).out.spread).toBeLessThan(2); expect(M.gossip({ rounds: 200, listen: 0 }).out.spread).toBe(100)
  })
  it('bends one bell into two without losing any chance', () => {
    for (const push of [0, 1, 3]) for (const steep of [0.5, 1, 3]) expect(M.pushed({ push, steep }).out.area, `${push} ${steep}`).toBeCloseTo(1, 2)
    expect(M.pushed({ push: 0 }).out).toMatchObject({ apart: 0, dip: 100 }); expect(M.pushed({ push: 3, steep: 3 }).out.dip).toBeLessThan(30)
  })
})

describe('forwards and backwards', () => {
  it('knows the slope of every bend', () => {
    for (const n of BEND_NAMES) for (const z of [-2.3, -0.4, 0.7, 1.9]) if (n !== 'step') expect(BENDS[n].d(z), `${n} at ${z}`).toBeCloseTo((BENDS[n].f(z + 1e-5) - BENDS[n].f(z - 1e-5)) / 2e-5, 4)
  })
  it('blames every weight as much as a tiny step does, with and without shortcuts', () => {
    for (const skip of [false, true]) for (const bend of ['tanh', 'gelu', 'leaky'] as const) {
      const net = makeNet([2, 4, 4, 3], bend, 'he', 3, skip), p: Pair = { x: [0.4, -1.1], y: 2 }, gw = net.w.map((w) => new Float64Array(w.length)), gb = net.b.map((b) => new Float64Array(b.length)), run = forward(net, p.x)
      backward(net, run, priceOf(run.out, p.y).top, gw, gb)
      net.w.forEach((w, l) => w.forEach((_, i) => { const n = copyNet(net); n.w[l][i] += 1e-5; const up = priceOf(forward(n, p.x).out, p.y).loss; n.w[l][i] -= 2e-5; expect(gw[l][i]).toBeCloseTo((up - priceOf(forward(n, p.x).out, p.y).loss) / 2e-5, 5) }))
      const n = copyNet(net); n.b[1][2] += 1e-5
      expect(gb[1][2]).toBeCloseTo((priceOf(forward(n, p.x).out, p.y).loss - priceOf(run.out, p.y).loss) / 1e-5, 3)
    }
  })
  it('works a graph out by hand: x²y + y + 2 at 3 and 4', () => {
    const k: Knot[] = [{ id: 'x', op: 'in', value: 3 }, { id: 'y', op: 'in', value: 4 }, { id: 'two', op: 'in', value: 2 }, { id: 'xx', op: 'square', of: ['x'] }, { id: 'xxy', op: '*', of: ['xx', 'y'] }, { id: 'y2', op: '+', of: ['y', 'two'] }, { id: 'f', op: '+', of: ['xxy', 'y2'] }], q = blame(k)
    expect(q.v.f).toBe(42); expect(q.g.x).toBe(24); expect(q.g.y).toBe(10)
  })
  it('a step against the blame makes the result smaller', () => {
    const p = { rate: 0.05, knots: [{ id: 'w', op: 'in', value: 2, weight: true, label: 'w', at: [0, 0] }, { id: 'x', op: 'in', value: 3, label: 'x', at: [0, 1] }, { id: 'z', op: '*', of: ['w', 'x'], label: '', at: [1, 0] }, { id: 'c', op: 'square', of: ['z'], label: '', at: [2, 0] }] as never }, a = blameStart(p), b = blameStep(p, a)
    expect(blame((p as { knots: Knot[] }).knots, b).v.c).toBeLessThan(36); expect(b.x).toBe(3)
  })
  it('counts weights like the textbook: 235,500 in the first layer of 300 on 784 dots', () => {
    expect(countWeights([784, 300])).toBe(235500)
  })
})

describe('steps and training', () => {
  it('takes the first steps as worked out by hand', () => {
    const one = (how: 'sgd' | 'momentum' | 'adagrad' | 'rmsprop' | 'adam' | 'adamw', times = 1, decay = 0) => { const w = Float64Array.from([1]), go = stepper(how, 1, { rate: 0.1, decay }); for (let i = 0; i < times; i++) go(w, Float64Array.from([2])); return w[0] }
    expect(one('sgd')).toBeCloseTo(0.8); expect(one('momentum', 2)).toBeCloseTo(1 - 0.2 - 0.38); expect(one('adagrad')).toBeCloseTo(0.9); expect(one('rmsprop')).toBeCloseTo(1 - 0.1 / Math.sqrt(0.1)); expect(one('adam')).toBeCloseTo(0.9); expect(one('adamw', 1, 0.5)).toBeCloseTo(0.95 - 0.1)
  })
  it('a few neurons with a bend split what a line cannot; equal starts and no bend cannot', () => {
    const err = (set: object) => playgroundAt({ shape: 6 }, { units: 6, ...set }).out.fresh
    expect(err({})).toBeLessThan(8); expect(err({ bend: 0 })).toBeGreaterThan(25); expect(err({ init: 0 })).toBeGreaterThan(15)
  })
  it('neurons that sit out leave the sum the same on average', () => {
    const dice = seeded(1); let s = 0; for (let i = 0; i < 400; i++) s += throwOut([2, 10, 2], 0.4, dice)[1]!.reduce((a, b) => a + b, 0) / 4000
    expect(s).toBeCloseTo(1, 1)
  })
  it('far from everything it has learnt, a hundred answers disagree although the one answer sounds sure', () => {
    const p = { ask: { shape: 1, names: ['a', 'b'], axes: ['', ''] as [string, string], you: [5, 5] as [number, number] } }, far = dropoutAt(p, {}, [9.5, 9.5]).out, home = dropoutAt(p, {}, [9, 1]).out
    expect(far.sure).toBeGreaterThan(95); expect(far.spread).toBeGreaterThan(20); expect(home.spread).toBeLessThan(3)
  })
  it('the table of borrowed layers is what these networks really do', () => {
    const turn = (l: Pair[]) => l.map((p) => { const c = Math.cos((28 * Math.PI) / 180), s = Math.sin((28 * Math.PI) / 180), [x, y] = p.x; return { x: [c * x - s * y + 0.35, s * x + c * y + 0.3], y: p.y } }), G = 12, sum = { scratch: [0, 0], frozen: [0, 0], tuned: [0, 0], zero: 0 }
    for (let g = 0; g < G; g++) {
      const base = train(makeNet([2, 12, 12, 2], 'relu', 'he', g + 1), pairsOf(dots(1, 400, 1, 100 + g)), { how: 'adam', rate: 0.01, epochs: 60, batch: 16, seed: g }), test = turn(pairsOf(dots(1, 600, 1, 900 + g))), pool = turn(pairsOf(dots(1, 128, 1, 500 + g)))
      sum.zero += missed(base, test) / G
      ;[4, 64].forEach((n, i) => {
        const few = pool.slice(0, n), run = (net: ReturnType<typeof makeNet>, rate: number, freeze: number) => (100 * missed(train(net, few, { how: 'adam', rate, epochs: Math.min(400, Math.round(60 * Math.max(1, 64 / n))), batch: 16, seed: g, freeze }), test)) / G, head = copyNet(base), fresh = makeNet([2, 12, 12, 2], 'relu', 'he', g + 80)
        head.w[2] = fresh.w[2]; head.b[2] = fresh.b[2]
        sum.scratch[i] += run(makeNet([2, 12, 12, 2], 'relu', 'he', g + 50), 0.01, 0); sum.frozen[i] += run(head, 0.01, 2); sum.tuned[i] += run(copyNet(base), 0.002, 0)
      })
    }
    for (const k of ['scratch', 'frozen', 'tuned'] as const) { expect(sum[k][0]).toBeCloseTo(BORROW[k][0], 0); expect(sum[k][1]).toBeCloseTo(BORROW[k][4], 0) }
    expect(100 * sum.zero).toBeCloseTo(BORROW.zero, 0)
  })
})

describe('hinges and races', () => {
  it('corners and hinges draw the same line', () => {
    const k: [number, number][] = [[0, 1], [3, 7], [6, 7.5], [10, 9]], h = hingesOf(k)
    for (const [x, y] of k) expect(hingeSum(h, x)).toBeCloseTo(y)
    const more = hingeMore(k); expect(more.length).toBe(5); expect(hingeGap({ curve: 0 }, more)).toBeCloseTo(hingeGap({ curve: 0 }, k), 0)
  })
  it('gives the right slope of every landscape', () => {
    for (const land of ['valley', 'bend', 'dip', 'cliff'] as const) for (const [a, b] of [[1.1, -0.6], [-2, 2.2]]) { const e = 1e-5, q = raceLand(land, a, b); expect(q.slope[0]).toBeCloseTo((raceLand(land, a + e, b).loss - raceLand(land, a - e, b).loss) / (2 * e), 3); expect(q.slope[1]).toBeCloseTo((raceLand(land, a, b + e).loss - raceLand(land, a, b - e).loss) / (2 * e), 3) }
  })
  it('momentum gets round the bend before plain steps do, and Adam rolls over the small dip', () => {
    const bend = raceAt({ land: 'bend', from: [-3.5, 3.5], who: ['sgd', 'momentum', 'adam'], steps: 150 }, {}).out; expect(bend.momentum).toBeLessThan(bend.sgd)
    const dip = raceAt({ land: 'dip', from: [-4, 3.8], who: ['sgd', 'adam'], steps: 150 }, {}).out; expect(dip.sgd).toBe(9999); expect(dip.adam).toBeLessThan(150)
  })
})

describe('live curves', () => {
  it('signals fade with the wrong start and stay with the right one', () => {
    expect(M.dimming({ bend: 2, init: 2 }).out.first).toBeLessThan(-6); expect(Math.abs(M.dimming({ bend: 4, init: 3 }).out.first)).toBeLessThan(0.7); expect(M.dimming({ bend: 4, init: 1 }).out.end).toBeGreaterThan(6)
  })
  it('a deep tower learns worse without shortcuts', () => { expect(M.tower({ deep: 12, skip: 1 }).out.loss).toBeLessThan(0.5 * M.tower({ deep: 12, skip: 0 }).out.loss) })
  it('forgetting to empty the slopes ruins the training', () => { expect(M.forgot({ pile: 1 }).out.loss).toBeGreaterThan(2 * M.forgot({ pile: 0 }).out.loss) })
  it('rounds like the book: 0.1 becomes mark 72 and 0.0988', () => { const o = M.ruler({ bits: 8, low: -0.1, high: 0.6, x: 0.1 }).out; expect(o.code).toBe(72); expect(o.back).toBeCloseTo(0.0988, 4) })
  it('a tiny step can be too tiny', () => { const w = (e: number) => M.tinystep({ e }).out.wrong; expect(w(-8)).toBeLessThan(w(-3)); expect(w(-14)).toBeGreaterThan(w(-3)) })
  it('Huber costs the same as half the square inside and grows straight outside', () => { expect(M.errprice({ kind: 2, e: 0.5 }).out.price).toBeCloseTo(0.125); expect(M.errprice({ kind: 2, e: 4 }).out.price).toBeCloseTo(3.5); expect(M.errprice({ kind: 2, e: 4 }).out.slope).toBe(1) })
  it('copying from a day and an hour ago beats copying the last hour, because of the tide', () => { expect(M.copying({ lag: 25 }).out.off).toBeLessThan(M.copying({ lag: 1 }).out.off) })
})
