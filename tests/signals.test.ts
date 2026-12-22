import { describe, expect, it } from 'vitest'
import { alias, convolve, correlate, gainAt, invert, movingAverage, normals, notch, onePole, recurse, sd, sizeAt, spectrum, windowedSinc } from '../src/engine/signals'
import { MODELS } from '../src/engine/plotModels'

const wave = (n: number, f: number, a = 1) => Array.from({ length: n }, (_, i) => a * Math.sin(2 * Math.PI * f * i))

describe('sampling', () => {
  it('folds a fast wave to a slow one, forwards or backwards', () => {
    expect(alias(12, 25)).toEqual({ seen: 12, backwards: false })
    expect(alias(48, 50).seen).toBeCloseTo(2)
    expect(alias(48, 50).backwards).toBe(true)
    expect(alias(52, 50)).toEqual({ seen: 2, backwards: false })
    // The samples of both waves really are the same numbers.
    for (let i = 0; i < 20; i++) expect(Math.sin((2 * Math.PI * 48 * i) / 50)).toBeCloseTo(-Math.sin((2 * Math.PI * 2 * i) / 50))
  })
})

describe('noise', () => {
  it('is repeatable and has a spread of about 1', () => {
    expect(normals(5, 4)).toEqual(normals(5, 4))
    expect(sd(normals(20000, 1))).toBeCloseTo(1, 1)
  })
  it('halves when four times as many readings are averaged', () => {
    const means = (n: number) => Array.from({ length: 400 }, (_, k) => normals(n, k + 1).reduce((a, b) => a + b, 0) / n)
    expect(sd(means(16)) / sd(means(64))).toBeCloseTo(2, 0)
  })
  it('steps leave an error of 0.29 of a step, and noise lets averaging go below it', () => {
    expect(MODELS.steps({ step: 0.1 }).out.error).toBeCloseTo(0.029, 2)
    const plain = MODELS.steps({ step: 1, avg: 32 }).out.error
    expect(MODELS.steps({ step: 1, avg: 32, dither: 0.5 }).out.error).toBeLessThan(plain / 2)
  })
})

describe('convolution', () => {
  it('has N + M − 1 samples and does not care about order', () => {
    expect(convolve([0, 2, 2, 4, 1, 0], [1, 1, 1])).toEqual([0, 2, 4, 8, 7, 5, 1, 0])
    expect(convolve([1, 2, 3], [4, 5])).toEqual(convolve([4, 5], [1, 2, 3]))
  })
  it('finds a shape hidden in a signal', () => {
    const x = [0, 0, 1, -1, 1, 0, 0]
    const fit = correlate(x, [1, -1, 1])
    expect(fit.indexOf(Math.max(...fit))).toBe(2)
    expect(MODELS.echo({ noise: 0.5 }).out.off).toBe(0)
  })
})

describe('spectra', () => {
  it('reads a wave that fits as one bin of its own size', () => {
    const s = spectrum(wave(64, 8 / 64, 3))
    expect(s[8]).toBeCloseTo(3)
    expect(s[7]).toBeCloseTo(0)
    expect(sizeAt(new Array(10).fill(2), 0)).toBeCloseTo(2)
  })
  it('smears a wave that does not fit, and a window calms the far bins', () => {
    const x = wave(64, 8.5 / 64)
    expect(spectrum(x)[8]).toBeLessThan(0.7)
    expect(spectrum(x, 'hamming')[20]).toBeLessThan(spectrum(x)[20] / 5)
  })
})

describe('filters', () => {
  it('average the last few samples', () => {
    expect(movingAverage([0, 0, 3, 3, 3], 3)).toEqual([0, 0, 1, 2, 3])
    expect(gainAt(1 / 9, new Array(9).fill(1 / 9))).toBeCloseTo(0)
  })
  it('one line of code settles on the value it is fed', () => {
    const y = onePole([0, ...new Array(60).fill(1)], 0.8)
    expect(y[5]).toBeCloseTo(1 - 0.8 ** 5)
    expect(y[60]).toBeCloseTo(1)
  })
  it('a windowed sinc passes slow, stops fast, and turned over does the opposite', () => {
    const h = windowedSinc(40, 0.1)
    expect(h).toHaveLength(41)
    expect(gainAt(0, h)).toBeCloseTo(1)
    expect(gainAt(0.1, h)).toBeCloseTo(0.5, 2)
    expect(gainAt(0.2, h)).toBeLessThan(0.001)
    expect(gainAt(0, invert(h))).toBeCloseTo(0)
    expect(gainAt(0.2, invert(h))).toBeCloseTo(1, 2)
  })
  it('a notch removes one frequency only', () => {
    const { a, b } = notch(0.24, 0.02)
    expect(gainAt(0.24, a, b)).toBeCloseTo(0)
    expect(gainAt(0, a, b)).toBeCloseTo(1)
    expect(gainAt(0.1, a, b)).toBeCloseTo(1, 1)
    const y = recurse(wave(2000, 0.24), a, b).slice(1000)
    expect(Math.max(...y)).toBeLessThan(0.001)
  })
  it('charges delay: half its length for an average', () => {
    expect(MODELS.filter({ kind: 1, M: 9 }).out.late).toBeCloseTo(4)
    expect(MODELS.filter({ kind: 3, M: 40, fc: 0.1 }).out.late).toBeCloseTo(20)
    expect(MODELS.filter({ kind: 2, d: 5 }).out.late).toBeCloseTo(4.52, 1)
  })
})
