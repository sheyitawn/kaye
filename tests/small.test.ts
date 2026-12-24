import { describe, expect, it } from 'vitest'
import { STRUTS, potAt, potGoal, potSolved, socketFits, socketsGoal, socketsSolved, strutsAt, strutsGoal, switchesAt, switchesGoal, switchesSolved, type PotSetup, type SocketsSetup, type SwitchesSetup } from '../src/engine/small'
import { BRITTLE, RED, SMALL_MODELS, boneAt, cIn, dayFrom, ironAfter, noon, pigmentAt, tilt } from '../src/engine/smallPlots'

const out = (model: keyof typeof SMALL_MODELS, input: Record<string, number>) => SMALL_MODELS[model](input).out

describe('switches', () => {
  const p: SwitchesSetup = { switches: [{ label: 'a', on: '', off: '' }, { label: 'b', on: '', off: '', start: false }], lamps: [{ label: 'x', good: ['fine'] }], rows: [{ at: '1.', show: ['fine'], say: '' }, { at: '01', show: ['so so'], say: '' }, { at: '00', show: ['bad'], say: '' }], goal: { text: '', show: ['bad'] } }
  it('takes the first row that fits, and a dot stands for both', () => {
    expect(switchesAt(p, [true, true])?.show).toEqual(['fine']); expect(switchesAt(p, [false, true])?.show).toEqual(['so so'])
    expect(switchesSolved(p, [false, false])).toBe(true); expect(switchesGoal(p)).toBe('open')
  })
  it('rejects a table with holes, and a goal that’s met at the start', () => {
    expect(switchesGoal({ ...p, rows: p.rows.slice(0, 2) })).toBe('impossible')
    expect(switchesGoal({ ...p, goal: { text: '', show: ['fine'] } })).toBe('solved at the start')
    expect(switchesGoal({ ...p, goal: { text: '', show: ['never'] } })).toBe('impossible')
  })
})

describe('sockets', () => {
  const p: SocketsSetup = { tokens: [{ id: 'a', name: 'A', job: '' }, { id: 'b', name: 'B', job: '' }], stations: [{ title: '1', does: '', needs: 'b', why: '' }, { title: '2', does: '', needs: 'b', why: '' }], goal: { text: '' } }
  it('lets one helper serve two stations', () => { expect(socketFits(p, 0, 'b')).toBe(true); expect(socketFits(p, 0, 'a')).toBe(false); expect(socketsSolved(p, ['b', undefined])).toBe(false); expect(socketsSolved(p, ['b', 'b'])).toBe(true); expect(socketsGoal(p)).toBe('open') })
  it('wants a helper for every station', () => expect(socketsGoal({ ...p, tokens: p.tokens.slice(0, 1) })).toBe('impossible'))
})

describe('what gets in from a meal', () => {
  const p: PotSetup = { what: 'iron', share: 0.05, easyShare: 0.25, cap: 0.2, slots: [{ label: 'base', options: [{ t: 'beans', plain: 4, why: '' }] }, { label: 'meat', options: [{ t: 'none', why: '' }, { t: 'beef', plain: 1.2, easy: 0.8, times: 1.5, why: '' }] }, { label: 'drink', options: [{ t: 'water', why: '' }, { t: 'tea', times: 0.2, why: '' }] }], top: 8, goal: { text: '', body: [0.5, 9] } }
  it('adds the milligrams and multiplies the shares', () => {
    expect(potAt(p, [0, 0, 0])).toMatchObject({ plate: 4, body: 0.2 }); expect(potAt(p, [0, 0, 1]).body).toBeCloseTo(0.04, 9)
    expect(potAt(p, [0, 1, 0]).body).toBeCloseTo(5.2 * 0.075 + 0.2, 9); expect(potSolved(p, [0, 1, 0])).toBe(true); expect(potGoal(p)).toBe('open')
  })
  it('leaves the iron from blood alone, and never goes over the cap', () => { expect(potAt(p, [0, 1, 1]).body).toBeCloseTo(5.2 * 0.015 + 0.2, 9); expect(potAt({ ...p, share: 0.3 }, [0, 0, 0]).body).toBeCloseTo(0.8, 9) })
})

