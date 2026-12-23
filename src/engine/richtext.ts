/*
 * The small text format used by content: paragraphs, lists, **bold**, *italic*, `code`, fenced code blocks,
 * tables (| a | b |, with a line of dashes under the first row) and equations ($inline$ and $$on their own line$$). Write \$ for a dollar sign. No HTML.
 */

export type Block =
  | { kind: 'p'; lines: string[] }
  | { kind: 'ol' | 'ul'; items: string[] }
  | { kind: 'code'; lang: string; text: string }
  | { kind: 'math'; tex: string }
  | { kind: 'table'; head: string[]; rows: string[][] }

export type Span =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; spans: Span[] }
  | { kind: 'italic'; spans: Span[] }
  | { kind: 'code'; text: string }
  | { kind: 'math'; tex: string }

const FENCE = /```([a-z]*)\n([\s\S]*?)\n?```/g
const DISPLAY = /(?<!\\)\$\$([\s\S]+?)\$\$/g
// A dollar pair is an equation only when it hugs its text and no digit follows, so "$5 or $6" stays money.
// Single stars are italics only when they hug their words from outside: 3*4*5 and "a * b" stay as they are.
const INLINE = /\\\$|`([^`]+)`|\$(?!\s)((?:\\.|[^$\\])+)(?<!\s)\$(?!\d)|\*\*((?:\$(?:\\.|[^$\\])+\$|[^*])+)\*\*|(?<![\w*)])\*(?![\s*])((?:\$(?:\\.|[^$\\])+\$|\*\*[^*]+\*\*|[^*])+)(?<!\s)\*(?![\w*(])/g

/** Cuts text at each match, turning matches into blocks and handing the rest to `rest`. */
function cut(text: string, re: RegExp, block: (m: RegExpMatchArray) => Block, rest: (s: string) => Block[]): Block[] {
  const out: Block[] = []
  let at = 0
  for (const m of text.matchAll(re)) {
    out.push(...rest(text.slice(at, m.index)), block(m))
    at = m.index + m[0].length
  }
  return [...out, ...rest(text.slice(at))]
}

const cells = (line: string) => line.split('|').slice(1, -1).map((c) => c.trim())

function paragraphs(text: string): Block[] {
  return text
    .split(/\n\s*\n/)
    .map((b) => b.replace(/^\n+|\s+$/g, ''))
    .filter(Boolean)
    .map((b) => {
      const lines = b.split('\n')
      if (lines.length > 2 && lines.every((l) => /^\|.*\|$/.test(l)) && /^[|\s:-]+$/.test(lines[1])) return { kind: 'table', head: cells(lines[0]), rows: lines.slice(2).map(cells) }
      if (lines.every((l) => /^\d+\.\s/.test(l))) return { kind: 'ol', items: lines.map((l) => l.replace(/^\d+\.\s/, '')) }
      if (lines.every((l) => /^[-•]\s/.test(l))) return { kind: 'ul', items: lines.map((l) => l.replace(/^[-•]\s/, '')) }
      return { kind: 'p', lines }
    })
}

export function parseBlocks(text: string): Block[] {
  return cut(
    text,
    FENCE,
    (m) => ({ kind: 'code', lang: m[1], text: m[2] }),
    (rest) => cut(rest, DISPLAY, (m) => ({ kind: 'math', tex: m[1].trim() }), paragraphs),
  )
}

export function parseInline(s: string): Span[] {
  const out: Span[] = []
  const text = (t: string) => {
    if (!t) return
    const last = out[out.length - 1]
    if (last?.kind === 'text') last.text += t
    else out.push({ kind: 'text', text: t })
  }
  let at = 0
  for (const m of s.matchAll(INLINE)) {
    text(s.slice(at, m.index))
    if (m[1] !== undefined) out.push({ kind: 'code', text: m[1] })
    else if (m[2] !== undefined) out.push({ kind: 'math', tex: m[2] })
    else if (m[3] !== undefined) out.push({ kind: 'bold', spans: parseInline(m[3]) })
    else if (m[4] !== undefined) out.push({ kind: 'italic', spans: parseInline(m[4]) })
    else text('$')
    at = m.index + m[0].length
  }
  text(s.slice(at))
  return out
}

/** Every equation in a piece of text, for checking content. */
export function equationsIn(text: string): { tex: string; display: boolean }[] {
  const spans = (ss: Span[]): { tex: string; display: boolean }[] =>
    ss.flatMap((x) => (x.kind === 'math' ? [{ tex: x.tex, display: false }] : 'spans' in x ? spans(x.spans) : []))
  return parseBlocks(text).flatMap((b) => {
    if (b.kind === 'math') return [{ tex: b.tex, display: true }]
    if (b.kind === 'code') return []
    const texts = b.kind === 'table' ? [b.head, ...b.rows].flat() : b.kind === 'p' ? b.lines : b.items
    return texts.flatMap((l) => spans(parseInline(l)))
  })
}

/** The text without its markup, for places that can only show plain text (menus, labels). */
export function plainText(s: string): string {
  return parseInline(s)
    .map((x) => (x.kind === 'math' ? x.tex : 'spans' in x ? plainText(x.spans.map((y) => ('text' in y ? y.text : 'tex' in y ? y.tex : '')).join('')) : x.text))
    .join('')
}
