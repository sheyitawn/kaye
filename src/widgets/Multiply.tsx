import { useState } from 'react'
import { layer, mul, type Matrix } from '../engine/matrix'
import { num } from './Sliders'

export type MultiplyView = 'cell' | 'column' | 'row' | 'layer'
export interface MultiplyParams {
  a: Matrix
  b: Matrix
  /** Which ways of reading the product can be tried, in order. */
  views?: MultiplyView[]
  names?: [string, string]
}

const LABEL: Record<MultiplyView, string> = { cell: 'Number', column: 'Column', row: 'Row', layer: 'Layer' }
const show = (x: number) => num(x, Number.isInteger(x) ? 0 : Math.abs(x * 10 - Math.round(x * 10)) < 1e-9 ? 1 : 2)
const inBrackets = (x: number) => (x < 0 ? `(${show(x)})` : show(x))
const list = (v: number[]) => `(${v.map(show).join(', ')})`

/** A product laid out so that row and column meet at their answer. Tap an answer to see where it comes from. */
export function Multiply({ params }: { params: MultiplyParams }) {
  const { a, b } = params
  const views = params.views ?? ['cell']
  const [view, setView] = useState<MultiplyView>(views[0])
  const [at, setAt] = useState<[number, number] | null>(null)
  const [seen, setSeen] = useState<string[]>([])
  const c = mul(a, b)
  const [A, B] = params.names ?? ['A', 'B']
  const [i, j] = at ?? [-1, -1]
  const inner = b.length
  // In the layer view the first tap shows layer 1, and each further tap adds the next one.
  const layers = view === 'layer' ? seen.length : 0
  const known = (r: number, k: number) => (view === 'cell' ? seen.includes(`${r},${k}`) : view === 'column' ? seen.includes(`${k}`) : view === 'row' ? seen.includes(`${r}`) : layers > 0)
  const value = (r: number, k: number) => (view === 'layer' ? a[r].slice(0, layers).reduce((s, x, n) => s + x * b[n][k], 0) : c[r][k])
  const tap = (r: number, k: number) => {
    setAt([r, k])
    if (view === 'layer') setSeen(layers < inner ? [...seen, `${layers}`] : ['0'])
    else {
      const id = view === 'cell' ? `${r},${k}` : view === 'column' ? `${k}` : `${r}`
      if (!seen.includes(id)) setSeen([...seen, id])
    }
  }
  const pick = (v: MultiplyView) => {
    setView(v)
    setAt(null)
    setSeen([])
  }
  const lightA = (r: number, k: number) => at && (view === 'cell' || view === 'row' ? r === i : view === 'column' ? true : k === layers - 1)
  const lightB = (r: number, k: number) => at && (view === 'cell' || view === 'column' ? k === j : view === 'row' ? true : r === layers - 1)
  const lightC = (r: number, k: number) => at && (view === 'cell' ? r === i && k === j : view === 'column' ? k === j : view === 'row' ? r === i : true)
  const say = !at
    ? `Tap a “?” to work it out.`
    : view === 'cell'
      ? `Row ${i + 1} meets column ${j + 1}: ${a[i].map((x, k) => `${inBrackets(x)}·${inBrackets(b[k][j])}`).join(' + ')} = ${show(c[i][j])}`
      : view === 'column'
        ? `Mix the columns of ${A}: ${b.map((row, k) => `${inBrackets(row[j])}·${list(a.map((r) => r[k]))}`).join(' + ')} = ${list(c.map((r) => r[j]))}`
        : view === 'row'
          ? `Mix the rows of ${B}: ${a[i].map((x, k) => `${inBrackets(x)}·${list(b[k])}`).join(' + ')} = ${list(c[i])}`
          : layers === 1
            ? `Column 1 of ${A} times row 1 of ${B} fills a whole table. Tap again to add the next layer.`
            : `Added: column ${layers} of ${A} times row ${layers} of ${B}, which is ${layer(a, b, layers - 1).map(list).join(' over ')}. ${layers === inner ? 'That’s the whole product.' : ''}`
  const cell = (text: string, on: boolean | null, color: string, key: string) => (
    <span key={key} className="mul-cell" style={on ? { background: `color-mix(in srgb, ${color} 22%, transparent)`, color: 'var(--ink)' } : undefined}>
      {text}
    </span>
  )
  const cols = (n: number) => ({ gridTemplateColumns: `repeat(${n}, minmax(38px, auto))` })
  return (
    <div className="plot multiply">
      {views.length > 1 && (
        <div className="segmented" role="group" aria-label="How to read the product">
          {views.map((v) => (
            <button key={v} type="button" aria-pressed={v === view} onClick={() => pick(v)}>
              {LABEL[v]}
            </button>
          ))}
        </div>
      )}
      <div className="mul-board">
        <span className="mul-name">{`${A}${B}`}</span>
        <span className="mul-table" style={cols(b[0].length)} aria-label={`${B}, with rows ${b.map(list).join('; ')}`}>
          {b.flatMap((row, r) => row.map((x, k) => cell(show(x), lightB(r, k), 'var(--plot-2)', `${r},${k}`)))}
        </span>
        <span className="mul-table" style={cols(a[0].length)} aria-label={`${A}, with rows ${a.map(list).join('; ')}`}>
          {a.flatMap((row, r) => row.map((x, k) => cell(show(x), lightA(r, k), 'var(--plot-1)', `${r},${k}`)))}
        </span>
        <span className="mul-table answer" style={cols(b[0].length)}>
          {c.flatMap((row, r) =>
            row.map((_, k) => (
              <button key={`${r},${k}`} type="button" className="mul-cell" aria-label={known(r, k) ? `Row ${r + 1}, column ${k + 1}: ${show(value(r, k))}` : `Work out row ${r + 1}, column ${k + 1}`} onClick={() => tap(r, k)} style={lightC(r, k) ? { background: 'color-mix(in srgb, var(--plot-3) 24%, transparent)' } : undefined}>
                {known(r, k) ? show(value(r, k)) : '?'}
              </button>
            )),
          )}
        </span>
      </div>
      <p className="mul-say" aria-live="polite">
        {say}
      </p>
    </div>
  )
}
