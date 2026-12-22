import { useState } from 'react'
import { determinant, fraction, minor } from '../engine/solve'
import type { Matrix } from '../engine/matrix'
import { useWon } from './useWon'

const inBrackets = (x: number) => (x < 0 ? `(${fraction(x)})` : fraction(x))

/** A determinant along one row: tap its numbers one after the other. */
export function Minors({ params }: { params: { a: Matrix } }) {
  const { a } = params
  const [row, setRow] = useState(-1)
  const [seen, setSeen] = useState<number[]>([])
  const at = seen[seen.length - 1] ?? -1
  const all = seen.length === a.length
  useWon(all)
  const sign = (j: number) => ((row + j) % 2 ? -1 : 1)
  const part = (j: number) => sign(j) * a[row][j] * determinant(minor(a, row, j))
  const tap = (i: number, j: number) => {
    if (i !== row) {
      setRow(i)
      setSeen([j])
    } else setSeen([...seen.filter((x) => x !== j), j])
  }
  const small = row >= 0 ? minor(a, row, at) : []
  return (
    <div className="plot eliminate">
      <div className="mul-table elim-table" style={{ gridTemplateColumns: `repeat(${a.length}, 48px)` }}>
        {a.flatMap((r, i) =>
          r.map((x, j) => {
            const on = i === row && j === at
            const out = row >= 0 && !on && (i === row || j === at)
            const rest = row >= 0 && i !== row && j !== at
            return (
              <button key={`${i},${j}`} type="button" className={`mul-cell${on ? ' pivot' : ''}`} aria-label={`Row ${i + 1}, column ${j + 1}: ${fraction(x)}`} style={out ? { opacity: 0.3 } : rest ? { background: 'color-mix(in srgb, var(--plot-2) 24%, transparent)' } : undefined} onClick={() => tap(i, j)}>
                {fraction(x)}
              </button>
            )
          }),
        )}
      </div>
      <p className="mul-say" aria-live="polite">
        {row < 0 ? (
          'Tap a number. Its row and column drop out, and four numbers stay.'
        ) : (
          <>
            {sign(at) < 0 ? 'Minus' : 'Plus'} {fraction(a[row][at])} × ({small[0].map(inBrackets)[0]}·{inBrackets(small[1][1])} − {inBrackets(small[0][1])}·{inBrackets(small[1][0])}) = {fraction(part(at))}
          </>
        )}
      </p>
      {row >= 0 && (
        <div className="plot-read">
          <div>
            <span>
              Along row {row + 1}:{' '}
              <b>
                {[...seen].sort((x, y) => x - y).map((j) => inBrackets(part(j))).join(' + ')}
                {all ? ` = ${fraction(determinant(a))}` : ' + …'}
              </b>
            </span>
          </div>
          <div>
            <span>{all ? 'That’s the determinant. Another row gives the same: try the one with the most zeros.' : 'Tap the other numbers of this row too.'}</span>
          </div>
        </div>
      )}
    </div>
  )
}
