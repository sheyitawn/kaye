import { describe, expect, it } from 'vitest'
import { ahead, blendRun, blobOf, corrected, covOf, cycleStart, cycleStep, follow, hallGoal, hallWalk, hear, linkOf, meld, product, refitAll, rolled, seeded, track, type Cov, type HallSetup, type TrackSetup } from '../src/engine/filters'
import { FILTER_MODELS } from '../src/engine/filterPlots'

const bellAt = (m: number, v: number) => (x: number) => Math.exp(-((x - m) ** 2) / (2 * v))

describe('two bells', () => {
  it('multiplied strip by strip give the centre and variance of the formula', () => {
    const [f, g] = [bellAt(12, 9), bellAt(18, 4)]
    let [a, b, c] = [0, 0, 0]
    for (let x = -20; x < 50; x += 0.01) { const w = f(x) * g(x); a += w; b += w * x; c += w * x * x }
    const p = product(12, 9, 18, 4)
    expect(p.m).toBeCloseTo(b / a, 6)
    expect(p.v).toBeCloseTo(c / a - (b / a) ** 2, 6)
    expect(p.v).toBeLessThan(4)
  })
  it('do not care which comes first, and the gain says how far the centre moves', () => {
    const p = product(3, 5, 10, 2), q = product(10, 2, 3, 5)
    expect(p.m).toBeCloseTo(q.m, 12)
    expect(3 + p.trust * 7).toBeCloseTo(p.m, 12)
  })
})

describe('a filter that follows', () => {
  const base: TrackSetup = { course: 'steady', set: { start: 5, speed: 2, noise: 3, g: 1 }, n: 60, seed: 4, filter: 'gh' }
  it('believes every reading with g = 1, and none with g = 0', () => {
    const t = track(base, {})
    t.x.forEach((v, k) => expect(v).toBeCloseTo(t.z[k], 9))
    const blind = track(base, { g: 0, v0: 2 })
    expect(blind.error).toBeCloseTo(0, 9)
  })
  it('with h learns the speed without noise', () => {
    const t = track({ ...base, n: 300, set: { start: 5, speed: 2, noise: 0, g: 0.4, h: 0.1 } }, {})
    expect(t.x.at(-1)!).toBeCloseTo(t.truth.at(-1)!, 6)
  })
  it('lags by accel / h when the thing speeds up', () => {
    const t = track({ course: 'faster', set: { start: 0, speed: 0, accel: 0.5, noise: 0, g: 0.5, h: 0.1 }, n: 400, seed: 1, filter: 'gh' }, {})
    // Guess is behind by a / h, the answer by (1 − g) of that.
    expect(t.surprise.at(-1)!).toBeCloseTo(5, 3)
    expect(t.lag).toBeCloseTo(2.5, 3)
  })
  it('Kalman without steps is the average of all readings and the first belief', () => {
    const t = track({ course: 'still', set: { start: 20, x0: 14, noise: 3, P0: 16, Q: 0, R: 9 }, n: 25, seed: 3, filter: 'kalman' }, {})
    const w = 1 / 16 + 25 / 9
    expect(t.x.at(-1)!).toBeCloseTo((14 / 16 + t.z.reduce((a, b) => a + b, 0) / 9) / w, 9)
    expect(t.P.at(-1)!).toBeCloseTo(1 / w, 9)
  })
  it('knows how wrong it is when Q and R are right', () => {
    let [inside, off, claimed] = [0, 0, 0]
    for (let seed = 1; seed <= 200; seed++) {
      const t = track({ course: 'still', set: { start: 0, noise: 2, P0: 0.0001, Q: 0, R: 4 }, n: 100, seed, filter: 'kalman', from: 20 }, {})
      inside += t.inside / 200; off += t.error ** 2 / 200; claimed += t.P.at(-1)! / 200
    }
    expect(inside).toBeGreaterThan(94)
    expect(inside).toBeLessThan(97)
    expect(off).toBeLessThan(2 * claimed)
  })
  it('your own shares give the same as a fixed g', () => {
    const p = { course: 'steady' as const, set: { start: 0, speed: 3, v0: 3, noise: 2 }, n: 10, seed: 6, goal: { text: '', better: 0.8 } }
    const mine = blendRun(p, Array(10).fill(0.3))
    const t = track({ ...p, goal: undefined, filter: 'gh' }, { g: 0.3, h: 0 })
    expect(mine.x.at(-1)!).toBeCloseTo(t.x.at(-1)!, 9)
  })
})

