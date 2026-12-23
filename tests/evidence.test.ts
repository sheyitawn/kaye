import { describe, expect, it } from 'vitest'
import { axesOf, bananaAt, beaconsAt, bedAuto, bedDrive, bedSound, bedStart, bitsAt, cluesAt, divergence, entropy, gateAt, insideOf, lookWorth, lostAt, mouldAt, pingAt, press, ribbonAt, sizeFor, spreadsOut, type Clue, type RibbonSetup, type SeabedSetup } from '../src/engine/evidence'
import { EVIDENCE_MODELS as M } from '../src/engine/evidencePlots'

const near = (a: number, b: number, by = 1e-6) => expect(Math.abs(a - b), `${a} against ${b}`).toBeLessThan(by)

describe('evidence', () => {
  it('a network: one effect, two causes, and one cause explains the other away', () => {
    const nodes: Clue[] = [{ id: 'a', name: 'a', at: [0, 0], p: 0.1 }, { id: 'b', name: 'b', at: [1, 0], p: 0.2 }, { id: 'c', name: 'c', at: [0.5, 1], from: ['a', 'b'], p: [0.01, 0.8, 0.9, 0.95] }]
    const free = cluesAt(nodes, {})
    const all = 0.9 * 0.8 * 0.01 + 0.9 * 0.2 * 0.8 + 0.1 * 0.8 * 0.9 + 0.1 * 0.2 * 0.95
    near(free.c, all)
    const heard = cluesAt(nodes, { c: true })
    near(heard.a, (0.1 * 0.8 * 0.9 + 0.1 * 0.2 * 0.95) / all)
    expect(cluesAt(nodes, { c: true, b: true }).a).toBeLessThan(heard.a)
    near(cluesAt(nodes, { b: true }).a, 0.1)
  })
  it('a filter over two states', () => {
    const p = { states: ['x', 'y'], prior: [0.5, 0.5], acts: [{ name: 'm', to: [[1, 0], [0.7, 0.3]] }], sees: [{ name: 'r', p: [0.8, 0.1] }] }
    const a = press(p, p.prior, { act: 0 })
    near(a[0], 0.85)
    near(press(p, a, { see: 0 })[0], (0.8 * 0.85) / (0.8 * 0.85 + 0.1 * 0.15))
  })
  it('a boat over a canal bed', () => {
    const p: SeabedSetup = { depth: [2, 2, 3, 4, 3, 2, 2, 5, 4, 3], cell: 5, sd: 0.2, step: 1, miss: [0.1, 0.8, 0.1], at: 2, off: [0] }
    const s = bedSound(p, bedStart(p))
    expect(s.heard).toBe(3)
    near(s.bel[2], 1 / 3, 1e-4)
    const d = bedDrive(p, s)
    near(d.bel[3], 0.8 / 3, 1e-3)
    near(d.bel.reduce((a, b) => a + b, 0), 1)
    expect(bedSound(p, d).bel[3]).toBeGreaterThan(0.9)
    const wide = bedDrive(p, s, 1)
    near(wide.bel.reduce((a, b) => a + b, 0), 1)
    expect(bedAuto({ ...p, auto: 4 }, {}).at).toBe(6)
  })
  it('a tide that nobody told the filter about', () => {
    const p: SeabedSetup = { depth: [2, 3, 4, 5], cell: 5, sd: 0.2, step: 1, miss: [0, 1, 0], at: 1, off: [0], tide: 1 }
    const s = bedSound(p, bedStart(p))
    expect(s.heard).toBe(4)
    expect(s.bel[2]).toBeGreaterThan(0.99)
    expect(bedSound(p, bedStart(p), 1).bel[1]).toBeGreaterThan(0.2)
  })
  it('evidence along a beam', () => {
    const s = pingAt({ cells: 5, echoes: [3, 3, 0], hit: 0.8, free: 0.4 })
    near(s.l[2], 2 * Math.log(4) + Math.log(2 / 3))
    near(s.l[0], 3 * Math.log(2 / 3))
    near(s.l[4], Math.log(2 / 3))
    // With a prior, an echo that only repeats the prior says nothing.
    near(pingAt({ cells: 1, echoes: [1, 1, 1], hit: 0.2, free: 0.1, prior: 0.2 }).p[0], 0.2)
    near(pingAt({ cells: 1, echoes: [1, 1, 1, 1, 1, 1], hit: 0.8, free: 0.4, limit: 2 }).l[0], 2)
  })
  it('bits', () => {
    near(entropy([0.25, 0.25, 0.25, 0.25]), 2)
    near(entropy([1, 0]), 0)
    near(divergence([0.5, 0.5], [0.25, 0.75]), 0.5 * 1 + 0.5 * Math.log2(2 / 3))
    expect(divergence([0.5, 0.5], [1, 0])).toBe(Infinity)
    near(bitsAt({ names: ['a', 'b'], start: [1, 1] }, [3, 1]).peak, 0.75)
  })
  it('something lost', () => {
    const p = { wide: 2, prior: [4, 3, 2, 1], see: 0.5 }
    const s = lostAt(p, [0])
    near(s.found, 0.2)
    near(s.bel[0], 0.2 / 0.8)
    // What a look is worth: the doubt before, less the doubt expected after.
    const b = [0.4, 0.3, 0.2, 0.1]
    near(lookWorth(p, b, 0).bits, entropy(b) - 0.8 * entropy(lostAt({ ...p, prior: b }, [0]).bel))
  })
  it('gates', () => {
    near(insideOf(2), 0.8647, 1e-4)
    near(sizeFor(0.95), 2.4477, 1e-4)
    near(spreadsOut([4, 0], [4, 0, 1]), 2)
    const g = gateAt({ cov: [4, 1.5, 1], r: 8, snap: 0.5, start: [0, 0], inside: 0.95 }, [2, -1])
    near(g.spreads ** 2, (1 * 4 + 2 * 1.5 * 2 + 4 * 1) / (4 - 2.25))
    const e = axesOf([4, 0, 1])
    near(e.long, 2); near(e.short, 1); near(e.turn, 0)
  })
  it('a bell through a curve', () => {
    const small = bananaAt({ d: 10, sr: 0.5, sb: 2 })
    expect(small.inside).toBeGreaterThan(0.82)
    near(small.across, (10 * 2 * Math.PI) / 180)
    const big = bananaAt({ d: 50, sr: 0.5, sb: 15 })
    expect(big.inside).toBeLessThan(0.6)
    near(big.short, 50 - Math.hypot(...big.mean), 0.25)
  })
  it('beacons', () => {
    const s = beaconsAt({ kind: 'range', sd: 0.5 }, [[10, 0], [0, 10]], [0, 0])
    near(s.long, 0.5); near(s.short, 0.5)
    expect(beaconsAt({ kind: 'range', sd: 0.5 }, [[10, 0], [-5, 0]], [0, 0]).blind).toBe(true)
    near(beaconsAt({ kind: 'bearing', sd: 1 }, [[10, 0], [0, 10]], [0, 0]).long, (10 * Math.PI) / 180)
  })
  it('a belief about a line', () => {
    const p: RibbonSetup = { truth: 'canal', from: 0, to: 10, snap: 0.5, mean: 2, amp: 1, reach: 1, noise: 0.5, most: 5 }
    const s = ribbonAt(p, [5], {}, 10)
    near(s.sd[5], Math.sqrt(1 - 1 / 1.25), 1e-5)
    near(s.mid[5][1] - 2, (s.ys[0] - 2) / 1.25, 1e-5)
    near(s.sd[0], 1, 1e-4)
    expect(ribbonAt(p, [1, 3, 5, 7, 9]).band).toBeLessThan(s.band)
  })
  it('a cloud through a matrix', () => {
    const s = mouldAt({ turn: 90, along: 3, across: 1, names: ['e', 'n'], r: 8 })
    near(s.cov[0], 1); near(s.cov[2], 9); near(s.cov[1], 0)
    near(mouldAt({ m: [2, 0, 1, 1], noise: 1, names: ['e', 'n'], r: 8 }).cov[1], 2)
  })
})

