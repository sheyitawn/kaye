import { describe, expect, it } from 'vitest'
import { equationsIn, parseBlocks, parseInline, plainText } from '../src/engine/richtext'
import { matchesNumber, numbersIn } from '../src/engine/answer'

describe('rich text', () => {
  it('finds equations and leaves money alone', () => {
    expect(equationsIn('With $L = 4$ it costs $5 or $6 more.').map((e) => e.tex)).toEqual(['L = 4'])
    expect(equationsIn('So\n\n$$y = \\frac{a}{b}$$\n\ndone')).toEqual([{ tex: 'y = \\frac{a}{b}', display: true }])
    expect(equationsIn('It costs \\$5.')).toEqual([])
  })
  it('splits paragraphs, lists, code and display equations', () => {
    const kinds = parseBlocks('One\n\n1. a\n2. b\n\n- c\n- d\n\n```\nx = $1\n```\n\n$$z$$').map((b) => b.kind)
    expect(kinds).toHaveLength(5)
    expect(new Set(kinds).size).toBeGreaterThanOrEqual(4)
  })
  it('reads bold and code inside a line, and can strip them', () => {
    expect(parseInline('a **b** `c` $d$').filter((s) => s.kind !== 'text')).toHaveLength(3)
    expect(plainText('a **b** `c`')).toBe('a b c')
  })
  it('reads single stars as italics, and leaves products alone', () => {
    expect(parseInline('the *dev set*, or (*sample*)').filter((s) => s.kind === 'italic')).toHaveLength(2)
    expect(parseInline('*a $x*y$ b*')[0].kind).toBe('italic')
    expect(parseInline('*You can **see** it.*')).toHaveLength(1)
    expect(plainText('**Grid:** the *false alarm* rate')).toBe('Grid: the false alarm rate')
    for (const s of ['3*4*5', 'a * b * c', '2* or *3']) expect(parseInline(s), s).toEqual([{ kind: 'text', text: s }])
  })
})

describe('number answers', () => {
  const near = (s: string, value: number, tolerance = 0.001) => matchesNumber(s, { value, tolerance })
  it('takes the number however it is written', () => {
    for (const s of ['0.05', '.05', '0,05', '0.05 m/s', '1/20', '0.5/10 = 0.05']) expect(near(s, 0.05), s).toBe(true)
    expect(near('about 24', 24, 0.05)).toBe(true)
    expect(near('1,200', 1200)).toBe(true)
    expect(near('-0.8', -0.8)).toBe(true)
  })
  it('refuses a wrong or missing number', () => {
    for (const s of ['0.056', '', 'no idea', '5']) expect(near(s, 0.05), s).toBe(false)
  })
  it('does not read the unit as a number', () => {
    expect(numbersIn('3 m/s2')).toEqual([3])
  })
})

describe('tables', () => {
  const text = 'Read it:\n\n| Part | $m$, kg |\n|---|---|\n| Hull | 24 |\n| Bin | 8 |'

  it('turns lines of cells into a table', () => {
    expect(parseBlocks(text)[1]).toEqual({ kind: 'table', head: ['Part', '$m$, kg'], rows: [['Hull', '24'], ['Bin', '8']] })
    expect(equationsIn(text)).toEqual([{ tex: 'm', display: false }])
  })
})