describe('a belief over places', () => {
  const hall: HallSetup = { map: '100100', hit: 0.9, wrong: 0.2, step: [0.1, 0.8, 0.1], ring: true, mode: 'free' }
  it('agrees with counting every way it could have gone', () => {
    // Every start, every pair of steps, weighted with how well it explains door, step, wall, step, door.
    const end = Array(6).fill(0)
    for (let s = 0; s < 6; s++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const at = [s, (s + i) % 6, (s + i + j) % 6].map((k) => (hall.map[k] === '1' ? 0.9 : 0.2))
      end[(s + i + j) % 6] += hall.step![i] * hall.step![j] * at[0] * (1 - at[1]) * at[2]
    }
    const all = end.reduce((a, b) => a + b, 0)
    follow(hall, hall.map, 'd>w>d')!.forEach((v, i) => expect(v).toBeCloseTo(end[i] / all, 12))
  })
  it('steps lose nothing, and even out in the long run', () => {
    let b = [1, 0, 0, 0, 0, 0]
    for (let k = 0; k < 400; k++) b = rolled(hall, b)
    b.forEach((v) => expect(v).toBeCloseTo(1 / 6, 9))
    expect(rolled({ step: [0.1, 0.8, 0.1] }, [0, 0, 0, 0, 0, 1])[5]).toBeCloseTo(1, 12)
  })
  it('a perfect sensor can say something impossible', () => {
    expect(hear({ hit: 1, wrong: 0 }, '000', [1 / 3, 1 / 3, 1 / 3], 'd')).toBeNull()
  })
  it('a hidden robot is found again and again', () => {
    const live: HallSetup = { ...hall, map: '1100010010', mode: 'live', at: 3, goal: { text: '', peak: 0.7 } }
    expect(hallGoal(live)).toBe('open')
    expect(hallWalk(live, 2)).toBeLessThan(160)
  })
})

describe('one bell, one press at a time', () => {
  it('adds variances when it rolls and shrinks when it reads', () => {
    const p = { x: 0, P: 4, u: 5, Q: 1, R: 5, truth: 1, off: [2] }
    const a = cycleStep(p, cycleStart(p), 'roll')
    expect([a.x, a.P, a.truth]).toEqual([5, 5, 6])
    const b = cycleStep(p, a, 'read')
    expect(b.x).toBeCloseTo(6.5, 12)
    expect(b.P).toBeCloseTo(2.5, 12)
  })
  it('settles where the live plot says', () => {
    const { out } = FILTER_MODELS.sawtooth({ P0: 50, Q: 2, R: 12, n: 200 })
    expect(out.after).toBeCloseTo(out.low, 9)
    expect(FILTER_MODELS.settled({ ratio: 2 / 12, R: 12 }).out.after).toBeCloseTo(out.after, 9)
  })
})

