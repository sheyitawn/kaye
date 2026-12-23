import { describe, expect, it } from 'vitest'
import { against, bearing, beside, CONE, coneAt, coneGoal, connGoal, connRun, cpa, fanoutAt, forbids, geometry, heard, hornGoal, lightsAt, meetAt, meeting, navlightsGoal, sectorAt, sectorGoal, trialAt, TRIALS, trialsAt, VESSELS, type Ship } from '../src/engine/road'
import { ROAD_MODELS as M } from '../src/engine/roadPlots'

const you: Ship = [0, 0, 0, 1.5]

describe('closest approach', () => {
  it('finds when and how close by hand-checked numbers', () => {
    // She comes from the east at 3 m/s, you go north at 4: relative velocity (−3, −4), she stands at (30, 65).
    const c = cpa([0, 0, 0, 4], [30, 65, 270, 3])
    expect(c.t).toBeCloseTo((30 * 3 + 65 * 4) / 25)
    expect(c.d).toBeCloseTo(Math.abs(30 * 4 - 65 * 3) / 5)
  })
  it('is now when they already draw apart, and never with equal velocities', () => {
    expect(cpa(you, [0, -50, 180, 2])).toMatchObject({ d: 50 })
    expect(cpa(you, [0, -50, 180, 2]).t).toBeLessThan(0)
    expect(cpa(you, [20, 0, 0, 1.5])).toEqual({ t: 0, d: 20 })
  })
  it('a steady bearing means a collision', () => {
    const { film, out } = meetAt({ own: you, her: [200, 60, 270, 5] }, {})
    expect(out.d0).toBeCloseTo(0)
    expect(bearing(film[200].a, film[200].b)).toBeCloseTo(bearing(film[0].a, film[0].b))
  })
})

describe('which rule', () => {
  const at = (deg: number, c: number, u = 1.5): Ship => [100 * Math.sin((deg * Math.PI) / 180), 100 * Math.cos((deg * Math.PI) / 180), c, u]
  it('tells the five meetings apart', () => {
    expect(geometry(you, at(0, 0, 0.5))).toBe(1)
    expect(geometry(you, at(170, 0, 5))).toBe(2)
    expect(geometry(you, at(3, 182))).toBe(3)
    expect(geometry(you, at(60, 270))).toBe(4)
    expect(geometry(you, at(-60, 90))).toBe(5)
  })
  it('the sternlight decides: 112 degrees is a crossing, 113 is overtaking', () => {
    // You stand `a` degrees round from her nose: she heads so that her nose points a degrees away from you.
    const from = (a: number) => geometry(you, at(20, 200 - a))
    expect(from(112)).toBe(4)
    expect(from(113)).toBe(1)
  })
  it('both boats agree about who gives way', () => {
    for (let c = 5; c < 360; c += 10) for (const b of [-150, -80, -30, 30, 80, 150]) {
      const her = at(b, c), pair = [geometry(you, her), geometry(her, you)].sort().join('')
      expect(['12', '33', '45', '22', '44', '55', '35', '34']).toContain(pair)
      const safe = cpa(you, her)
      if (safe.t > 0 && safe.d < 1) expect(['12', '33', '45']).toContain(pair)
    }
  })
  it('no rule without a risk', () => {
    expect(meeting(you, at(60, 90), { safe: 30 })).toBe(0)
    expect(sectorAt({}, [80, 0], { hc: 270 }).out.cls).toBe(0)
  })
  it('puzzles start unsolved and can be solved', () => {
    const p = { r: 100, her: [0, 80] as [number, number], set: { hc: 270 } }
    expect(sectorGoal({ ...p, goal: { text: '', out: { geo: [4, 4] } } })).toBe('open')
    expect(sectorGoal({ ...p, goal: { text: '', out: { far: [900, 999] } } })).toBe('impossible')
  })
})

describe('acting', () => {
  it('a turn to starboard in time passes astern of one from the right', () => {
    const late = meetAt({ own: you, her: [200, 60, 270, 5] }, { turn: 60, when: 30, back: 1 }), early = meetAt({ own: you, her: [200, 60, 270, 5] }, { turn: 60, when: 5, back: 1 })
    expect(early.out.d).toBeGreaterThan(late.out.d)
    expect(early.out.bow).toBeLessThan(0)
  })
  it('she comes back to her course', () => {
    expect(meetAt({ own: you, her: [200, 60, 270, 5] }, { turn: 60, when: 5, back: 1, T: 90 }).film.at(-1)!.a[2]).toBeCloseTo(0)
  })
})

describe('lights', () => {
  it('sidelights, masthead light and sternlight cover their own sectors', () => {
    expect(lightsAt({}, { kind: 0, turn: 180 }).out).toMatchObject({ red: 1, green: 1, mast: 1, stern: 0 })
    expect(lightsAt({}, { kind: 0, turn: 90 }).out).toMatchObject({ red: 0, green: 1, mast: 1, stern: 0 })
    expect(lightsAt({}, { kind: 0, turn: 270 }).out).toMatchObject({ red: 1, green: 0, mast: 1, stern: 0 })
    expect(lightsAt({}, { kind: 0, turn: 0 }).out).toMatchObject({ red: 0, green: 0, mast: 0, stern: 1 })
  })
  it('every vessel has a name and at least one light all round or astern', () => {
    for (const v of VESSELS) for (let turn = 0; turn < 360; turn += 5) expect(lightsAt({}, { kind: VESSELS.indexOf(v), turn }).seen.length, v.name).toBeGreaterThan(0)
    expect(navlightsGoal({ set: { kind: 0 }, sliders: [{ param: 'turn', min: 0, max: 350, step: 10, value: 180 }], goal: { text: '', out: { stern: [1, 1] } } } as never)).toBe('open')
  })
})

