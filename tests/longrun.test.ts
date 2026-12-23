import { describe, expect, it } from 'vitest'
import { chiBelow, curve, phi, studentBelow, under } from '../src/engine/curves'
import { bell, bendAt, bendGoal, boxArea, coverGoal, coverShare, DRAWS, PIECES, piles, pondEdge, PONDS, rainError, readingsFor, settleGoal, stacksAt, stacksGoal, stakeAt, stakeGoal, sumOf, sumsGoal, surprise, team, type BendSetup, type CoverSetup, type PondName, type StacksSetup } from '../src/engine/longrun'
import { alike, balanced, bellAccept, bestLoad, cargoGoal, chancesAfter, changed, clumped, emptyCircle, fieldGoal, gibbsGoal, jiggle, loadOf, lost, metroGoal, metroRows, pagesGoal, period, pickRow, poisson, propose, ranks, reach, redraw, resting, roam, rows, scatter, spaced, stepOn, streamsAt, streamsGoal, surfer, toggle, traceGoal, walk, wanderGoal, wanderSound, whole, worth, type CargoSetup, type PagesSetup, type WanderSetup } from '../src/engine/wander'

/** The same "random" numbers every time. */
function seeded(seed: number) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0)
const mean = (l: number[]) => sum(l) / l.length
const area = (f: (x: number) => number, a: number, b: number, n = 20000) => { const h = (b - a) / n; let t = 0; for (let i = 0; i < n; i++) t += f(a + (i + 0.5) * h); return t * h }

describe('A bent rule and an average', () => {
  it('gives more than the rule at the average for a bowl, less for a hill, the same for a line', () => {
    expect(bendAt({ rule: 'square' }, [2, 6])).toEqual({ mean: 4, inside: 16, outside: 20, gap: 4 })
    expect(bendAt({ rule: 'root' }, [1, 9]).gap).toBeLessThan(0)
    expect(bendAt({ rule: 'line' }, [1, 9], 0.3).gap).toBeCloseTo(0, 12)
    expect(bendAt({ rule: 'inverse', times: 60 }, [20, 60])).toMatchObject({ mean: 40, inside: 1.5, outside: 2 })
  })
  it('knows which puzzles can be solved', () => {
    const p: BendSetup = { rule: 'square', from: 0, to: 10, snap: 1, start: [5, 5], goal: { text: 'x', gap: [9, 9] } }
    expect(bendGoal(p)).toBe('open')
    expect(bendGoal({ ...p, goal: { text: 'x', gap: [0, 1] } })).toBe('solved at the start')
    expect(bendGoal({ ...p, goal: { text: 'x', gap: [30, 40] } })).toBe('impossible')
  })
})

describe('Counters in columns', () => {
  const p: StacksSetup = { mode: 'beyond', names: ['−2', '−1', '0', '1', '2'], at: [-2, -1, 0, 1, 2], start: [0, 0, 8, 0, 0], from: 2 }
  it('never beats the limit, and can reach it', () => {
    const all = piles(8, 5)
    expect(all.length).toBe(495)
    expect(all.every((c) => { const s = stacksAt(p, c); return s.beyond <= s.limit + 1e-9 })).toBe(true)
    expect(Math.max(...all.map((c) => stacksAt(p, c).beyond))).toBeCloseTo(0.25, 12)
    const high: StacksSetup = { mode: 'high', names: ['0', '1', '2', '3'], at: [0, 1, 2, 3], start: [6, 0, 0, 0], from: 3 }
    expect(piles(6, 4).every((c) => { const s = stacksAt(high, c); return s.beyond <= s.limit + 1e-9 })).toBe(true)
  })
  it('measures surprise in bits', () => {
    expect(surprise([0.5, 0.25, 0.125, 0.125])).toBeCloseTo(1.75, 12)
    expect(surprise([0.25, 0.25, 0.25, 0.25])).toBeCloseTo(2, 12)
    expect(surprise([1, 0])).toBe(0)
    expect(surprise([0.5, 0.5], [1, 0])).toBe(Infinity)
    const truth = [0.5, 0.25, 0.125, 0.125]
    const b: StacksSetup = { mode: 'belief', names: ['a', 'b', 'c', 'd'], truth, start: [2, 2, 2, 2] }
    // No belief is less surprised than the truth.
    expect(piles(8, 4).every((c) => stacksAt(b, c).average >= 1.75 - 1e-12)).toBe(true)
    expect(stacksAt(b, [4, 2, 1, 1]).average).toBeCloseTo(1.75, 12)
    expect(stacksGoal({ ...b, goal: { text: 'x', average: [0, 1.75] } })).toBe('open')
    expect(stacksGoal({ ...b, goal: { text: 'x', average: [0, 1.7] } })).toBe('impossible')
  })
})

