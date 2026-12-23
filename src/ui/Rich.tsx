import { Fragment, memo, useEffect, useState, type ReactNode } from 'react'
import { parseBlocks, parseInline, type Span } from '../engine/richtext'

/** Content text: paragraphs, lists, tables, bold, italics, code and equations (see engine/richtext.ts). */
export const Rich = memo(function Rich({ text, className = '' }: { text: string; className?: string }) {
  return (
    <div className={`rich ${className}`}>
      {parseBlocks(text).map((b, i) => {
        switch (b.kind) {
          case 'code':
            return (
              <pre key={i} className="code" tabIndex={0} aria-label={b.lang ? `${b.lang} code` : 'Code'}>
                <code>{b.text}</code>
              </pre>
            )
          case 'math':
            return <Equation key={i} tex={b.tex} display />
          case 'table':
            return (
              <div key={i} className="table" tabIndex={0}>
                <table>
                  <thead>
                    <tr>{b.head.map((c, j) => <th key={j} scope="col">{inline(c)}</th>)}</tr>
                  </thead>
                  <tbody>{b.rows.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}>{inline(c)}</td>)}</tr>)}</tbody>
                </table>
              </div>
            )
          case 'ol':
            return <ol key={i}>{b.items.map((t, j) => <li key={j}>{inline(t)}</li>)}</ol>
          case 'ul':
            return <ul key={i}>{b.items.map((t, j) => <li key={j}>{inline(t)}</li>)}</ul>
          case 'p':
            return (
              <p key={i}>
                {b.lines.map((l, j) => (
                  <Fragment key={j}>
                    {j > 0 && <br />}
                    {inline(l)}
                  </Fragment>
                ))}
              </p>
            )
        }
      })}
    </div>
  )
})

/** One line of content text, with no paragraph around it: options, labels, key points. */
export const Inline = memo(function Inline({ text }: { text: string }) {
  return <>{inline(text)}</>
})

function inline(s: string): ReactNode {
  return show(parseInline(s))
}

function show(spans: Span[]): ReactNode {
  return spans.map((x, i) => {
    if (x.kind === 'bold') return <strong key={i}>{show(x.spans)}</strong>
    if (x.kind === 'italic') return <em key={i}>{show(x.spans)}</em>
    if (x.kind === 'code') return <code key={i}>{x.text}</code>
    if (x.kind === 'math') return <Equation key={i} tex={x.tex} />
    return <Fragment key={i}>{x.text}</Fragment>
  })
}

type ToHtml = (tex: string, display: boolean) => string
let toHtml: ToHtml | null = null
let loading: Promise<void> | null = null
const load = () =>
  (loading ??= import('./katex').then(
    (m) => void (toHtml = m.toHtml),
    () => void (loading = null),
  ))

/** Shows the equation's source until the renderer has loaded (or if it can't, offline). */
function Equation({ tex, display = false }: { tex: string; display?: boolean }) {
  const [draw, setDraw] = useState<ToHtml | null>(() => toHtml)
  useEffect(() => {
    if (draw) return
    let on = true
    void load().then(() => on && setDraw(() => toHtml))
    return () => void (on = false)
  }, [draw])
  const cls = display ? 'math-block' : 'math'
  if (!draw) return <span className={`${cls} raw`}>{tex}</span>
  return <span className={cls} tabIndex={display ? 0 : undefined} dangerouslySetInnerHTML={{ __html: draw(tex, display) }} />
}
