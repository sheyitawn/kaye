import type { Step } from '../content/schema'
import { regionNames } from './regions'

/** What each step type sends to the checker. */
export type Response =
  | { type: 'choice'; value: number }
  | { type: 'multi'; values: number[] }
  | { type: 'texts'; values: string[] }
  | { type: 'text'; value: string }
  | { type: 'order'; order: number[] }
  | { type: 'match'; pairs: Record<number, number> }
  | { type: 'sort'; categories: Record<number, number> }
  | { type: 'regions'; values: string[] }

export interface CheckResult {
  correct: boolean
  /** 0..1, partial credit where it makes sense. */
  score: number
  /** Per-part correctness (blanks, items, pairs) for showing feedback. */
  parts?: boolean[]
}

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[‘’`]/g, "'")
    .replace(/[^a-z0-9%.\s'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(the|a|an) /, '')
    .replace(/\.$/, '')
}

/** Edit distance where swapping two neighbouring letters ("retreival") counts as one typo. */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 0; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}

/** Typos allowed for a target of this length: none under 5 characters, 1 up to 8, then 2. */
export function typoBudget(len: number): number {
  if (len < 5) return 0
  if (len <= 8) return 1
  return 2
}

/** Typo-tolerant equality on normalised strings. Numbers must match exactly. */
export function fuzzyEqual(input: string, target: string): boolean {
  const a = normalize(input)
  const b = normalize(target)
  if (a === b) return true
  if (/\d/.test(b)) return false
  if (levenshtein(a, b) <= typoBudget(b.length)) return true
  // Several words: allow each word its own typo budget.
  const aw = a.split(' ')
  const bw = b.split(' ')
  return bw.length > 1 && aw.length === bw.length && bw.every((w, i) => levenshtein(aw[i], w) <= typoBudget(w.length))
}

/**
 * Does the response contain this keyword alternative? Substring match, or a word in the
 * response within typo distance of the keyword (for keywords of 5+ characters).
 */
export function containsKeyword(response: string, keyword: string): boolean {
  const r = normalize(response)
  const k = normalize(keyword)
  if (!k) return false
  if (r.includes(k)) return true
  const budget = typoBudget(k.length)
  if (budget === 0 || k.includes(' ')) return false
  // Keywords may be stems ("increas"), so compare against word prefixes of similar length.
  return r.split(' ').some((w) => {
    for (let len = k.length - budget; len <= k.length + budget; len++) {
      if (len > 0 && len <= w.length && levenshtein(w.slice(0, len), k) <= budget) return true
    }
    return false
  })
}

/**
 * The numbers in an answer, in order: "0.83", "0,83", "1,200", "1/5" and "-3e-2 m/s^2" all work.
 * Digits that belong to a unit or a power (the 2 in m/s^2) are left out.
 */
export function numbersIn(input: string): number[] {
  const s = input
    .replace(/[−–]/g, '-')
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
    .replace(/(\d),(?=\d)/g, '$1.')
  const n = String.raw`[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?`
  const re = new RegExp(String.raw`(?<![A-Za-z^\d.])(${n})(?:\s*\/\s*(${n}))?`, 'gi')
  return [...s.matchAll(re)].map((m) => Number(m[1]) / (m[2] === undefined ? 1 : Number(m[2]))).filter(Number.isFinite)
}

/** Right if the last number given is within tolerance, so shown working ("1/(1+4) = 0.2") counts. */
export function matchesNumber(input: string, target: { value: number; tolerance: number }): boolean {
  const last = numbersIn(input).at(-1)
  return last !== undefined && Math.abs(last - target.value) <= target.tolerance + 1e-9
}

export function matchesKeywordGroups(response: string, groups: string[]): boolean {
  return groups.every((g) => g.split('|').some((alt) => containsKeyword(response, alt)))
}

function sameSet(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false
  const s = new Set(a)
  return b.every((x) => s.has(x))
}

/** Checks a response against a scored step. Unscored steps (pretest, recall...) return correct. */
export function checkAnswer(step: Step, response: Response): CheckResult {
  switch (step.type) {
    case 'pretest':
    case 'mcq':
    case 'predict': {
      if (response.type !== 'choice') return wrong()
      const ok = response.value === step.answer
      return { correct: ok, score: ok ? 1 : 0 }
    }
    case 'multi': {
      if (response.type !== 'multi') return wrong()
      const ok = sameSet(response.values, step.answers)
      const parts = step.options.map((_, i) => step.answers.includes(i) === response.values.includes(i))
      return { correct: ok, score: parts.filter(Boolean).length / parts.length, parts }
    }
    case 'cloze': {
      if (response.type !== 'texts') return wrong()
      const parts = step.blanks.map((accepted, i) => (step.pick ? response.values[i] === accepted[0] : accepted.some((a) => fuzzyEqual(response.values[i] ?? '', a))))
      return fromParts(parts)
    }
    case 'typed': {
      if (response.type !== 'text') return wrong()
      const v = response.value
      if (!normalize(v)) return wrong()
      const ok =
        (!!step.number && matchesNumber(v, step.number)) ||
        step.accept.some((a) => fuzzyEqual(v, a)) || (!!step.keywords?.length && matchesKeywordGroups(v, step.keywords))
      return { correct: ok, score: ok ? 1 : 0 }
    }
    case 'order': {
      if (response.type !== 'order') return wrong()
      // Compare texts, so duplicate items (e.g. two "Learn" Blocks) can go either way round.
      const parts = step.items.map((text, i) => step.items[response.order[i]] === text)
      return fromParts(parts)
    }
    case 'match': {
      if (response.type !== 'match') return wrong()
      const parts = step.pairs.map((_, i) => response.pairs[i] === i)
      return fromParts(parts)
    }
    case 'sort': {
      if (response.type !== 'sort') return wrong()
      const parts = step.items.map((item, i) => response.categories[i] === item.category)
      return fromParts(parts)
    }
    case 'label': {
      if (response.type !== 'regions') return wrong()
      const parts = step.targets.map((t, i) => response.values[i] === t.region)
      return fromParts(parts)
    }
    default:
      return { correct: true, score: 1 }
  }
}

function wrong(): CheckResult {
  return { correct: false, score: 0 }
}

function fromParts(parts: boolean[]): CheckResult {
  const n = parts.filter(Boolean).length
  return { correct: n === parts.length, score: parts.length ? n / parts.length : 0, parts }
}

/** The correct answer as readable text, for feedback and the Error Log. */
export function correctAnswerText(step: Step): string {
  switch (step.type) {
    case 'pretest':
    case 'mcq':
    case 'predict':
      return step.options[step.answer]
    case 'multi':
      return step.answers.map((i) => step.options[i]).join('; ')
    case 'cloze':
      return step.blanks.map((b) => b[0]).join(' / ')
    case 'typed':
      return step.modelAnswer ?? step.accept[0] ?? (step.number ? [step.number.value, step.number.unit].filter((x) => x !== undefined).join(' ') : '')
    case 'order':
      return step.items.map((s, i) => `${i + 1}. ${s}`).join('\n')
    case 'match':
      return step.pairs.map(([a, b]) => `${a} → ${b}`).join('\n')
    case 'sort':
      return step.categories
        .map((c, ci) => `${c}: ${step.items.filter((i) => i.category === ci).map((i) => i.text).join(', ')}`)
        .join('\n')
    case 'label':
      return step.targets.map((t) => `${t.ask} **${regionNames(step.diagram)[t.region] ?? t.region}**`).join('\n')
    default:
      return ''
  }
}