describe('The long run', () => {
  it('draws with the average and spread it claims', () => {
    for (const [k, d] of Object.entries(DRAWS)) {
      const r = seeded(4), x = Array.from({ length: 100000 }, () => d.one(r))
      if (k === 'lamp') continue
      const m = mean(x)
      expect(m, k).toBeCloseTo(d.mean, 0)
      expect(Math.sqrt(mean(x.map((v) => (v - m) ** 2))) / d.sd, k).toBeCloseTo(1, 1)
    }
    expect(readingsFor(2, 0.5, 0.05)).toBe(320)
    expect(settleGoal({ kind: 'coin', views: ['share', 'lead'], y: [0, 1], goal: { text: 'x', n: 1000, views: ['lead'] } })).toBe('open')
  })
  it('knows the true areas of its ponds', () => {
    for (const k of Object.keys(PONDS) as PondName[]) {
      const [a, b, c, d] = PONDS[k].box, n = 1500
      let hits = 0
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (PONDS[k].in(a + ((i + 0.5) * (b - a)) / n, c + ((j + 0.5) * (d - c)) / n)) hits++
      expect((boxArea(k) * hits) / n ** 2, k).toBeCloseTo(PONDS[k].area, 3)
    }
    expect(Math.max(...Array.from({ length: 720 }, (_, i) => pondEdge((i * Math.PI) / 360)))).toBeLessThan(1)
    expect(rainError('disc', 400) / rainError('disc', 100)).toBeCloseTo(0.5, 12)
  })
})

describe('Sums turn into a bell', () => {
  it('adds up pieces exactly', () => {
    for (const k of Object.keys(PIECES) as (keyof typeof PIECES)[]) {
      expect(sum(PIECES[k]), k).toBeCloseTo(1, 12)
      const s = sumOf(k, 7)
      expect(sum(s.p)).toBeCloseTo(1, 12)
      expect(sum(s.p.map((v, i) => v * i))).toBeCloseTo(s.mean, 9)
      expect(Math.sqrt(sum(s.p.map((v, i) => v * (i - s.mean) ** 2)))).toBeCloseTo(s.sd, 9)
      expect(sumOf(k, 40).gap, k).toBeLessThan(sumOf(k, 4).gap)
    }
    expect(sumOf('coin', 10).p[5]).toBeCloseTo(252 / 1024, 12)
    expect(sumOf('die', 2).p[7]).toBeCloseTo(1 / 6, 12)
    // The lopsided ones need far more.
    expect(sumOf('rare', 10).gap).toBeGreaterThan(5 * sumOf('coin', 10).gap)
  })
  it('knows which puzzles can be solved', () => {
    const p = { kinds: ['coin' as const, 'rare' as const], n: { min: 1, max: 60, value: 1 } }
    expect(sumsGoal({ ...p, goal: { text: 'x', kind: 'rare', gap: [0, 0.05], first: true } })).toBe('open')
    expect(sumsGoal({ ...p, goal: { text: 'x', gap: [0, 1e-9] } })).toBe('impossible')
  })
})

describe('Growing on average, shrinking in fact', () => {
  it('has its best stake where the typical growth is highest', () => {
    const p = { up: 0.8, down: 0.5 }
    const { best } = stakeAt(p, 0)
    expect(best).toBeCloseTo(0.375, 12)
    for (const f of [0, 0.2, 0.35, 0.4, 0.7, 1]) expect(stakeAt(p, f).typical).toBeLessThan(stakeAt(p, best).typical)
    expect(stakeAt(p, 1).average).toBeCloseTo(1.15, 12)
    expect(stakeAt(p, 1).typical).toBeCloseTo(Math.sqrt(0.9), 12)
    expect(stakeGoal({ ...p, rounds: 100, f: { min: 0, max: 1, step: 0.125, value: 1 }, goal: { text: 'x', f: [0.375, 0.375] } })).toBe('open')
  })
})

