import { describe, expect, it } from 'vitest'
import { checkAnswer, correctAnswerText, fuzzyEqual, matchesKeywordGroups, normalize } from '../src/engine/answer'
import type { Step } from '../src/content/schema'

const mcq: Step = { id: 'x-s1', type: 'mcq', prompt: 'p', options: ['a', 'b', 'c'], answer: 1, explanation: 'e' }
const multi: Step = { id: 'x-s2', type: 'multi', prompt: 'p', options: ['a', 'b', 'c', 'd'], answers: [0, 2], explanation: 'e' }
const cloze: Step = {
  id: 'x-s3',
  type: 'cloze',
  text: 'One Block is ___ minutes plus a ___-minute break.',
  blanks: [['50', 'fifty'], ['10', 'ten']],
  explanation: 'e',
}
const typed: Step = {
  id: 'x-s4',
  type: 'typed',
  prompt: 'p',
  accept: ['retrieval practice'],
  keywords: ['increas|rise|more'],
  explanation: 'e',
}
const order: Step = { id: 'x-s5', type: 'order', prompt: 'p', items: ['Review', 'Learn', 'Learn', 'Practice'], explanation: 'e' }
const match: Step = { id: 'x-s6', type: 'match', prompt: 'p', pairs: [['A', '1'], ['B', '2'], ['C', '3']], explanation: 'e' }
const sort: Step = {
  id: 'x-s7',
  type: 'sort',
  prompt: 'p',
  categories: ['High', 'Low'],
  items: [{ text: 'testing', category: 0 }, { text: 'rereading', category: 1 }],
  explanation: 'e',
}
const label: Step = {
  id: 'x-s8',
  type: 'label',
  prompt: 'p',
  diagram: { widget: 'cornell-page', params: {} },
  targets: [{ ask: 'cue?', region: 'cue' }, { ask: 'summary?', region: 'summary' }],
  explanation: 'e',
}

describe('normalize and fuzzy matching', () => {
  it('ignores case, punctuation and leading articles', () => {
    expect(normalize('  The Generation  effect! ')).toBe('generation effect')
  })
  it('tolerates one typo in medium words and two in long ones', () => {
    expect(fuzzyEqual('stabilty', 'stability')).toBe(true)
    expect(fuzzyEqual('retreival practise', 'retrieval practice')).toBe(true)
    expect(fuzzyEqual('stab', 'stability')).toBe(false)
  })
  it('allows no typos in short words or numbers', () => {
    expect(fuzzyEqual('gab', 'gap')).toBe(false)
    expect(fuzzyEqual('51', '50')).toBe(false)
  })
  it('matches keyword groups with alternatives and stems', () => {
    expect(matchesKeywordGroups('it increases a lot', ['increas|rise'])).toBe(true)
    expect(matchesKeywordGroups('the load rises', ['increas|rise'])).toBe(true)
    expect(matchesKeywordGroups('it goes down', ['increas|rise'])).toBe(false)
    expect(matchesKeywordGroups('which method fits', ['which|what', 'method|kind'])).toBe(true)
    expect(matchesKeywordGroups('which one', ['which|what', 'method|kind'])).toBe(false)
  })
})

describe('checkAnswer', () => {
  it('mcq: exact option', () => {
    expect(checkAnswer(mcq, { type: 'choice', value: 1 }).correct).toBe(true)
    expect(checkAnswer(mcq, { type: 'choice', value: 0 }).correct).toBe(false)
  })
  it('multi: exact set, order free, partial score', () => {
    expect(checkAnswer(multi, { type: 'multi', values: [2, 0] }).correct).toBe(true)
    const r = checkAnswer(multi, { type: 'multi', values: [0] })
    expect(r.correct).toBe(false)
    expect(r.score).toBe(0.75)
  })
  it('cloze: every blank against its accepted list', () => {
    expect(checkAnswer(cloze, { type: 'texts', values: ['fifty', '10'] }).correct).toBe(true)
    const r = checkAnswer(cloze, { type: 'texts', values: ['50', '15'] })
    expect(r.correct).toBe(false)
    expect(r.parts).toEqual([true, false])
  })
  it('cloze with words to pick from: only the first of each list is right', () => {
    const pick: Step = { ...cloze, blanks: [['50', '15'], ['10', '30']], pick: true } as Step
    expect(checkAnswer(pick, { type: 'texts', values: ['50', '10'] }).correct).toBe(true)
    expect(checkAnswer(pick, { type: 'texts', values: ['15', '10'] }).parts).toEqual([false, true])
  })
  it('typed: accepted answers with typos, or keyword groups', () => {
    expect(checkAnswer(typed, { type: 'text', value: 'Retreival practice' }).correct).toBe(true)
    expect(checkAnswer(typed, { type: 'text', value: 'it would increase' }).correct).toBe(true)
    expect(checkAnswer(typed, { type: 'text', value: 'nothing' }).correct).toBe(false)
    expect(checkAnswer(typed, { type: 'text', value: '   ' }).correct).toBe(false)
  })
  it('order: exact sequence, duplicates interchangeable', () => {
    expect(checkAnswer(order, { type: 'order', order: [0, 1, 2, 3] }).correct).toBe(true)
    expect(checkAnswer(order, { type: 'order', order: [0, 2, 1, 3] }).correct).toBe(true)
    expect(checkAnswer(order, { type: 'order', order: [1, 0, 2, 3] }).correct).toBe(false)
  })
  it('match: exact pairs', () => {
    expect(checkAnswer(match, { type: 'match', pairs: { 0: 0, 1: 1, 2: 2 } }).correct).toBe(true)
    expect(checkAnswer(match, { type: 'match', pairs: { 0: 1, 1: 0, 2: 2 } }).score).toBeCloseTo(1 / 3)
  })
  it('sort: exact categories', () => {
    expect(checkAnswer(sort, { type: 'sort', categories: { 0: 0, 1: 1 } }).correct).toBe(true)
    expect(checkAnswer(sort, { type: 'sort', categories: { 0: 1, 1: 1 } }).correct).toBe(false)
  })
  it('label: the answer names the parts, not their short codes', () => {
    expect(correctAnswerText(label)).toContain('**Left column**')
    const hull = { ...label, diagram: { widget: 'hull', params: {} }, targets: [{ ask: 'The weight acts here.', region: 'g' }] } as Step
    expect(correctAnswerText(hull)).toBe('The weight acts here. **G, gravity**')
  })

  it('label: regions in order', () => {
    expect(checkAnswer(label, { type: 'regions', values: ['cue', 'summary'] }).correct).toBe(true)
    expect(checkAnswer(label, { type: 'regions', values: ['notes', 'summary'] }).correct).toBe(false)
  })
  it('rejects a response of the wrong shape', () => {
    expect(checkAnswer(mcq, { type: 'text', value: '1' }).correct).toBe(false)
  })
})
