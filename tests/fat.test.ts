import { describe, expect, it } from 'vitest'
import { acidAt, acidGoal, ACIDS, boatAt, boatGoal, climb, ladderGoal, ladderWay, omega, panelAt, panelGoal, rungCode, RUNGS, type LadderSetup, type Rung } from '../src/engine/fat'
import { FAT_MODELS as M, lessRisk, tank } from '../src/engine/fatPlots'

const ala: Rung = { c: 18, at: [9, 12, 15] }, linoleic: Rung = { c: 18, at: [9, 12] }, oleic: Rung = { c: 18, at: [9] }, epa: Rung = { c: 20, at: [5, 8, 11, 14, 17] }, arachidonic: Rung = { c: 20, at: [5, 8, 11, 14] }

describe('one chain', () => {
  const at = (c: number, n = 0, w = 9, trans = 0) => acidAt({}, { c, n, w, trans })
  it('knows the common ones by name', () => {
    expect([at(18).name, at(18, 1).name, at(18, 1, 9, 1).name, at(18, 2, 6).name, at(18, 3, 3).name, at(20, 5, 3).name, at(22, 6, 3).name]).toEqual(['stearic acid', 'oleic acid', 'elaidic acid', 'linoleic acid', 'alpha-linolenic acid', 'EPA', 'DHA'])
  })
  it('melts later when longer, earlier with every double bond, and trans in between', () => {
    const chain = [6, 8, 10, 12, 14, 16, 18, 20].map((c) => at(c).melt!)
    expect(chain).toEqual([...chain].sort((a, b) => a - b))
    expect(at(18).melt!).toBeGreaterThan(at(18, 1, 9, 1).melt!)
    expect(at(18, 1, 9, 1).melt!).toBeGreaterThan(at(18, 1).melt!)
    expect(at(18, 1).melt!).toBeGreaterThan(at(18, 2, 6).melt!)
    expect(at(18, 2, 6).melt!).toBeGreaterThan(at(18, 3, 3).melt!)
  })
  it('loses two hydrogens for every double bond, and only bends when they sit on one side', () => {
    expect([at(18).out.h, at(18, 1).out.h, at(18, 3, 3).out.h]).toEqual([36, 34, 30])
    const long = (a: ReturnType<typeof at>) => Math.hypot(...a.pts.at(-1)!)
    expect(long(at(18, 1, 9, 1))).toBeCloseTo(long(at(18)), 6)
    expect(long(at(18, 1))).toBeLessThan(long(at(18)) - 0.4)
    expect(long(at(18, 3, 3))).toBeLessThan(long(at(18, 1)))
    for (const [code] of Object.entries(ACIDS)) { const [, c, n, w] = /^(\d+):(\d)(?: n-(\d))?/.exec(code)!.map(Number); const p = at(c, n, w || 9).pts; for (let i = 0; i < p.length; i++) for (let j = i + 2; j < p.length; j++) expect(Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]), code).toBeGreaterThan(0.8) }
  })
  it('tells an open goal from a solved and an impossible one', () => {
    const p = (value: number, lo: number) => ({ sliders: [{ param: 'c', min: 4, max: 20, step: 2, value }], goal: { text: '', out: { melt: [lo, 100] as [number, number] } } })
    expect([acidGoal(p(4, 60)), acidGoal(p(18, 60)), acidGoal(p(4, 90))]).toEqual(['open', 'solved at the start', 'impossible'])
  })
})

describe('your own enzymes', () => {
  it('never change the family', () => {
    let level = [ala, linoleic, oleic]
    for (let k = 0; k < 3; k++) level = level.flatMap((r) => (['longer', 'at6', 'at5', 'at9'] as const).flatMap((m) => { const n = climb(r, m); if (n) expect(omega(n)).toBe(omega(r)); return n ? [n] : [] }))
    expect(level.length).toBeGreaterThan(0)
  })
  it('make EPA and arachidonic acid in three steps, but neither parent', () => {
    expect([ladderWay(ala, epa), ladderWay(linoleic, arachidonic)]).toEqual([3, 3])
    expect(ladderWay({ c: 16, at: [] }, oleic)).toBe(2)
    expect(ladderWay(oleic, linoleic)).toBeUndefined()
    expect(ladderWay(linoleic, ala)).toBeUndefined()
    expect(ladderWay(linoleic, epa)).toBeUndefined()
    expect(RUNGS[rungCode({ c: 20, at: [5, 8, 11] })]).toBe('Mead acid')
    expect(ladderWay(oleic, { c: 20, at: [5, 8, 11] })).toBe(3)
  })
  it('judges a puzzle', () => {
    const p = (from: Rung, to: Rung, most?: number): LadderSetup => ({ from, to, most, goal: { text: '' } })
    expect([ladderGoal(p(ala, epa)), ladderGoal(p(ala, ala)), ladderGoal(p(oleic, linoleic)), ladderGoal(p(ala, epa, 2))]).toEqual(['open', 'solved at the start', 'impossible', 'impossible'])
  })
})