describe('Squared bells and Student’s curve', () => {
  it('have areas that match their curves', () => {
    for (const n of [1, 2, 3, 4, 5, 9, 10]) {
      const s = { n }
      for (const x of [0.5, 2, 6]) {
        // The first curve climbs without end at 0: put x = u² in.
        expect(chiBelow(x, n), `chi ${n}`).toBeCloseTo(area((u) => curve('chi').pdf(u * u, s) * 2 * u, 0, Math.sqrt(x)), 6)
        expect(studentBelow(x, n) - 0.5, `t ${n}`).toBeCloseTo(area((t) => curve('student').pdf(t, s), 0, x), 6)
        expect(studentBelow(-x, n)).toBeCloseTo(1 - studentBelow(x, n), 12)
      }
    }
    // Values printed in every table of these curves.
    expect(under('chi', { n: 1 }, 0.95)).toBeCloseTo(3.841, 3)
    expect(under('chi', { n: 2 }, 0.95)).toBeCloseTo(5.991, 3)
    expect(under('chi', { n: 10 }, 0.95)).toBeCloseTo(18.307, 3)
    expect(under('student', { n: 1 }, 0.975)).toBeCloseTo(12.706, 3)
    expect(under('student', { n: 2 }, 0.975)).toBeCloseTo(4.303, 3)
    expect(under('student', { n: 9 }, 0.975)).toBeCloseTo(2.262, 3)
  })
  it('come out when you add squares', () => {
    const r = seeded(11), x = Array.from({ length: 100000 }, () => bell(r) ** 2 + bell(r) ** 2 + bell(r) ** 2)
    expect(x.filter((v) => v < 6.25).length / x.length).toBeCloseTo(chiBelow(6.25, 3), 2)
    expect(mean(x)).toBeCloseTo(3, 1)
    expect(area((v) => phi(v), -8, 8)).toBeCloseTo(1, 6)
  })
  it('cover the truth as often as they say', () => {
    const p: CoverSetup = { n: 3, truth: 5, sd: 2, unit: 'm', what: 'depth', factor: { min: 1.5, max: 6, step: 0.1, value: 2 }, goal: { text: 'x', share: [0.945, 0.955] } }
    const r = seeded(12), teams = Array.from({ length: 60000 }, () => team(p, r))
    for (const f of [2, 4.3]) expect(teams.filter((t) => Math.abs(t.mean - 5) <= f * t.half).length / teams.length).toBeCloseTo(coverShare(p, f), 2)
    expect(coverShare(p, 4.3)).toBeCloseTo(0.95, 3)
    expect(coverShare({ ...p, known: true }, 1.96)).toBeCloseTo(0.95, 3)
    expect(coverGoal(p)).toBe('open')
  })
})

