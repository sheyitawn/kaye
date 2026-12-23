import { describe, expect, it } from 'vitest'
import { cutSets, envelopeAt, fails, LOGS, logbookGoal, modesGoal, modesNext, narrowAt, narrowGoal, programsAt, programsGoal, programsSolved, qosAt, RISKS, riskAt, spottedAt, stopperAt, topChance, watchdogAt, type Fault, type ModesSetup, type ProgramsSetup } from '../src/engine/trust'
import { drillAt, gazeAt, guardianAt } from '../src/engine/drill'
import { MODELS } from '../src/engine/plotModels'

describe('being seen', () => {
  it('a low hull hides behind the waves, a mast doesn’t', () => { expect(spottedAt({}, { w: 0.9 }).out.seen).toBeLessThan(45); expect(spottedAt({}, { w: 0.9, h: 2 }).out.seen).toBe(100) })
  it('one minute of arc is about 3 cm at 100 m', () => expect(spottedAt({}, { d: 100, h: 0.0291 }).out.arc).toBeCloseTo(1, 2))
})
describe('modes', () => {
  const p: ModesSetup = { modes: [{ id: 'hand', label: 'By hand', x: 0, y: 0 }, { id: 'auto', label: 'Auto', x: 9, y: 0 }, { id: 'stop', label: 'Stop', x: 9, y: 9 }], events: [{ id: 'go', label: 'go' }, { id: 'stop', label: 'stop' }], moves: [{ from: 'hand', on: 'go', to: 'auto' }, { from: '*', on: 'stop', to: 'stop' }], start: 'hand', goal: { text: '', end: 'stop', visit: ['auto'], most: 2 } }
  it('go only where a rule leads', () => { expect(modesNext(p, 'hand', 'go')).toBe('auto'); expect(modesNext(p, 'stop', 'go')).toBe('stop'); expect(modesNext(p, 'auto', 'stop')).toBe('stop') })
  it('puzzles can be solved, or not, within so many events', () => { expect(modesGoal(p)).toBe('open'); expect(modesGoal({ ...p, goal: { ...p.goal!, most: 1 } })).toBe('impossible') })
})
describe('programs', () => {
  const p: ProgramsSetup = { nodes: [{ id: 'gps', label: 'GPS', x: 0, y: 0 }, { id: 'odo', label: 'log', x: 0, y: 0 }, { id: 'filter', label: 'filter', x: 0, y: 0, needs: [['fix', 'speed']] }, { id: 'motor', label: 'motor', x: 0, y: 0, needs: [['pose']] }], topics: [{ name: 'fix', from: ['gps'], to: ['filter'] }, { name: 'speed', from: ['odo'], to: ['filter'] }, { name: 'pose', from: ['filter'], to: ['motor'] }], goal: { text: '', quiet: ['motor'], alive: ['gps'], most: 1 } }
  it('one of two sources is enough; without both everybody behind them starves', () => { expect(programsAt(p, ['gps']).starved).toEqual([]); expect(programsAt(p, ['gps', 'odo']).starved.sort()).toEqual(['filter', 'motor']) })
  it('switching a program off doesn’t count as starving it', () => { expect(programsSolved(p, ['motor'])).toBe(false); expect(programsSolved(p, ['filter'])).toBe(true); expect(programsGoal({ ...p, goal: { ...p.goal!, alive: ['filter'] } })).toBe('impossible') })
  it('knows what can’t be done', () => { expect(programsGoal(p)).toBe('open'); expect(programsGoal({ ...p, goal: { ...p.goal!, quiet: ['motor'], alive: ['motor'] } })).toBe('impossible') })
})
describe('two ends of a topic', () => {
  it('follows the compatibility tables of ROS 2', () => {
    expect(qosAt({}, { pr: 0, sr: 1 }).out.ok).toBe(0); expect(qosAt({}, { pr: 1, sr: 0 }).out.ok).toBe(1)
    expect(qosAt({}, { pd: 0, sd: 1 }).out.ok).toBe(0); expect(qosAt({}, { pd: 1, sd: 0 }).out.ok).toBe(1)
    expect(qosAt({}, { pt: 0, st: 1 }).out.ok).toBe(0); expect(qosAt({}, { pt: 2, st: 1 }).out.ok).toBe(1)
  })
  it('reliable brings everything, best effort loses some; a latecomer gets the last ones only if they are kept', () => {
    expect(qosAt({}, { pr: 1, sr: 1 }).out.share).toBe(100); expect(qosAt({}, { pr: 0, sr: 0 }).out.share).toBeLessThan(90)
    expect(qosAt({}, { pd: 1, sd: 1, late: 10, depth: 1 }).out.old).toBe(1); expect(qosAt({}, { pd: 1, sd: 0, late: 10 }).out.old).toBe(0)
  })
})
describe('watchdog', () => {
  it('patience costs way, impatience costs false alarms', () => { const a = watchdogAt({}, { wait: 0.6 }).out, b = watchdogAt({}, { wait: 2 }).out; expect(a.hour).toBeGreaterThan(100 * b.hour); expect(b.way).toBe(3) })
})
describe('fault trees', () => {
  const t: Fault = { gate: 'or', name: 'top', kids: [{ id: 'a', name: 'a', p: 0.1 }, { gate: 'and', name: 'both', kids: [{ id: 'b', name: 'b', p: 0.2 }, { gate: 'or', name: 'x', kids: [{ id: 'c', name: 'c', p: 0.3 }, { id: 'a', name: 'a', p: 0.1 }] }] }] }
  it('finds the smallest sets, and drops those that hold a smaller one', () => expect(cutSets(t).map((s) => s.join('')).sort()).toEqual(['a', 'bc']))
  it('adds up the chances exactly', () => { expect(fails(t, ['b', 'c'])).toBe(true); expect(topChance(t)).toBeCloseTo(0.1 + 0.9 * 0.2 * 0.3, 12) })
})
describe('risk, envelope, stop button, thin link, logs', () => {
  it('each table is one step milder than the one before', () => { for (let e = 0; e < 2; e++) for (let i = 0; i < 5; i++) expect(RISKS[e][i]).toEqual(RISKS[e + 1][i + 1]); expect(riskAt({}, { often: 2, bad: 4, how: 5 }).out.risk).toBe(1); expect(riskAt({}, { often: 0, bad: 4, how: 4 }).out.risk).toBe(0) })
  it('one part out of its weather is not yet a boat out of hers', () => { const s = (w: number, v: number, b = 0) => envelopeAt({}, { wind: w, sight: v, broken: b }).out.state; expect(s(4, 400)).toBe(0); expect(s(8, 400)).toBe(1); expect(s(4, 100)).toBe(1); expect(s(8, 400, 3)).toBe(2); expect(s(10, 400)).toBe(2); expect(s(13, 400)).toBe(3); expect(s(4, 400, 1)).toBe(3) })
  it('only the relay that is held closed survives every fault', () => { for (const f of ['hang', 'gone', 'cut']) expect(stopperAt({}, { how: 2, press: 1, [f]: 1 }).out.run).toBe(0); expect(stopperAt({}, { how: 0, press: 1, hang: 1 }).out.run).toBe(1); expect(stopperAt({}, { how: 1, press: 1, cut: 1 }).out.run).toBe(1); expect(stopperAt({}, { how: 1, press: 1, hang: 1 }).out.run).toBe(0); expect(stopperAt({}, { how: 2, gone: 1 }).out.run).toBe(0) })
  it('with ranks the small important thing gets through', () => { const p = { streams: [{ name: 'video', need: 2000 }, { name: 'stop', need: 1 }], sliders: [{ param: 'link', min: 10, max: 10, step: 1, value: 10 }], goal: { text: '', out: { s1: [100, 100] as [number, number] } } }; expect(narrowAt(p, [0, 1], { link: 10 }).out.s1).toBe(0); expect(narrowAt(p, [1, 0], { link: 10 }).out.s1).toBe(100); expect(narrowAt(p, [1, 0], { link: 10, rank: 0 }).out.s1).toBeLessThan(1); expect(narrowGoal(p)).toBe('open') })
  it('in every log the first fault shows before the others', () => { for (const [i, l] of LOGS.entries()) { expect(logbookGoal({ scene: i, goal: { text: '' } })).toBe('open'); const jump = Math.abs(l.lines[l.first][l.at + 3] - l.lines[l.first][l.at - 1]) / (l.range[l.first][1] - l.range[l.first][0]); expect(jump).toBeGreaterThan(0.25) } })
})
describe('the drill', () => {
  const end = (fault: number, react: number, when = 45, late = 3) => drillAt({}, { fault, react, when, late }).out.end
  it('with nothing broken she gets home and leaves the canoe room', () => { const o = drillAt({}, { fault: 0 }).out; expect(o.end).toBe(3); expect(o.canoe).toBeGreaterThan(8) })
  it('stopping the motors is no cure: the current takes her onto the rocks', () => { for (let f = 1; f < 8; f++) expect(end(f, 1)).toBe(-1) })
  it('every fault wants an answer of its own', () => { expect(end(1, 5)).toBe(3); expect(end(1, 4)).toBe(-1); expect(end(2, 4)).toBe(3); expect(end(2, 5)).toBeLessThan(2); expect(end(3, 3)).toBe(2); expect(end(3, 4)).toBe(-1); expect(end(4, 0)).toBe(-2); expect(end(4, 4)).toBe(3); expect(end(6, 0)).toBe(0); expect(end(6, 4)).toBe(3); expect(end(7, 3)).toBe(2); expect(end(7, 4)).toBe(-1) })
  it('in deep water close to the rocks nothing helps against a dead motor', () => { for (let r = 0; r < 6; r++) expect(end(3, r, 60)).toBe(-1) })
})
describe('the guard and the camera', () => {
  it('without the guard she drives among the swimmers, with enough foresight never', () => { expect(guardianAt({}, { on: 0 }).out.into).toBeGreaterThan(10); expect(guardianAt({}, { look: 0 }).out.into).toBeGreaterThan(0); for (const look of [2, 3, 4, 6, 8, 10]) for (const tell of [0, 1]) expect(guardianAt({}, { look, tell }).out.into).toBe(0) })
  it('a planner that hears what was refused fights less', () => expect(guardianAt({}, { tell: 1 }).out.takes).toBeLessThan(guardianAt({}, { tell: 0 }).out.takes))
  it('a camera that only follows what moves forgets the rest', () => { expect(gazeAt({}, { how: 2 }).out.doubt).toBeGreaterThan(60); expect(gazeAt({}, { how: 4 }).out.doubt).toBeLessThan(25); expect(gazeAt({}, { how: 4 }).out.ferry).toBeGreaterThan(gazeAt({}, { how: 0 }).out.ferry) })
})
describe('plots', () => {
  const o = (m: keyof typeof MODELS, s = {}) => MODELS[m](s).out
  it('looking up every 25 minutes catches a five-minute danger one time in five', () => expect(o('glances').seen).toBeCloseTo(20))
  it('one person, four boats, a tenth of the time each: two at once in 5.23%', () => expect(o('onewatch').clash).toBeCloseTo(5.23, 2))
  it('two integrators for one speed end up apart, one that is shared doesn’t', () => { expect(o('tugofwar', { one: 0 }).apart).toBeGreaterThan(5); expect(o('tugofwar', { one: 1 }).apart).toBeLessThan(0.01); expect(o('tugofwar', { one: 0 }).both).toBeCloseTo(37.5, 1) })
  it('the relative gain says who should steer what', () => { expect(o('pairing', { a: 0.4, b: 0.4 }).lam).toBeCloseTo(1 / 0.84); expect(o('pairing', { a: 1, b: -1 }).lam).toBeCloseTo(0.5); expect(o('pairing', { a: 1.6, b: 1.6, cross: 1 }).late).toBeLessThan(10); expect(o('pairing', { a: 1.6, b: 1.6, cross: 0 }).late).toBe(9999) })
  it('only the smallest keeps every limit', () => { expect(o('smallest', { how: 0 }).over).toBeCloseTo(0); expect(o('smallest', { how: 1 }).over).toBeGreaterThan(0.5); expect(o('smallest', { how: 2 }).over).toBeGreaterThan(0.5) })
  it('the middle one shrugs off one liar, but not twins', () => { for (const kind of [0, 1, 2]) { expect(o('trio', { how: 2, kind }).bad).toBeLessThan(0.4); expect(o('trio', { how: 2, kind, twin: 1 }).bad).toBeGreaterThan(1.4) } })
  it('two out of three: 10% becomes 2.8%', () => expect(o('outvoted').wrong).toBeCloseTo(2.8))
  it('five percent shared causes make two parts six times worse', () => expect(o('bothfail').times).toBeCloseTo(5.9, 1))
  it('turns round while there is enough for the way back', () => { expect(o('homeward', { stream: 0 }).turn).toBeCloseTo(73.85, 1); expect(o('homeward', { stream: 0.3 }).turn).toBeCloseTo(59.08, 1) })
  it('the MIT rule finds the gain, and goes wild if it hurries', () => { expect(Math.abs(o('mitrule', { gamma: 0.1 }).gain - 2)).toBeLessThan(0.15); expect(o('mitrule', { gamma: 8 }).big).toBeGreaterThan(4) })
  it('forgetting finds the change faster, but shakes more', () => { const a = o('learnon', { keep: 0.8 }), b = o('learnon', { keep: 0.98 }); expect(a.there).toBeLessThan(b.there); expect(a.shaky).toBeGreaterThan(b.shaky) })
  it('without shaking the push two numbers can’t be told apart', () => { expect(o('shaken', { how: 0 }).off).toBeGreaterThan(0.1); expect(o('shaken', { how: 2 }).off).toBeLessThan(0.02); expect(o('shaken', { how: 1 }).off).toBeGreaterThan(0.1) })
  it('knowing the lag in advance allows more gain without swinging', () => { expect(o('smith', { pred: 0, kp: 1.5, lag: 1.5 }).over).toBeGreaterThan(30); expect(o('smith', { pred: 1, kp: 1.5, lag: 1.5 }).over).toBeLessThan(5); expect(o('smith', { pred: 1, kp: 3, lag: 1.5, guess: 0.5 }).over).toBeGreaterThan(30) })
  it('small swings find the speed that needs the least per metre, but not if they are too small', () => { const a = o('seeker', { amp: 0.1, period: 40, gain: 4, stream: 0.3 }), b = o('seeker', { amp: 0.02, period: 40, gain: 1, stream: 0.3 }); expect(a.there).toBeLessThan(60); expect(Math.abs(a.end - a.best)).toBeLessThan(0.12); expect(b.there).toBeGreaterThan(600) })
  it('two senses pull at each other only while they are close', () => { expect(o('onecause', { gap: 5 }).one).toBeGreaterThan(75); expect(o('onecause', { gap: 40 }).one).toBeLessThan(1); expect(o('onecause', { gap: 15 }).pull).toBeGreaterThan(o('onecause', { gap: 25 }).pull) })
})
