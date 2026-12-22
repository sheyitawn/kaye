import { describe, expect, it } from 'vitest'
import {
  beliefGoal, beliefs, choose, chooseGoal, clash, counted, crowdGoal, crowdOf, cut, doorsGoal, EXPERIMENTS, fact, filled, inOrder, leavesOf, leftShut, mosaicGoal, pascalGoal, pebbleChance, pebblesGoal, picks, playDoors, repeat, roomsGoal, tallyGoal, tallySolved, terms, treeGoal, treeSound, triesGoal, update,
  type ExperimentName,
} from '../src/engine/chance'

/** Chance that repeats itself, so a test never fails by bad luck. */
const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 }

describe('counting', () => {
  it('agrees with listing everything', () => {
    for (let n = 1; n <= 6; n++)
      for (let k = 1; k <= n; k++) {
        expect(picks(n, k).length).toBe(choose(n, k))
        expect(picks(n, k, true).length).toBe(inOrder(n, k))
        expect(inOrder(n, k)).toBe(choose(n, k) * fact(k))
      }
    expect(choose(52, 5)).toBe(2598960)
    expect(choose(5, 7)).toBe(0)
  })
  it('knows which puzzles can be done', () => {
    expect(chooseGoal({ items: ['a', 'b', 'c', 'd'], k: 2, goal: { text: '' } })).toBe('open')
    expect(chooseGoal({ items: ['a', 'b'], k: 3, goal: { text: '' } })).toBe('impossible')
    expect(pascalGoal({ rows: 6, goal: { text: '', n: 5, k: 2 } })).toBe('open')
    expect(pascalGoal({ rows: 6, start: [5, 3], goal: { text: '', n: 5, k: 2 } })).toBe('solved at the start')
    expect(pascalGoal({ rows: 6, goal: { text: '', n: 7, k: 2 } })).toBe('impossible')
  })
  it('counts each piece of three sets once', () => {
    expect(terms(['A', 'B', 'C'])).toEqual(['A', 'B', 'C', 'AB', 'AC', 'BC', 'ABC'])
    expect(counted('ABC', { A: 1, B: 1, C: 1 })).toBe(3)
    expect(tallySolved({ names: ['A', 'B'] }, { A: 1, B: 1 })).toBe(false)
    expect(tallySolved({ names: ['A', 'B'] }, { A: 1, B: 1, AB: -1 })).toBe(true)
    expect(tallyGoal({ names: ['A', 'B', 'C'] })).toBe('open')
  })
})

