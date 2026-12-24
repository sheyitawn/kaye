import { describe, expect, it } from 'vitest'
import { PLACES, ROADS, WORKS, carbonsAt, roadsSolved, rotaStart, rotaWrong, route, run, shortest, signs, worksMoves, worksSolved, worksStart, type RoadsSetup, type RotaSetup, type WorksSetup } from '../src/engine/fuel'
import { ATP_PER_LITRE, BOTTLE, FUEL_MODELS, NEWLY, dayOf, fromFat, newAt, spill } from '../src/engine/fuelPlots'
import u7 from '../content/modules/nutr/u7.json'

type Step = { diagram?: { widget: string; params: unknown } }
const pictures = <T,>(widget: string) => (u7 as unknown as { unit: { lessons: { steps: Step[] }[] } }).unit.lessons.flatMap((l) => l.steps).filter((s) => s.diagram?.widget === widget).map((s) => s.diagram!.params as T)
const setup = (scene: WorksSetup['scene'], start?: Record<string, number>): WorksSetup => ({ scene, start, goal: { text: '', want: {} } })
/** Makes the moves one after another; every one has to be allowed. */
const play = (p: WorksSetup, moves: string[]) => moves.reduce((s, m) => { const r = run(p, s, m); expect(r.ok, `${p.scene}: ${m}`).toBe(true); return r.have }, worksStart(p))
const out = (model: keyof typeof FUEL_MODELS, input: Record<string, number>) => FUEL_MODELS[model](input).out

describe('works by hand', () => {
  it('splits a glucose for a gain of two ATP, and then stalls', () => {
    const p = setup('split', { glu: 2 }), once = play(p, ['split'])
    expect(once).toMatchObject({ glu: 1, atp: 4, nad: 0, nadh: 2, pyr: 2 })
    expect(run(p, once, 'split').ok).toBe(false)
    expect(play(p, ['split', 'lac', 'lac', 'split'])).toMatchObject({ glu: 0, atp: 6, lac: 2 })
  })
  it('takes the wheel round: two carbons in, two out, four left', () => {
    const p = setup('wheel', { ac: 1 }), end = play(p, ['join', 'step', 'step', 'step', 'step', 'step'])
    expect(end).toMatchObject({ ac: 0, at: 0, turns: 1, nadh: 3, fadh: 1, gtp: 1, co2: 2 })
    expect(carbonsAt(0)).toBe(4)
    expect(carbonsAt(1)).toBe(6)
  })
  it('makes 5 ATP from two NADH and 4 from one of each', () => {
    expect(play(setup('dam', { nadh: 2, fadh: 0 }), ['nadh', 'nadh', ...Array(5).fill('turn')])).toMatchObject({ atp: 5, out: 0, water: 2 })
    expect(play(setup('dam', { nadh: 1, fadh: 1 }), ['nadh', 'fadh', ...Array(4).fill('turn')])).toMatchObject({ atp: 4, out: 0 })
  })
  it('stands still when the dam is full, unless there is a hole', () => {
    const p = setup('dam', { nadh: 1, adp: 0, out: 20 }), full = worksStart(p)
    expect(run(p, full, 'nadh').ok).toBe(false)
    expect(run(p, full, 'turn').ok).toBe(false)
    expect(play(p, ['hole', 'hole', 'hole', 'nadh'])).toMatchObject({ nadh: 0, heat: 3 })
  })
  it('never holds more than two ammonias', () => {
    const p = setup('urea'), two = play(p, ['strip', 'strip'])
    expect(run(p, two, 'strip').ok).toBe(false)
    expect(play(p, ['strip', 'strip', 'urea', 'pass', 'strip', 'strip', 'urea', 'pass', 'build', 'build'])).toMatchObject({ aa: 0, nh3: 0, passed: 2, glc: 2 })
  })
  it('needs two carriers for every portion of alcohol', () => {
    const p = setup('drink'), poisoned = play(p, ['adh', 'adh'])
    expect(poisoned).toMatchObject({ ald: 2, nad: 0 })
    expect(run(p, poisoned, 'aldh').ok).toBe(false)
  })
  it('chops 8 carbons for 50 ATP after costs, as the formula says', () => {
    const want = { c: [0, 0], ac: [0, 0], nadh: [0, 0], fadh: [0, 0] } as Record<string, [number, number]>
    const way = shortest({ ...setup('chop'), goal: { text: '', want } })!
    const end = play(setup('chop'), way)
    expect(end.atp - WORKS.chop.start.atp).toBe(fromFat(8))
  })
  it('has a way to every goal in the unit, and starts none of them solved', () => {
    const puzzles = pictures<WorksSetup>('works')
    expect(puzzles.length).toBeGreaterThan(9)
    for (const p of puzzles) {
      expect(worksSolved(p, worksStart(p)), p.goal.text).toBe(false)
      const way = shortest(p)
      expect(way, p.goal.text).not.toBeNull()
      expect(worksSolved(p, play(p, way!)), p.goal.text).toBe(true)
      for (const m of p.use ?? []) expect(worksMoves(p)).toContain(m)
    }
  })
})