describe('A chain', () => {
  const q = [[0.6, 0.4], [0.2, 0.8]]
  it('steps, rests, and forgets where it started', () => {
    expect(stepOn([1, 0], q)).toEqual([0.6, 0.4])
    expect(chancesAfter(q, 0, 2)[0]).toBeCloseTo(0.44, 12)
    expect(resting(q)![0]).toBeCloseTo(1 / 3, 12)
    expect(chancesAfter(q, 0, 60)[0]).toBeCloseTo(1 / 3, 9)
    const path = walk(q, 0, 200000, seeded(3))
    expect(path.filter((i) => i === 0).length / path.length).toBeCloseTo(1 / 3, 2)
    // The average time between two visits is 1 / share.
    const at = path.flatMap((v, i) => (v === 0 ? [i] : []))
    expect((at.at(-1)! - at[0]) / (at.length - 1)).toBeCloseTo(3, 1)
  })
  it('knows which places are left for good, and which way round trips go', () => {
    const drain = [[0.5, 0.5, 0, 0], [0.3, 0.4, 0.3, 0], [0, 0, 0, 1], [0, 0, 1, 0]]
    expect(lost(drain)).toEqual([0, 1])
    expect([...reach(drain, 2)].sort()).toEqual([2, 3])
    expect(whole(drain)).toBe(false)
    expect(period(drain, 2)).toBe(2)
    expect(period(drain, 0)).toBe(1)
    expect(resting([[1, 0], [0, 1]])).toBeUndefined()
    expect(resting([[0, 1, 0], [0, 0, 1], [1, 0, 0]])!.every((v) => Math.abs(v - 1 / 3) < 1e-12)).toBe(true)
    expect(balanced([[0, 1, 0], [0, 0, 1], [1, 0, 0]])).toBe(false)
    expect(balanced(q)).toBe(true)
    expect(pickRow([0, 0, 1], () => 0.3)).toBe(2)
  })
  it('knows which puzzles can be solved', () => {
    const p: WanderSetup = { names: ['a', 'b'], at: [[0, 0], [1, 0]], q, moves: { a: [0, 1], b: [1, 0] }, sliders: [{ param: 'a', min: 0.1, max: 0.9, step: 0.1, value: 0.4 }, { param: 'b', min: 0.1, max: 0.9, step: 0.1, value: 0.2 }], view: 'crowd', goal: { text: 'x', rest: [0.75, 0.25] } }
    expect(wanderSound(p)).toBe(true)
    expect(wanderGoal(p)).toBe('open')
    expect(rows(p, { a: 0.1, b: 0.3 })).toEqual([[expect.closeTo(0.9, 12), 0.1], [0.3, expect.closeTo(0.7, 12)]])
    expect(wanderGoal({ ...p, goal: { text: 'x', rest: [0.99, 0.01] } })).toBe('impossible')
  })
})

describe('Page ranks', () => {
  const p: PagesSetup = { names: ['A', 'B', 'C', 'D'], at: [[0, 0], [1, 0], [0, 1], [1, 1]], links: [[0, 1], [1, 2], [2, 0], [3, 2]], follow: { min: 0, max: 1, step: 0.05, value: 0.85 } }
  it('are the share of time a random surfer spends', () => {
    const r = ranks(4, p.links, 0.85)
    expect(sum(r)).toBeCloseTo(1, 9)
    const path = walk(surfer(4, p.links, 0.85), 0, 300000, seeded(5))
    r.forEach((v, i) => expect(path.filter((x) => x === i).length / path.length).toBeCloseTo(v, 2))
    expect(r[3]).toBeCloseTo(0.15 / 4, 9)
    expect(ranks(4, p.links, 0).every((v) => Math.abs(v - 0.25) < 1e-9)).toBe(true)
    expect(sum(surfer(4, [[0, 1]], 0.85)[2])).toBeCloseTo(1, 12)
  })
  it('can be moved by links', () => {
    expect(changed(p, toggle(p.links, [0, 3]))).toBe(1)
    expect(changed(p, toggle(p.links, [0, 1]))).toBe(1)
    expect(pagesGoal({ ...p, goal: { text: 'x', top: 0, changes: 2 } })).toMatch(/open|solved/)
  })
})