describe('plots about belief', () => {
  it('a g-h filter as a loop', () => {
    for (const [g, h] of [[0.4, 0.05], [0.4, 0.3], [0.75, 0.25], [0.2, 0.02]]) {
      const out = M.ghloop({ g, h, n: 400, kind: 2 }).out
      // Feed one unit of noise in once, and add up the squares of everything that comes out.
      let [x, v, power] = [0, 0, 0]
      for (let k = 0; k < 3000; k++) { const r = (k === 0 ? 1 : 0) - x - v; x = x + v + g * r; v += h * r; power += x * x }
      near(out.jitter, Math.sqrt(power), 1e-6)
      near(out.left, out.lag, 1e-3)
    }
    near(M.ghloop({ g: 0.75, h: 0.25 }).out.pole, 0.5)
    expect(M.ghloop({ g: 0.75, h: 0.25 }).out.swing).toBe(0)
    expect(M.ghloop({ g: 0.75, h: 0.3 }).out.swing).toBe(1)
  })
  it('readings that share an error', () => {
    const o = M.shared({ own: 3, both: 1, n: 9 }).out
    near(o.real, Math.sqrt(2)); near(o.claim, Math.sqrt(10) / 3); near(o.worth, 5)
  })
  it('steps smaller than a box', () => {
    expect(M.creep({ wide: 2, move: 0.5, n: 20 }).out).toMatchObject({ step: 0, off: 10, end: 0 })
    expect(M.creep({ wide: 1, move: 0.5, n: 20 }).out).toMatchObject({ step: 1, off: 10, end: 20 })
    expect(M.creep({ wide: 0.5, move: 0.5, n: 20 }).out).toMatchObject({ off: 0, wide: 0.5 })
    // The only width of 0.3 m or more that keeps the error below 1 m after 20 ticks.
    expect(Array.from({ length: 28 }, (_, i) => Math.round(3 + i) / 10).filter((wide) => M.creep({ wide, move: 0.5, n: 20 }).out.off < 1)).toEqual([0.5])
  })
  it('the rest', () => {
    near(M.decide({ stop: 10, miss: 90 }).out.limit, 10)
    expect(M.explains({ z: 6, a: 0.2, b: 0 }).out.area).toBeCloseTo(1, 2)
    expect(M.boxed({ wide: 0.25 }).out.off).toBeLessThan(M.boxed({ wide: 2 }).out.off)
    near(M.onebell({ gap: 8, s: 1 }).out.sd, Math.sqrt(17))
    near(M.queue({}).out.right, 3)
    near(M.bill({ cell: 0.5, turn: 5 }).out.cells, 1152)
    near(M.pointed({ n: 4, sd: 2 }).out.best, 1)
  })
})