describe('two numbers at once', () => {
  const mul = (a: number[][], b: number[][]) => a.map((r) => b[0].map((_, j) => r.reduce((t, v, k) => t + v * b[k][j], 0)))
  const flip = (a: number[][]) => a[0].map((_, j) => a.map((r) => r[j]))
  const full = ([a, b, d]: Cov) => [[a, b], [b, d]]
  it('moves like F P Fᵀ + G q Gᵀ', () => {
    const dt = 0.5, F = [[1, dt], [0, 1]], G = [[(dt * dt) / 2], [dt]]
    const P: Cov = [4, 0.6, 1]
    const M = mul(mul(F, full(P)), flip(F)), N = mul(G, flip(G))
    const got = ahead([1, 2], P, dt, 3)
    expect(got.x).toEqual([2, 2])
    ;[M[0][0] + 9 * N[0][0], M[0][1] + 9 * N[0][1], M[1][1] + 9 * N[1][1]].forEach((v, i) => expect(got.P[i]).toBeCloseTo(v, 12))
  })
  it('a reading of the place gives what the bell in the plane gives', () => {
    // Weigh a fine grid of (place, speed) with the reading, and measure the cloud again.
    const P: Cov = [4, 1.5, 1], z = 3, r = 1.2
    const det = P[0] * P[2] - P[1] ** 2
    let [w, a, b, aa, ab, bb] = [0, 0, 0, 0, 0, 0]
    for (let x = -14; x <= 14; x += 0.1) for (let v = -8; v <= 8; v += 0.1) {
      const k = Math.exp(-(P[2] * x * x - 2 * P[1] * x * v + P[0] * v * v) / (2 * det) - (z - x) ** 2 / (2 * r * r))
      w += k; a += k * x; b += k * v; aa += k * x * x; ab += k * x * v; bb += k * v * v
    }
    const got = corrected([0, 0], P, z, r)
    expect(got.x[0]).toBeCloseTo(a / w, 6)
    expect(got.x[1]).toBeCloseTo(b / w, 6)
    ;[aa / w - (a / w) ** 2, ab / w - (a * b) / w ** 2, bb / w - (b / w) ** 2].forEach((v, i) => expect(got.P[i]).toBeCloseTo(v, 6))
  })
  it('without a link a reading of the place says nothing about the speed', () => {
    expect(corrected([0, 5], [4, 0, 1], 3, 1).x[1]).toBe(5)
    expect(linkOf([4, 0, 1])).toBe(0)
  })
  it('two clouds melt into what a fine grid says', () => {
    const p = { at: [1, 0] as [number, number], long: 4, short: 1, turn: 30 }, q = { at: [-1, 2] as [number, number], long: 3, short: 1.5, turn: 110 }
    const pull = (o: typeof p) => { const [a, b, d] = covOf(o), det = a * d - b * b; return (x: number, y: number) => (d * (x - o.at[0]) ** 2 - 2 * b * (x - o.at[0]) * (y - o.at[1]) + a * (y - o.at[1]) ** 2) / det }
    const [f, g] = [pull(p), pull(q)]
    let [w, a, b, aa] = [0, 0, 0, 0]
    for (let x = -12; x <= 12; x += 0.1) for (let y = -12; y <= 12; y += 0.1) { const k = Math.exp(-(f(x, y) + g(x, y)) / 2); w += k; a += k * x; b += k * y; aa += k * x * x }
    const { blob, P } = meld(p, q)
    expect(blob.at[0]).toBeCloseTo(a / w, 6)
    expect(blob.at[1]).toBeCloseTo(b / w, 6)
    expect(P[0]).toBeCloseTo(aa / w - (a / w) ** 2, 6)
  })
  it('ellipse and covariance are two ways to say the same', () => {
    const b = blobOf([0, 0], covOf({ long: 5, short: 2, turn: 25 }))
    expect([b.long, b.short, b.turn].map((v) => Math.round(v * 1e9) / 1e9)).toEqual([5, 2, 25])
  })
})

describe('is the filter honest?', () => {
  const at = (set: Record<string, number>) => FILTER_MODELS.honesty(set).out
  it('claims exactly what is true when it was told the truth', () => {
    const o = at({ Q: 2, R: 12, q: 2, r: 12 })
    expect(o.said).toBeCloseTo(2, 9)
    expect(o.real).toBeCloseTo(2, 9)
    expect(o.inside).toBeCloseTo(95, 1)
  })
  it('works out the real error like ten thousand steps of a wrongly tuned filter do', () => {
    const r = seeded(11), n = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r())
    const o = at({ Q: 2, R: 3, q: 2, r: 12 })
    let [e, s, c, k] = [0, 0, 0, 0]
    for (; k < 60000; k++) { e = (1 - o.gain) * (e + Math.SQRT2 * n()) + o.gain * Math.sqrt(12) * n(); s += e * e; if (Math.abs(e) <= 1.96 * o.said) c++ }
    expect(Math.sqrt(s / k) / o.real).toBeCloseTo(1, 1)
    expect((100 * c) / k - o.inside).toBeLessThan(1)
    expect((100 * c) / k - o.inside).toBeGreaterThan(-1)
  })
})

describe('a line that forgets the points', () => {
  it('ends where all points at once end', () => {
    const r = seeded(3)
    const pts = Array.from({ length: 12 }, (_, i): [number, number] => [i, 3 + 0.7 * i + r() - 0.5])
    const got = refitAll({ pts, noise: 0.5, loose: [20, 20], start: [0, 0] }).at(-1)!
    // Normal equations with the first belief as two more, very weak, equations.
    const k = 0.25
    let [a, b, d, u, v] = [k / 400, 0, k / 400, 0, 0]
    for (const [x, z] of pts) { a += 1; b += x; d += x * x; u += z; v += x * z }
    const det = a * d - b * b
    expect(got.w[0]).toBeCloseTo((d * u - b * v) / det, 8)
    expect(got.w[1]).toBeCloseTo((a * v - b * u) / det, 8)
    expect(got.P[2]).toBeCloseTo((k * a) / det, 8)
  })
})