describe('struts', () => {
  it('stays the same when as much is filled in as dug out', () => { const s = strutsAt({ dig: 10, fill: 10, years: 40 }); expect(s.out.mass).toBe(100); expect(s.out.gone).toBe(0); expect(s.now).toEqual(STRUTS.map((x) => x.w)) })
  it('loses thin struts first, and more every year', () => {
    const gone = [10, 20, 30, 40].map((years) => strutsAt({ dig: 10, fill: 9, years }).out.gone)
    expect([...gone].sort((a, b) => a - b)).toEqual(gone); expect(gone[3]).toBeGreaterThan(gone[0]); expect(gone[3]).toBeLessThan(STRUTS.length)
    expect(strutsGoal({ sliders: [{ param: 'years', label: '', min: 0, max: 40, step: 5, value: 0 } as never], set: { dig: 10, fill: 9 }, goal: { text: '', out: { gone: [1, 99] } } })).toBe('open')
  })
})

describe('the plots of the unit', () => {
  it('rebuilds the pigment in half an hour, and not without vitamin A', () => { expect(pigmentAt(100, 30)).toBeGreaterThan(94); expect(out('nightsight', { a: 50, min: 45 }).sees).toBe(0); expect(out('nightsight', { a: 100 }).when).toBeCloseTo(9.2, 1); expect(out('nightsight', { a: 60 }).when).toBe(99) })
  it('puts the sun where it stands', () => {
    expect(tilt(172)).toBeCloseTo(23.44, 1); expect(tilt(355)).toBeCloseTo(-23.44, 1); expect(noon(51.5, 355)).toBeCloseTo(15.1, 0)
    expect(out('noonsun', { lat: 6.5 }).months).toBe(0); expect(out('noonsun', { lat: 6.5 }).lowest).toBeGreaterThan(59)
    // Webb and others: none from November to February in Boston, from October to March in Edmonton.
    expect(out('noonsun', { lat: 42.2 }).months).toBeGreaterThan(3); expect(out('noonsun', { lat: 42.2 }).months).toBeLessThan(4.3)
    expect(out('noonsun', { lat: 52 }).months).toBeGreaterThan(5); expect(out('noonsun', { lat: 52 }).months).toBeLessThan(6.2)
    expect(out('noonsun', { lat: 25.2 }).months).toBe(0)
  })
  it('lets in less of a large dose of vitamin C', () => { expect(cIn(200)).toBe(200); expect(cIn(500)).toBeCloseTo(365, 6); expect(cIn(1250)).toBeCloseTo(612.5, 6); expect(cIn(1000)).toBeCloseTo(570, 0); expect(out('cuptake', { dose: 100, times: 3 }).got).toBeCloseTo(300, 6) })
  it('builds bone until 30 and loses it later, faster after menopause', () => {
    const p = { peak: 100, meno: 50, fast: 3, slow: 0.5 }
    expect(boneAt(18, p)).toBeCloseTo(90, 6); expect(boneAt(30, p)).toBeCloseTo(100, 6); expect(boneAt(55, p) / boneAt(50, p)).toBeCloseTo(0.985 ** 10, 6)
    expect(boneAt(80, { ...p, meno: 0 })).toBeGreaterThan(boneAt(80, p)); expect(out('bonelife', { peak: 90 }).cross).toBeLessThan(out('bonelife', { peak: 110 }).cross); expect(out('bonelife', { meno: 0 }).now).toBeGreaterThan(BRITTLE)
  })
  it('empties the iron store before the blood gets thinner', () => {
    const p = { store: 300, in: 1, out: 2 }
    expect(ironAfter(5, p)).toMatchObject({ store: 148, hb: RED.hb }); expect(ironAfter(20, p).store).toBe(0); expect(ironAfter(20, p).hb).toBeLessThan(RED.line)
    expect(out('ironbank', { ...p }).empty).toBeCloseTo(9.87, 1)
  })
  it('counts what added vitamins bring', () => { expect(dayFrom({ grams: 4, level: 60, left: 100, done: 100 }).eater).toBe(240); expect(dayFrom({ grams: 12, level: 3.1, left: 100, done: 74 }).mean).toBeCloseTo(27.5, 1); expect(out('fortify', { grams: 4, level: 60, need: 150 }).share).toBeCloseTo(160, 6) })
})