describe('Sampling by wandering', () => {
  it('visits every place as often as its height says', () => {
    const h = [1, 4, 2, 3, 6, 4]
    const s = resting(metroRows(h))!
    h.forEach((v, i) => expect(s[i]).toBeCloseTo(v / sum(h), 9))
    expect(balanced(metroRows(h))).toBe(true)
    const r = seeded(6)
    let i = 0
    const seen = h.map(() => 0)
    for (let k = 0; k < 300000; k++) { const t = propose(h, i, r); if (r() < t.chance) i = t.to; seen[i]++ }
    h.forEach((v, j) => expect(seen[j] / 300000).toBeCloseTo(v / sum(h), 2))
    expect(metroGoal({ heights: h, what: 'x', goal: { text: 'x', steps: 500 } })).toBe('open')
  })
  it('works best with middling steps', () => {
    const tries = [0.05, 2.4, 60].map((w) => { const { path, taken } = roam('bell', 0, w, 20000, seeded(9)); return { rate: taken / 20000, worth: worth(path), path } })
    ;[0.05, 2.4, 60].forEach((w, i) => expect(tries[i].rate).toBeCloseTo(bellAccept(w), 1))
    expect(tries[1].worth).toBeGreaterThan(10 * tries[0].worth)
    expect(tries[1].worth).toBeGreaterThan(5 * tries[2].worth)
    expect(mean(tries[1].path)).toBeCloseTo(0, 0)
    expect(alike(tries[1].path, 0)).toBeCloseTo(1, 9)
    expect(traceGoal({ target: 'bell', widths: [0.05, 2.4, 60], width: 0.05, first: 0, range: [-4, 4], goal: { text: 'x', steps: 1000, accept: [0.25, 0.6] } })).toBe('open')
  })
  it('finds the best load now and then', () => {
    const p: CargoSetup = { items: [{ name: 'a', kg: 5, worth: 10 }, { name: 'b', kg: 4, worth: 40 }, { name: 'c', kg: 6, worth: 30 }, { name: 'd', kg: 3, worth: 50 }], limit: 10, goal: { text: 'x', worth: 90 } }
    expect(bestLoad(p).worth).toBe(90)
    expect(cargoGoal(p)).toBe('open')
    const r = seeded(2)
    let on = p.items.map(() => false), best = 0
    for (let k = 0; k < 500; k++) { on = jiggle(p, on, 15, r); expect(loadOf(p, on).kg).toBeLessThanOrEqual(10); best = Math.max(best, loadOf(p, on).worth) }
    expect(best).toBe(90)
  })
  it('redraws one number at a time and keeps the link', () => {
    const r = seeded(7)
    let at: [number, number] = [6, 6]
    const all = Array.from({ length: 60000 }, () => (at = redraw(at, 0.8, r))).slice(100)
    expect(mean(all.map((p) => p[0]))).toBeCloseTo(0, 1)
    expect(mean(all.map((p) => p[0] * p[1]))).toBeCloseTo(0.8, 1)
    // From one round to the next, x keeps rho² of its place.
    expect(alike(all.map((p) => p[0]), 1)).toBeCloseTo(0.64, 1)
    expect(gibbsGoal({ set: { rho: 0.8 }, first: [2, 2], goal: { text: 'x', rounds: 100 } })).toBe('open')
  })
})

describe('Streams and maps', () => {
  it('merges, splits and counts', () => {
    expect(streamsAt({ mode: 'merge', names: ['a', 'b'], long: 10, unit: 'h', set: { a: 2, b: 6 } })).toMatchObject({ total: 8, share: 0.25 })
    expect(streamsAt({ mode: 'split', names: ['a', 'b'], long: 10, unit: 'h', set: { rate: 10, p: 0.3 } })).toMatchObject({ a: 3, b: 7 })
    expect(streamsGoal({ mode: 'merge', names: ['a', 'b'], long: 10, unit: 'h', sliders: [{ param: 'a', min: 1, max: 9, step: 1, value: 1 }, { param: 'b', min: 1, max: 9, step: 1, value: 1 }], goal: { text: 'x', total: [8, 8], share: [0.25, 0.25] } })).toBe('open')
  })
  it('leaves a circle empty as often as it should', () => {
    const r = seeded(8)
    let empty = 0
    const n = 20000
    for (let k = 0; k < n; k++) if (scatter(poisson(20, r), r).every((p) => Math.hypot(p[0] - 5, p[1] - 5) > 1.5)) empty++
    expect(empty / n).toBeCloseTo(emptyCircle(0.2, 1.5), 2)
    expect(mean(Array.from({ length: 20000 }, () => poisson(4, r)))).toBeCloseTo(4, 1)
    const even = spaced(40, 1.1, r)
    expect(even.length).toBe(40)
    expect(clumped(40, r).every((p) => p.every((v) => v > 0 && v < 10))).toBe(true)
    expect(fieldGoal({ mode: 'circle', rate: 0.2, what: 'bottles', unit: 'm', sliders: [{ param: 'd', min: 0.5, max: 3, step: 0.1, value: 0.5 }], goal: { text: 'x', empty: [0.45, 0.55] } })).toBe('open')
  })
})