describe('roads through a tissue', () => {
  it('never lets a fatty acid become sugar, in any tissue', () => {
    for (const where of ['liver', 'muscle', 'brain', 'red', 'fat'] as const) for (const from of ['fa', 'ac', 'ket', 'alc']) expect(route(from, 'blood', where), `${from} in ${where}`).toBeNull()
  })
  it('keeps the sugar of a muscle in the muscle, and lets the liver give', () => {
    expect(route('glycogen', 'blood', 'muscle')).toBeNull()
    expect(route('glycogen', 'blood', 'liver')).toEqual(['glycogen', 'cell', 'blood'])
    expect(route('lac', 'blood', 'liver')).toEqual(['lac', 'pyr', 'cell', 'blood'])
    expect(route('store', 'blood', 'liver')).toEqual(['store', 'gly', 'cell', 'blood'])
  })
  it('makes ketones in the liver only and burns them elsewhere only', () => {
    expect(route('fa', 'ket', 'liver')).not.toBeNull()
    expect(route('fa', 'ket', 'muscle')).toBeNull()
    expect(route('ket', 'burnt', 'brain')).toEqual(['ket', 'ac', 'burnt'])
    expect(route('ket', 'burnt', 'liver')).toBeNull()
    expect(route('fa', 'burnt', 'brain')).toBeNull()
  })
  it('gives red blood cells one road, and it ends at lactate', () => {
    expect(route('blood', 'lac', 'red')).toEqual(['blood', 'cell', 'pyr', 'lac'])
    expect(route('blood', 'burnt', 'red')).toBeNull()
  })
  it('says why a road is closed, and only names places that exist', () => {
    for (const r of ROADS) { expect(PLACES[r.from]).toBeDefined(); expect(PLACES[r.to]).toBeDefined() }
    for (const where of ['liver', 'muscle', 'brain', 'red', 'fat'] as const) for (const at of Object.keys(PLACES)) for (const s of signs(at, where)) expect(!s.ok === !!s.why).toBe(true)
  })
  it('can be solved wherever the unit uses it', () => {
    const puzzles = pictures<RoadsSetup>('roads')
    expect(puzzles.length).toBeGreaterThan(7)
    for (const p of puzzles) {
      const way = route(p.from, p.to, p.where)
      expect(way === null, p.goal.text).toBe(!!p.none)
      expect(roadsSolved(p, way ?? [p.from], way === null), p.goal.text).toBe(true)
      expect(roadsSolved(p, [p.from], false), p.goal.text).toBe(false)
    }
  })
})

describe('a rota of fuels', () => {
  it('keeps red blood cells on glucose in every column of the unit', () => {
    const puzzles = pictures<RotaSetup>('rota')
    expect(puzzles).toHaveLength(2)
    for (const p of puzzles) {
      const red = p.rows.find((r) => /Red/.test(r.label))!
      expect(red.right.every((k) => p.kinds[k] === 'glucose')).toBe(true)
      expect(rotaWrong(p, rotaStart(p)).length).toBeGreaterThan(0)
      expect(rotaWrong(p, p.rows.map((r) => r.right))).toHaveLength(0)
    }
  })
})