describe('the horn', () => {
  it('follows the taps', () => {
    expect([heard('LLS', 'L'), heard('LLS', 'LLS'), heard('LLS', 'LS')]).toEqual(['so far', 'right', 'wrong'])
    expect(hornGoal({ rounds: [{ text: 'a', blasts: 'SX', why: 'b' }] })).toBe('impossible')
  })
})

describe('velocity obstacles', () => {
  const her = { p: [120, 120] as [number, number], v: [-1.5, 0] as [number, number], R: 30 }
  it('inside the cone means closer than R, and nowhere else', () => {
    for (let c = 0; c < 360; c += 15) for (const u of [0.3, 1, 2]) {
      const v: [number, number] = [u * Math.sin((c * Math.PI) / 180), u * Math.cos((c * Math.PI) / 180)], k = against(v, her, CONE), d = cpa([0, 0, c, u], [120, 120, 270, 1.5])
      expect(k.inside).toBe(d.t > 0 && d.d < 30)
      expect(k.d).toBeCloseTo(d.d)
    }
  })
  it('a time limit makes the cone smaller', () => {
    const v: [number, number] = [0, 1.5]
    expect(against(v, her, CONE).inside).toBe(true)
    expect(against(v, her, { ...CONE, soon: 20 }).inside).toBe(false)
  })
  it('the rule forbids one side only when you must keep clear', () => {
    expect(forbids([0, 1.5], her)).toBe(true)
    expect(forbids([0, 1.5], { ...her, p: [-120, 120], v: [1.5, 0] })).toBe(false)
  })
  it('the best velocity is outside the cone and turns to starboard for the rule', () => {
    const free = coneAt({ hers: [her] }, [0, 1.5], { best: 1 }), rule = coneAt({ hers: [her] }, [0, 1.5], { best: 1, rule: 1 })
    expect(free.out.stuck).toBe(0)
    expect(against(rule.plan.best!.v, her, CONE).left).toBe(false)
    expect(against(rule.plan.best!.v, her, CONE).inside).toBe(false)
  })
  it('a puzzle can be solved by dragging', () => {
    expect(coneGoal({ v: 2, own: [0, 1.5], hers: [her], goal: { text: '', out: { ok: [1, 1] } } })).toBe('open')
  })
})

describe('plans and trials', () => {
  it('the cheapest plan keeps clear and turns to starboard for one from the right', () => {
    const { out } = fanoutAt({ own: you, hers: [[200, 60, 270, 5]] }, {})
    expect(out.d).toBeGreaterThanOrEqual(30)
    expect(out.breach).toBe(0)
    expect(out.turn).toBeGreaterThan(0)
  })
  it('every trial starts on a collision course', () => {
    for (const hc of [40, 130, 200, 300]) expect(trialAt(hc, 4, { ...TRIALS, turn: 0, obey: 0 }).d).toBeLessThan(0.5)
  })
  it('earlier and larger is safer, and standing on for ever is not', () => {
    const p = { speeds: [1, 9] as [number, number], n: 12 }, bad = (v: Record<string, number>) => trialsAt(p, v).out.bad
    expect(bad({ early: 40 })).toBeLessThan(bad({ early: 10 }))
    expect(bad({ turn: 60 })).toBeLessThan(bad({ turn: 20 }))
    expect(bad({ obey: 0, late: 30 })).toBeLessThan(bad({ obey: 0 }))
  })
  it('take the watch: orders have effects', () => {
    const w = { text: 'x', her: [200, 60, 270, 5] as Ship, right: ['starboard' as const], why: 'y' }
    expect(connRun({}, w, 'hold').out.d).toBeLessThan(1)
    expect(connRun({}, w, 'starboard').out.d).toBeGreaterThan(20)
    expect(connGoal({ r: 200, rounds: [w] })).toBe('open')
    expect(connGoal({ r: 200, rounds: [{ ...w, right: ['hold'] }] })).toBe('impossible')
    expect(beside(you, w.her)).toBeCloseTo(73.3, 1)
  })
})

describe('plots', () => {
  it('stopping: thinking, then drag and motors', () => {
    expect(M.halting({ think: 0 }).out.stop).toBeCloseTo(1.04, 2)
    expect(M.halting({ think: 0 }).out.coast).toBeCloseTo(3.3)
  })
  it('five metres at 224 m are 21 pixels', () => { expect(M.pixels({ r: 224 }).out.px).toBeCloseTo(21.4, 1) })
  it('the rule of three', () => { expect(M.clean({ n: 300 }).out.worst).toBeCloseTo(0.994, 2) })
  it('one big turn is seen before many small ones', () => {
    expect(M.notice({ parts: 1 }).out.sees).toBeLessThan(M.notice({ parts: 6 }).out.sees)
  })
  it('two lines instead of one stop the flipping', () => { expect(M.flipflop({ gap: 15 }).out.flips).toBeLessThan(M.flipflop({}).out.flips) })
  it('every curve is made of numbers', () => { for (const [n, f] of Object.entries(M)) for (const p of f({}).line) expect(p.every(Number.isFinite), n).toBe(true) })
})
