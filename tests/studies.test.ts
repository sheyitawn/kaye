import { describe, expect, it } from 'vitest'
import { allotAt, claimAt, claimSolved, claimStart, clear, drawer, farOut, flipShare, forestAt, forestSolved, forestStart, lurkerAt, peopleAt, shelfAt, shelfDraw, shuffleOnce, shuffleReal, type ForestSetup } from '../src/engine/studies'
import { STUDY_MODELS as M } from '../src/engine/studyPlots'
import { seeded } from '../src/engine/filters'

const salt = [[1.34, 0.64, 2.81], [1.11, 0.95, 1.3], [1.23, 1, 1.5], [1.59, 0.79, 3.2], [1.05, 0.52, 2.07], [2.5, 1.23, 5.05], [1.54, 1.07, 2.21], [1.4, 1.13, 1.72], [1.53, 1.05, 2.22], [1.06, 0.9, 1.24]].map(([est, lo, hi], i) => ({ name: `s${i}`, est, lo, hi }))
const base = { ratio: true, range: [0.5, 5] as [number, number], ticks: [1], left: '', right: '' }

describe('a claim that can fail', () => {
  const p = { ask: '', slots: [{ label: 'who', options: [{ t: 'You', why: '' }, { t: 'Adults', ok: true, why: '' }] }, { label: 'against', options: [{ t: '(nothing)', why: '' }, { t: 'instead of water', ok: true, why: '' }] }] }
  it('is solved only when every piece holds, and leaves empty pieces out of the sentence', () => {
    expect(claimAt(p, claimStart(p)).text).toBe('You')
    expect([claimSolved(p, [0, 0]), claimSolved(p, [1, 0]), claimSolved(p, [1, 1])]).toEqual([false, false, true])
  })
})
describe('the hidden cause', () => {
  it('makes a harmless habit look bad, and is gone once the hidden habit is even', () => {
    const o = lurkerAt({ set: { base: 5, hidden: 4 } }, { inA: 60, inB: 20 }).out
    expect([o.a, o.b, o.crude]).toEqual([14, 8, 1.75])
    expect(lurkerAt({ set: { base: 5, hidden: 4 } }, { inA: 60, inB: 60 }).out.crude).toBe(1)
  })
})
describe('who goes into which group', () => {
  const traits = [{ name: 'smoke', share: 35, pull: -0.35 }, { name: 'old', share: 50, pull: 0.25 }]
  it('stays lopsided with choice, however many there are, and evens out with a coin', () => {
    expect(allotAt({ traits }, { way: 0, n: 2000 }).out.worst).toBeGreaterThan(20)
    expect(allotAt({ traits }, { way: 2, n: 2000 }).out.worst).toBeLessThan(6)
  })
})
describe('a thousand people', () => {
  it('gives points and how many it takes for one', () => {
    const o = peopleAt({}, { base: 230, rr: 110 / 230 }).out
    expect(o.points).toBeCloseTo(12, 6)
    expect(o.one).toBeCloseTo(8.333, 2)
    expect(peopleAt({}, { base: 50, rr: 1 }).out.one).toBe(9999)
  })
})
describe('shuffled labels', () => {
  const diffs = [0.06, -0.02, 0.05, -0.03, -0.12, 0.15, 0.13, -0.01, 0.02, 0]
  it('agrees with counting every way to flip them', () => {
    const exact = flipShare(diffs), dice = seeded(3), real = shuffleReal({ diffs }); let far = 0
    for (let i = 0; i < 20000; i++) if (farOut(shuffleOnce({ diffs }, dice), real)) far++
    expect(real).toBeCloseTo(0.023, 9)
    expect(exact).toBeCloseTo(0.39, 2)
    expect(far / 20000).toBeCloseTo(exact, 1)
    expect(flipShare([-2, -1, -3, 1])).toBe(6 / 16)
  })
  it('mixes two groups without losing anybody', () => {
    const p = { a: [1, 2, 3], b: [10, 20, 30] }
    for (let i = 0; i < 20; i++) { const d = shuffleOnce(p, seeded(i)); expect(Math.abs(d)).toBeLessThanOrEqual(18 + 1e-9) }
  })
})
describe('twenty tests of nothing', () => {
  it('raises an alarm in 64 of 100 rounds, and in 5 when the line is shared out', () => {
    expect(shelfAt({}, { tests: 20, line: 0 }).out.any).toBeCloseTo(64.15, 1)
    expect(shelfAt({}, { tests: 20, line: 2 }).out.any).toBeLessThan(5)
    const dice = seeded(1); let hit = 0
    for (let i = 0; i < 4000; i++) if (shelfDraw(20, dice).some((v) => v < 0.05)) hit++
    expect(hit / 4000).toBeCloseTo(0.64, 1)
  })
})
describe('all the studies at once', () => {
  it('comes close to the published pooled value', () => {
    const f = forestAt({ ...base, rows: salt }, salt.map((_, i) => i))
    expect(f.est).toBeCloseTo(1.26, 2)
    expect(f.lo).toBeCloseTo(1.12, 2)
    expect(f.hi).toBeCloseTo(1.42, 2)
    expect(f.weight.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 6)
  })
  it('stays clear of 1 whichever single study is left out', () => {
    for (let k = 0; k < salt.length; k++) expect(forestAt({ ...base, rows: salt }, salt.map((_, i) => i).filter((i) => i !== k)).lo).toBeGreaterThan(1)
  })
  it('pools three trials by the squares of their errors', () => {
    const rows = [[-8, 4], [-3, 1], [-4, 2]].map(([est, se]) => ({ name: '', est, lo: est - 1.96 * se, hi: est + 1.96 * se }))
    expect(forestAt({ rows, fixed: true }, [0, 1, 2]).est).toBeCloseTo(-3.43, 2)
  })
  it('asks for exactly the rows that rule out no difference', () => {
    const p: ForestSetup = { ...base, rows: salt, pick: true, goal: { text: '', out: {} } }, right = salt.flatMap((r, i) => (clear(r, 1) ? [i] : []))
    expect(right).toHaveLength(4)
    expect([forestSolved(p, forestStart(p)), forestSolved(p, right), forestSolved(p, [...right, 0])]).toEqual([false, true, false])
  })
})
describe('plots on evidence', () => {
  it('counts boredom against the second diet, unless half begin with the other one', () => {
    expect(M.crossed({ drift: -200, order: 0 }).out.told).toBeCloseTo(700, 6)
    expect(M.crossed({ drift: -200, order: 1 }).out.told).toBeCloseTo(500, 6)
    expect(Math.abs(M.crossed({ drift: -200, order: 1, carry: 60, wash: 14 }).out.off)).toBeLessThan(10)
    expect(Math.abs(M.crossed({ drift: -200, order: 1, carry: 60, wash: 7 }).out.off)).toBeGreaterThan(10)
  })
  it('makes the printed average grow with a fuller drawer', () => {
    const t = [0, 50, 100].map((hide) => M.printed({ real: 0.1, seed: 6, hide }).out.told)
    expect(t[1]).toBeCloseTo(0.2, 1)
    expect(t[0] < t[1] && t[1] < t[2]).toBe(true)
    expect(drawer(3, 40, 0.1)).toHaveLength(40)
  })
  it('says how many portions reach the dish, and how large a group rules out nothing', () => {
    expect(M.dish({ per: 0.2, dish: 20 }).out.need).toBeCloseTo(100, 9)
    expect([M.sharp({ n: 800 }).out.sure, M.sharp({ n: 900 }).out.sure]).toEqual([0, 1])
  })
})