describe('the plots on the engine', () => {
  it('counts ATP by the kilogram', () => {
    expect(out('coins', { hours: 0 }).kg).toBeCloseTo(360 * ATP_PER_LITRE)
    expect(out('coins', { hours: 2.5, rate: 1.5 }).kg).toBeCloseTo(79.6, 1)
    expect(out('coins', { hours: 2.5, rate: 1.5 }).times).toBeGreaterThan(1100)
  })
  it('makes a reaction a thousand times faster for 18 kJ', () => {
    expect(out('hump', { low: 18 }).faster).toBeGreaterThan(1000)
    expect(out('hump', { low: 36 }).faster / out('hump', { low: 18 }).faster).toBeCloseTo(out('hump', { low: 18 }).faster, 5)
  })
  it('gets little from a vitamin once there is enough', () => {
    expect(out('helper', { dose: 5 }).speed - out('helper', { dose: 1 }).speed).toBeLessThan(10)
    expect(out('helper', { dose: 0.1 }).more).toBeGreaterThan(15)
  })
  it('counts 120 ATP for 18 carbons and 106 for 16, and fewer for each oxygen than sugar', () => {
    expect([fromFat(12), fromFat(14), fromFat(16), fromFat(18), fromFat(20)]).toEqual([78, 92, 106, 120, 134])
    expect(out('chainlen', { n: 18 }).o2).toBe(26)
    expect(out('chainlen', { n: 18 }).per).toBeLessThan(32 / 6)
  })
  it('goes through the three measured points of new glucose', () => {
    for (const [h, v] of NEWLY) expect(newAt(h)).toBeCloseTo(v)
    expect(newAt(32)).toBeCloseTo(80)
  })
  it('makes no fat from sugar until the store is full', () => {
    expect(spill(500, 500)).toBe(0)
    expect(spill(975, 500)).toBeCloseTo(150)
    expect(out('overflow', { extra: 200, days: 1, room: 500 }).full).toBeCloseTo(2.5)
  })
  it('stores fat from the plate, not from the sugar', () => {
    const d = dayOf(440, 70)
    expect(d.made).toBe(0)
    expect(d.burnt).toBeCloseTo(31.1, 1)
    expect(d.bal).toBeCloseTo(38.9, 1)
  })
  it('puts three beers just above the limit after six hours', () => {
    expect(BOTTLE).toBeCloseTo(23.67)
    const six = out('drinks', { bottles: 3, kg: 70, who: 0, hours: 6 })
    expect(six.now).toBeGreaterThan(0.5)
    expect(out('drinks', { bottles: 3, kg: 70, who: 0, hours: 6.5 }).now).toBeLessThan(0.5)
    expect(out('drinks', { bottles: 2, kg: 55, who: 1 }).top).toBeCloseTo(1.43, 2)
  })
  it('lets a harmful glass look healthy when enough sick people have quit', () => {
    expect(out('quitters', { ex: 0, sick: 1.5, truth: 1.05 }).seen).toBeCloseTo(1.05)
    expect(out('quitters', { ex: 40, sick: 1.5, truth: 1.05 }).seen).toBeCloseTo(0.875)
    expect(out('quitters', { ex: 40, sick: 1, truth: 1.05 }).seen).toBeCloseTo(1.05)
    expect(out('quitters', { ex: 22, sick: 1.5, fit: 10, truth: 1.05 }).seen).toBeCloseTo(0.851, 2)
  })
})

describe('the exercises of the unit, worked by hand', () => {
  it('agrees with the engine', () => {
    expect(380 * ATP_PER_LITRE).toBeCloseTo(51.7, 1)
    expect(Math.exp(12 / 2.58)).toBeCloseTo(105, 0)
    expect(5 * 2.5 + 1.5 + 1).toBe(15)
    expect((12 * 10 + 4 * 6) / 4).toBe(36)
    expect((4 * BOTTLE) / (0.7 * 80)).toBeCloseTo(1.69, 2)
    expect((150 * 3 * 0.13 * 0.789) / 36).toBeCloseTo(1.28, 2)
    expect(50 / 1000 / (40 / 800)).toBeCloseTo(1)
  })
})
