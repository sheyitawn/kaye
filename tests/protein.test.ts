import { describe, expect, it } from 'vitest'
import { AMINO, GUT, PATTERN, STAVES, awake, barrelAt, bestFold, cleaveAt, foldAt, foldSolved, straight, tapeRight, tapeRule, turnAt } from '../src/engine/protein'
import { PROTEIN_MODELS, arrived, metBy } from '../src/engine/proteinPlots'
import u6 from '../content/modules/nutr/u6.json'

type Step = { diagram?: { widget: string; params: unknown } }
const pictures = <T,>(widget: string) => (u6 as unknown as { unit: { lessons: { steps: Step[] }[] } }).unit.lessons.flatMap((l) => l.steps).filter((s) => s.diagram?.widget === widget).map((s) => s.diagram!.params as T)
const rice = { id: 'rice', unit: 'a cup', g: 158, max: 5 }, beans = { id: 'beans', unit: 'half a cup', g: 85.5, max: 5 }

describe('a chain that folds', () => {
  it('starts straight, with nothing touching', () => {
    const f = foldAt('HPPHPPH', straight({ beads: 'HPPHPPH' }))
    expect(f.pairs).toHaveLength(0)
    expect(f.wet.size).toBe(3)
    expect(f.clash).toBe(false)
  })
  it('counts two oily beads side by side, but not neighbours on the chain', () => {
    expect(foldAt('HHHH', [1, 1]).pairs).toEqual([[0, 3]])
    expect(foldAt('HPPH', [1, 1]).pairs).toEqual([[0, 3]])
    expect(foldAt('HPPP', [1, 1]).pairs).toHaveLength(0)
  })
  it('never turns into itself', () => {
    expect(foldAt('HHHHH', [1, 1, 1]).clash).toBe(true)
    let t = straight({ beads: 'HPPHPPHPPH' })
    for (let i = 0; i < 200; i++) { t = turnAt('HPPHPPHPPH', t, (i * 7) % t.length); expect(foldAt('HPPHPPHPPH', t).clash).toBe(false) }
  })
  it('lets every fold in the unit be reached by tapping, from the straight chain', () => {
    const puzzles = pictures<{ beads: string; turns?: number[]; goal: { text: string; pairs: number } }>('fold')
    expect(puzzles.length).toBeGreaterThan(0)
    for (const p of puzzles) {
      expect(bestFold(p.beads).best).toBeGreaterThanOrEqual(p.goal.pairs)
      const first = straight(p), seen = new Set([first.join()]), line = [first]
      let found = false
      for (let k = 0; k < line.length && k < 60_000; k++) {
        if (foldSolved(p, line[k])) { found = true; break }
        for (let i = 0; i < first.length; i++) { const next = turnAt(p.beads, line[k], i); if (!seen.has(next.join())) { seen.add(next.join()); line.push(next) } }
      }
      expect(found, p.beads).toBe(true)
    }
  })
})

describe('enzymes that wake each other', () => {
  const chain = 'Ala Lys Gly Phe Ser Arg Val'.split(' ')
  it('sleeps until the one before it is awake', () => {
    expect(awake([0, 0, 1, 1, 1], 2)).toBe(false)
    expect(awake([0, 1, 1, 0, 0], 2)).toBe(true)
    expect(awake([0, 1, 0, 1, 0], 3)).toBe(false)
    expect(awake([0, 1, 1, 1, 0], 3)).toBe(true)
  })
  it('cuts after its own letters only', () => {
    expect(cleaveAt(chain, [0, 1, 1, 0, 0]).pieces.map((g) => g.length)).toEqual([2, 4, 1])
    expect(cleaveAt(chain, [1, 0, 0, 0, 0]).pieces.map((g) => g.length)).toEqual([4, 3])
    expect(cleaveAt(chain, [0, 0, 1, 1, 1]).out).toMatchObject({ pieces: 1, longest: 7, ready: 0 })
  })
  it('does the hand-worked exercise as its solution says', () => {
    const long = 'Ala Lys Phe Gly Arg Leu Ser Trp Val Lys Glu Tyr Gly Ala'.split(' ')
    const pepsin = cleaveAt(long, [1, 0, 0, 0, 0])
    expect(pepsin.pieces.map((g) => g.length)).toEqual([3, 5, 4, 2])
    expect(pepsin.out.ready).toBeCloseTo((100 * 5) / 14)
    expect(cleaveAt(long, [1, 1, 1, 1, 0]).pieces.map((g) => g.length)).toEqual([2, 1, 2, 1, 2, 2, 2, 2])
  })
})