describe('a boat that unloads', () => {
  const at = (off: number) => boatAt({}, { off })
  it('shrinks, gets denser, and goes from VLDL through IDL to LDL', () => {
    const all = Array.from({ length: 20 }, (_, i) => at(i * 5)), names = [...new Set(all.map((b) => b.name))]
    expect(names).toEqual(['VLDL', 'IDL', 'LDL'])
    for (let i = 1; i < all.length; i++) { expect(all[i].out.wide).toBeLessThan(all[i - 1].out.wide); expect(all[i].out.density).toBeGreaterThan(all[i - 1].out.density) }
  })
  it('keeps its cholesterol, so that the share of it triples', () => {
    expect(at(95).out.load).toBe(at(0).out.load)
    expect(at(95).out.chol / at(0).out.chol).toBeGreaterThan(2.9)
    expect(at(95).out.wide).toBeGreaterThan(18)
    expect(at(95).out.wide).toBeLessThan(25)
  })
  it('judges a puzzle', () => {
    const p = (value: number, kind: number) => ({ sliders: [{ param: 'off', min: 0, max: 95, step: 5, value }], goal: { text: '', out: { kind: [kind, kind] as [number, number] } } })
    expect([boatGoal(p(0, 2)), boatGoal(p(95, 2)), boatGoal(p(0, 5))]).toEqual(['open', 'solved at the start', 'impossible'])
  })
})

describe('a blood test', () => {
  it('works out LDL, and gives up at 400', () => {
    const { out } = panelAt({}, { total: 210, hdl: 50, tg: 150 })
    expect([out.ldl, out.non, out.vldl]).toEqual([130, 160, 30])
    expect(out.mmol).toBeCloseTo(3.36, 2)
    expect(panelAt({}, { tg: 400 }).out.ldl).toBe(9999)
  })
  it('judges a puzzle', () => {
    const p = (value: number, hi: number) => ({ set: { hdl: 50, tg: 100 }, sliders: [{ param: 'total', min: 150, max: 300, step: 10, value }], goal: { text: '', out: { ldl: [0, hi] as [number, number] } } })
    expect([panelGoal(p(250, 100)), panelGoal(p(150, 100)), panelGoal(p(250, 50))]).toEqual(['open', 'solved at the start', 'impossible'])
  })
})

describe('graphs on fat', () => {
  it('carries a store of fat at a ninth of the weight of glycogen', () => {
    const { out } = M.store({ days: 30, kcal: 2400 })
    expect(out.fat).toBeCloseTo(8, 6)
    expect(out.gly / out.fat).toBeCloseTo(9, 6)
  })
  it('makes the most trans fat halfway, and none at the end', () => {
    const all = Array.from({ length: 101 }, (_, i) => tank(i)), top = Math.max(...all.map((m) => m.trans))
    expect(top).toBeGreaterThan(25)
    expect(top).toBeLessThan(45)
    expect(all[0].trans).toBe(0)
    expect(all[100].trans).toBeLessThan(0.1)
    expect(all[100].sat).toBeGreaterThan(99.9)
    for (const m of all) { expect(m.two + m.trans + m.cis + m.sat).toBeCloseTo(100, 6); expect(Math.min(m.two, m.trans, m.cis, m.sat)).toBeGreaterThanOrEqual(-1e-9) }
  })
  it('gives the published numbers for years of a lower LDL', () => {
    expect([[1, 5], [1, 10], [1, 20], [1, 30], [1, 40], [2, 5], [2, 40]].map(([d, y]) => Math.round(lessRisk(d, y)))).toEqual([22, 28, 38, 47, 54, 39, 79])
  })
  it('swaps, blends and adds up zeroes', () => {
    expect(M.swaps({ to: 3, share: 5 }).out.risk).toBeCloseTo(0.75, 6)
    expect(M.swaps({ to: 0, share: 5 }).out.risk).toBe(1)
    expect(M.oils({ share: 50 }).out.sat).toBeCloseTo(33.1, 6)
    expect(M.zeroes({ hidden: 0.4, eaten: 6 }).out.trans).toBeCloseTo(2.4, 6)
  })
})
