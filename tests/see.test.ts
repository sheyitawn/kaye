import { describe, expect, it } from 'vitest'
import { bottleBox, bottleIn, boxesAt, cellsAt, farAt, iou, kernelGoal, kernelMatch, layersAt, lookAt, nmsAt, outSize, PHOTOS, poolAt, rankedAt, sightAt, slide, type Box } from '../src/engine/see'
import { attendAt, augmentGoal, badgeAt, bestRoute, fitTogether, flatQ, guessClean, LEARNER, maskAt, noiseAt, shapesAt, squeezeAt, stillThere, trip } from '../src/engine/seeMore'
import { seeded } from '../src/engine/filters'

describe('windows and layers', () => {
  it('gives maps of the sizes PyTorch gives', () => { expect(outSize(224, 7, 2, 3)).toBe(112); expect(outSize(12, 3)).toBe(10); expect(outSize(12, 3, 1, 0, 2)).toBe(8); expect(outSize(32, 3, 2, 1)).toBe(16) })
  it('an upright-edge window answers to a post and not to waves', () => {
    const k = [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], top = (i: number) => Math.max(...slide(PHOTOS[i].at, k).flat().map(Math.abs))
    expect(top(0)).toBe(3); expect(top(1)).toBe(0)
  })
  it('puzzles to rebuild a window can be solved by finding it', () => {
    const p = { photo: 3, kernel: [0, 0, 0, 0, 0, 0, 0, 0, 0], edit: true, find: [-1, -1, -1, 0, 0, 0, 1, 1, 1], goal: { text: '' } }
    expect(kernelGoal(p)).toBe('open'); expect(kernelMatch(p, p.find, {})).toBe(100)
  })
  it('the strongest number survives a small shift', () => {
    const map = [[0, 0, 0, 0], [0, 9, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], o = poolAt({ map }, { shift: 0 }).out
    expect(o.after).toBe(100); expect(poolAt({ map: [[9, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] }, { shift: 1 }).out.after).toBe(100)
    expect(poolAt({ map }, { shift: 1 }).out.after).toBe(50)
  })
  it('counts like the book: 15,200 weights, 225 million multiplications, 12 MB', () => { const o = layersAt({ input: [3, 100, 150], pieces: [{ kind: 'conv', k: 5, s: 1, c: 200 }] }, [0]).out; expect(o.weights).toBe(15200); expect(o.mults).toBe(225); expect(o.memory).toBe(12) })
  it('a split layer needs far fewer weights, and stops where nothing fits any more', () => {
    const p = { input: [64, 32, 32] as [number, number, number], pieces: [{ kind: 'conv', k: 3, s: 1, c: 128 }, { kind: 'sep', k: 3, s: 1, c: 128 }, { kind: 'gap' }] as never }
    expect(layersAt(p, [0]).out.weights).toBe(73856); expect(layersAt(p, [1]).out.weights).toBe(640 + 8320); expect(layersAt(p, [2, 0]).ok).toBe(false)
  })
  it('two small windows see as much as one large one, for less; holes that double see further', () => { expect(sightAt({}, { layers: 2, k: 3 }).out.sees).toBe(5); expect(sightAt({}, { layers: 1, k: 5 }).out.sees).toBe(5); expect(sightAt({}, { layers: 3, k: 3, gap: 1 }).out.sees).toBe(15) })
})

describe('boxes', () => {
  it('draws the bottle so that it fills its box', () => {
    const t: Box = [3, 1.5, 7, 5], b = bottleIn(t, 50), q = bottleBox(b.x, b.y, b.h, 50)
    expect(q[0]).toBeGreaterThanOrEqual(3 - 1e-9); expect(q[1]).toBeGreaterThanOrEqual(1.5 - 1e-9); expect(q[2]).toBeLessThanOrEqual(7 + 1e-9); expect(q[3]).toBeLessThanOrEqual(5 + 1e-9)
    expect(iou(t, q).iou).toBeGreaterThan(0.95)
  })
  it('measures overlap', () => { expect(iou([0, 0, 4, 4], [2, 0, 6, 4]).iou).toBeCloseTo(1 / 3); expect(iou([0, 0, 2, 2], [4, 0, 6, 2])).toMatchObject({ iou: 0 }); expect(iou([0, 0, 2, 2], [4, 0, 6, 2]).giou).toBeCloseTo(-1 / 3); expect(boxesAt({ truth: [1, 1, 3, 3] }, [1, 1, 3, 3]).out.iou).toBe(1) })
  it('keeps the surest of the boxes that agree', () => {
    const b = (x: number): Box => [x, 0, x + 2, 2], p = { things: [b(0), b(5)], guesses: [{ box: b(0), score: 0.9, of: 0 }, { box: b(0.2), score: 0.8, of: 0 }, { box: b(5), score: 0.7, of: 1 }, { box: b(8), score: 0.2, of: -1 }] }
    expect(nmsAt(p, { score: 0, same: 1 }).out).toMatchObject({ double: 1, wrong: 1, lost: 0 }); expect(nmsAt(p, { score: 0.5, same: 0.5 }).out).toMatchObject({ kept: 2, double: 0, wrong: 0, lost: 0 })
  })
  it('works out average precision by hand', () => {
    const o = rankedAt({ things: 2, list: [{ score: 0.9, fit: 0.8 }, { score: 0.8, fit: 0 }, { score: 0.7, fit: 0.6 }] }, { bar: 0.75 }).out
    expect(o).toMatchObject({ precision: 50, recall: 50 }); expect(o.ap).toBeCloseTo((100 * (6 + (5 * 2) / 3)) / 11)
  })
  it('two bottles in one cell can’t both be told', () => { const things: [number, number, number, number][] = [[4.6, 4.6, 1, 1], [4.9, 4.9, 1, 1]]; expect(cellsAt({ things }, { grid: 7 }).out.clash).toBe(1); expect(cellsAt({ things }, { grid: 7, boxes: 2 }).out.clash).toBe(0) })
  it('a bottle twice as far is half as tall, and slices bring the dots back', () => { const px = (s: object) => farAt({}, s as Record<string, number>).out.px; expect(px({ dist: 20 })).toBeCloseTo(px({ dist: 10 }) / 2); expect(px({ tiles: 3 })).toBeCloseTo(farAt({}, {}).out.raw) })
  it('turns a dot into the right place on calm water, and into a wrong one when the bow nods', () => { const o = lookAt({}, { dist: 12, side: 3 }).out; expect(o.dist).toBeCloseTo(12); expect(o.bearing).toBeCloseTo(o.truth); expect(lookAt({}, { dist: 12, nod: 1 }).out.dist).toBeLessThan(11) })
})

describe('films, masks and noise', () => {
  const things = [{ x: 5, y: 20, vx: 1.5, vy: 0.1 }, { x: 90, y: 26, vx: -1.6, vy: -0.1 }, { x: 40, y: 45, vx: 0.6, vy: 0, gone: [15, 24] as [number, number] }]
  it('keeps the numbers apart if it knows the speeds and waits long enough', () => { expect(badgeAt({ things, frames: 45 }, { speed: 1, keep: 12 }).out).toMatchObject({ ids: 3, changes: 0, mixed: 0 }); expect(badgeAt({ things, frames: 45 }, { speed: 0 }).out.changes).toBeGreaterThan(0) })
  it('finer maps draw better shapes', () => { const iou2 = (s: object) => maskAt({}, s as Record<string, number>).out.bottle; expect(iou2({ step: 0 })).toBe(100); expect(iou2({ step: 4 })).toBeLessThan(iou2({ step: 2 })); expect(iou2({ step: 3, help: 1 })).toBeGreaterThan(iou2({ step: 3 })) })
  it('listens to whoever points the same way', () => { const p = { tokens: [{ name: 'a', key: [2, 0] as [number, number], value: 10 }, { name: 'b', key: [0, 2] as [number, number], value: 20 }] }, o = attendAt(p, {}, [3, 0]).out; expect(o.w0 + o.w1).toBeCloseTo(100); expect(o.w0).toBeGreaterThan(95); expect(o.answer).toBeCloseTo(10, 0) })
  it('the picture is all there at the start and gone at the end', () => { expect(stillThere(0)).toBeCloseTo(1); expect(stillThere(1)).toBeCloseTo(0); expect(guessClean(noiseAt({ of: 2 }, { part: 30 }).x, 0.3).w[2]).toBeGreaterThan(0.99) })
  it('out of pure noise comes one of the pictures it knows, not always the same', () => { const which = [1, 2, 3, 4, 5, 6].map((seed) => { const w = noiseAt({}, { seed, part: 100 }).w; expect(Math.max(...w)).toBeGreaterThan(0.99); return w.indexOf(Math.max(...w)) }); expect(new Set(which).size).toBeGreaterThan(2) })
  it('rebuilds what it knows better than what it has never seen', () => { const o = squeezeAt({}, { k: 8 }, 0).out; expect(o.error).toBeLessThan(squeezeAt({}, { k: 8 }, 3).out.error / 3); expect(squeezeAt({}, { k: 8 }, 0).out.usual).toBeLessThan(squeezeAt({}, { k: 2 }, 0).out.usual) })
  it('learns the way round the nets by trying', () => { const p = { map: ['S....', '.#.N.', '.#.N.', '...NG'] }, dice = seeded(1); let q = flatQ(p); expect(bestRoute(p, q).steps).toBe(99); for (let i = 0; i < 200; i++) q = trip(p, q, LEARNER, dice).q; expect(bestRoute(p, q).steps).toBe(7) })
  it('knows which shapes go together', () => { expect(fitTogether([3, 1], [4])).toEqual([3, 4]); expect(fitTogether([2, 3], [2])).toBeNull(); expect(shapesAt({ a: [10, 56, 32], b: [32, 14], op: '@' }, {}).made).toEqual([10, 56, 14]); expect(shapesAt({ a: [2, 3], b: [2, 3], op: '@' }, {}).made).toBeNull() })
  it('a list of changes starts unsolved', () => { expect(augmentGoal({ changes: [{ kind: 'mirror', name: 'a', ok: true, why: '' }], goal: { text: '' } })).toBe('open') })
})