describe('chances', () => {
  it('weighs pebbles, before and after learning something', () => {
    const p = { names: ['a', 'b', 'c', 'd'], mass: [0.4, 0.3, 0.2, 0.1], given: { text: '', keep: [1, 2] } }
    expect(pebbleChance(p, [0, 1], false).hit).toBeCloseTo(0.7)
    const after = pebbleChance(p, [0, 1], true)
    expect(after.hit / after.all).toBeCloseTo(0.6)
    expect(pebblesGoal({ ...p, goal: { text: '', chance: 0.5 } })).toBe('open')
    expect(pebblesGoal({ ...p, goal: { text: '', chance: 0.55 } })).toBe('impossible')
    expect(pebblesGoal({ ...p, start: [0, 3], fixed: true, goal: { text: '', learn: true } })).toBe('open')
    expect(pebblesGoal({ ...p, start: [0, 3], goal: { text: '', pick: [0, 3] } })).toBe('solved at the start')
  })
  it('counts real and false alarms', () => {
    const c = crowdOf({ prior: 0.02, hit: 0.95, wrong: 'w' }, { w: 5 })
    expect([c.hits, c.misses, c.falses, c.quiet]).toEqual([19, 1, 49, 931].map((v) => expect.closeTo(v, 6)))
    expect(c.real).toBeCloseTo(19 / 68)
    const sliders = [{ param: 'w', min: 0, max: 20, step: 1, value: 5 }]
    expect(crowdGoal({ prior: 0.02, hit: 0.95, wrong: 'w', sliders, goal: { text: '', real: [0.5, 1] } })).toBe('open')
    expect(crowdGoal({ prior: 0.02, hit: 0.95, wrong: 'w', sliders, goal: { text: '', real: [0.05, 0.06] } })).toBe('impossible')
  })
  it('multiplies along a tree', () => {
    const branches = [{ name: 'a', p: 0.25, then: [{ name: 'x', p: 0.5 }, { name: 'y', p: 0.5 }] }, { name: 'b', p: 0.75 }]
    expect(leavesOf(branches).map((l) => [l.path, l.p])).toEqual([['a/x', 0.125], ['a/y', 0.125], ['b', 0.75]])
    expect(treeSound(branches)).toBe(true)
    expect(treeSound([{ name: 'a', p: 0.5 }, { name: 'b', p: 0.4 }])).toBe(false)
    expect(treeGoal({ branches, goal: { text: '', leaves: ['a/x', 'b'] } })).toBe('open')
    expect(treeGoal({ branches, goal: { text: '', leaves: ['a'] } })).toBe('impossible')
  })
  it('adds up the cases of a square', () => {
    const cols = cut([{ name: 'a', width: 'w', height: 0.9 }, { name: 'b', height: 0.1 }], { w: 25 })
    expect(cols.map((c) => c.w)).toEqual([0.25, 0.75])
    expect(filled(cols)).toBeCloseTo(0.3)
    const sliders = [{ param: 'w', min: 0, max: 100, step: 5, value: 25 }]
    const panels = [{ columns: [{ name: 'a', width: 'w', height: 0.9 }, { name: 'b', height: 0.1 }] }]
    expect(mosaicGoal({ panels, sliders, goal: { text: '', total: 0.5 } })).toBe('open')
    expect(mosaicGoal({ panels, sliders, back: 0, goal: { text: '', back: 0.9 } })).toBe('open')
    expect(mosaicGoal({ panels, sliders, goal: { text: '', flat: true } })).toBe('impossible')
    const two = [{ columns: [{ name: 'a', width: 'w', height: 0.6 }, { name: 'b', height: 0.95 }] }, { columns: [{ name: 'a', width: 0.2, height: 0.5 }, { name: 'b', height: 0.9 }] }]
    expect(mosaicGoal({ panels: two, sliders: [{ ...sliders[0], value: 20 }], goal: { text: '', flip: true } })).toBe('open')
  })
  it('pushes a belief the same way in any order', () => {
    const p = { prior: 0.02, what: '', signals: [{ name: '+', yes: 0.95, no: 0.05 }, { name: '−', yes: 0.05, no: 0.95 }, { name: '?', yes: 0.5, no: 0.5 }] }
    expect(update(0.02, p.signals[0])).toBeCloseTo(0.95 * 0.02 / (0.95 * 0.02 + 0.05 * 0.98))
    expect(beliefs(p, [0, 1, 0]).at(-1)).toBeCloseTo(beliefs(p, [1, 0, 0]).at(-1)!)
    expect(beliefs(p, [0, 1]).at(-1)).toBeCloseTo(0.02)
    expect(beliefs(p, [2]).at(-1)).toBeCloseTo(0.02)
    expect(beliefGoal({ ...p, goal: { text: '', above: 0.95, presses: 3 } })).toBe('open')
    expect(beliefGoal({ ...p, goal: { text: '', above: 0.95, presses: 1 } })).toBe('impossible')
    expect(beliefGoal({ ...p, goal: { text: '', home: true, presses: 2 } })).toBe('open')
  })
  it('knows the birthday numbers', () => {
    expect(clash(23, 365)).toBeCloseTo(0.507, 3)
    expect(clash(22, 365)).toBeLessThan(0.5)
    expect(clash(5, 4)).toBe(1)
    expect(roomsGoal({ days: 365, start: 5, max: 60, goal: { text: '', chance: 0.5 } })).toBe('open')
    expect(roomsGoal({ days: 365, start: 23, max: 60, goal: { text: '', chance: 0.5 } })).toBe('solved at the start')
  })
})

describe('trying it out', () => {
  it('comes close to the truth in every experiment', () => {
    for (const kind of Object.keys(EXPERIMENTS) as ExperimentName[]) {
      const w: Record<string, number> = kind === 'walk' ? { p: 0.45, start: 4, top: 8 } : kind === 'split' ? { p: 0.6 } : { n: 5 }
      const r = repeat(kind, dice(7), 20000, w)
      EXPERIMENTS[kind].truth(w).forEach((t, k) => expect(Math.abs(r.count[k].hit / r.count[k].of - t), `${kind} ${k}`).toBeLessThan(0.015))
    }
    expect(triesGoal({ kind: 'coins', goal: { text: '', n: 1000 } })).toBe('open')
  })
  it('plays the crate game fairly', () => {
    const r = dice(3)
    for (let i = 0; i < 500; i++) {
      const [prize, mine] = [i % 5, (i * 3) % 5]
      const other = leftShut(r, 5, prize, mine)
      expect(other).not.toBe(mine)
      expect(other === prize || mine === prize).toBe(true)
    }
    const s = playDoors(dice(11), 3, 20000)
    expect(s.stay / 20000).toBeCloseTo(1 / 3, 1)
    expect(s.swap / 20000).toBeCloseTo(2 / 3, 1)
    expect(doorsGoal({ crates: 3, thing: '', goal: { text: '', games: 5 } })).toBe('open')
  })
})