describe('the band round the arm', () => {
  it('sends a dent in both feet to the centre, whatever the band says', () => {
    expect(tapeRule({ mm: 140, dent: true })).toBe(0)
    expect(tapeRule({ mm: 114 })).toBe(0)
    expect(tapeRule({ mm: 115 })).toBe(1)
    expect(tapeRule({ mm: 124 })).toBe(1)
    expect(tapeRule({ mm: 125 })).toBe(2)
    expect(tapeRight({ kids: [{ name: 'a', mm: 110 }, { name: 'b', mm: 130 }], goal: { text: '' } }, [0, 0])).toBe(1)
  })
})

describe('the shortest stave', () => {
  const low = (id: string) => { const b = barrelAt({ rows: [{ id, unit: '', g: 100, n: 1, max: 1 }] }, {}); return [b.low.id, Math.round(b.out.low)] }
  it('has nine numbers for every food', () => {
    for (const a of Object.values(AMINO)) expect(a.mg).toHaveLength(9)
    for (const g of Object.values(GUT)) { expect(g).toHaveLength(9); expect(Math.max(...g)).toBeLessThanOrEqual(1) }
    expect(Object.keys(PATTERN)).toEqual([...STAVES])
  })
  it('finds the weak spot of each food', () => {
    expect(low('rice')).toEqual(['lys', 75])
    expect(low('beans')).toEqual(['saa', 110])
    expect(low('maize')).toEqual(['lys', 58])
    expect(low('bread')).toEqual(['lys', 46])
    expect(low('groundnuts')).toEqual(['lys', 73])
    expect(low('cassava')).toEqual(['leu', 47])
    for (const id of ['egg', 'milk', 'fish', 'chicken', 'soya']) expect(low(id)[1]).toBeGreaterThanOrEqual(100)
  })
  it('doesn’t get longer with more of the same', () => {
    const at = (n: number) => barrelAt({ rows: [rice] }, { rice: n }).out
    expect(at(4).low).toBeCloseTo(at(1).low)
    expect(at(4).p).toBeCloseTo(4 * at(1).p)
  })
  it('fills with one half cup of beans to two cups of rice', () => {
    expect(barrelAt({ rows: [rice, beans] }, { rice: 2, beans: 1 }).out.low).toBeGreaterThanOrEqual(100)
    expect(barrelAt({ rows: [rice, beans] }, { rice: 3, beans: 1 }).out.low).toBeLessThan(100)
  })
  it('counts only what the gut lets through', () => {
    const at = (r: number, b: number) => barrelAt({ rows: [rice, beans], gut: true }, { rice: r, beans: b })
    expect([at(1, 0).low.id, Math.round(at(1, 0).out.low)]).toEqual(['lys', 69])
    expect([at(0, 1).low.id, Math.round(at(0, 1).out.low)]).toEqual(['saa', 81])
    expect(at(2, 3).out.low).toBeGreaterThanOrEqual(100)
  })
  it('measures a day against the body that eats it', () => {
    const day = (kg: number) => barrelAt({ rows: [beans], kg }, { beans: 4 }).out.low
    expect(day(50) / day(100)).toBeCloseTo(2)
  })
})

describe('the plots', () => {
  const out = (m: keyof typeof PROTEIN_MODELS, set: Record<string, number>) => PROTEIN_MODELS[m](set).out as Record<string, number>
  it('balances nitrogen', () => {
    expect(out('nitrogen', { protein: 90, uun: 10.4 }).bal).toBeCloseTo(0)
    expect(out('nitrogen', { protein: 40, uun: 14 }).bal).toBeCloseTo(-11.6)
  })
  it('covers half of all adults at 0.65 and 97.5% at 0.83 g/kg', () => {
    expect(metBy(0.65)).toBeCloseTo(50)
    expect(metBy(0.83)).toBeCloseTo(97.5, 1)
    expect([0.6, 0.7, 0.8, 0.9].map((g) => Math.round(metBy(g)))).toEqual([26, 72, 95, 100])
  })
  it('lets water out at the start of a small vessel and back in at the end', () => {
    expect(out('leak', { pull: 25, at: 0 }).net).toBeCloseTo(10)
    expect(out('leak', { pull: 25, at: 100 }).net).toBeCloseTo(-7)
    expect(out('leak', { pull: 15, at: 100 }).net).toBeCloseTo(3)
  })
  it('passes through the figures of the trial', () => {
    expect([4, 8, 12].map((h) => arrived(25, h))).toEqual([51, 62, 66])
    expect([4, 8, 12].map((h) => arrived(100, h))).toEqual([26, 44, 53])
    expect(arrived(100, 2)).toBe(13)
  })
  it('is fooled by cheap nitrogen', () => {
    expect(out('spiked', { share: 0, real: 80, kind: 0 }).test).toBeCloseTo(80)
    const melamine = out('spiked', { share: 5, real: 80, kind: 2 })
    expect(melamine.real).toBeCloseTo(76)
    expect(melamine.test).toBeCloseTo(76 + 5 * 0.6664 * 6.25)
  })
})
