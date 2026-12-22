import { useState } from 'react'
import { determinant, doMove, finished, fraction, lead, stairs, swapNeeded, tapped, verdict, type EliminateSetup, type Move } from '../engine/solve'
import { useWon } from './useWon'

export interface EliminateParams extends EliminateSetup {
  /** Names over the columns, e.g. x, y, z. */
  names?: string[]
  /** Keep the multipliers in their places: that is L. */
  multipliers?: boolean
  /** Give the determinant as the product of the pivots. */
  det?: boolean
  /** What to say at the end, instead of the number of solutions. */
  done?: string
}

const say = (s: Move) =>
  s.kind === 'swap'
    ? `Swapped rows ${s.row + 1} and ${s.from + 1}`
    : s.kind === 'divide'
      ? `Row ${s.row + 1} divided by ${fraction(s.by)}`
      : `Row ${s.row + 1} ${s.times < 0 ? '+' : '−'} ${Math.abs(s.times) === 1 ? '' : `${fraction(Math.abs(s.times))} × `}row ${s.from + 1}`

/** Elimination by tapping: tap a number, and the row that starts in its column clears it. */
export function Eliminate({ params }: { params: EliminateParams }) {
  const { a } = params
  const w = params.width ?? a[0].length
  const [m, setM] = useState(a)
  const [log, setLog] = useState<Move[]>([])
  const [note, setNote] = useState('Tap a number to clear it.')
  const end = finished(params, m)
  useWon(end)
  const go = (s: Move) => {
    setM(doMove(m, s))
    setLog([...log, s])
    setNote(say(s))
  }
  const tap = (i: number, j: number) => {
    const t = tapped(params, m, i, j)
    if (typeof t === 'string') setNote(t)
    else go(t)
  }
  const swap = end ? null : swapNeeded(params, m)
  const last = log[log.length - 1]
  const kind = verdict(m, w)
  const pivots = m.map((r) => lead(r, w))
  const lower = (i: number, j: number) => {
    const s = log.find((x) => x.kind === 'subtract' && x.row === i && x.from === j && i > j)
    return i === j ? '1' : j > i ? '0' : s?.kind === 'subtract' ? fraction(s.times) : '·'
  }
  const zeroRow = m.findIndex((r) => lead(r, w) < 0)
  return (
    <div className="plot eliminate">
      <div className="elim-scroll">
        <div className="mul-table elim-table" style={{ gridTemplateColumns: `repeat(${m[0].length}, minmax(38px, auto))` }}>
          {params.names?.map((n, j) => (
            <span key={`n${j}`} className="elim-name">
              {n}
            </span>
          ))}
          {m.flatMap((row, i) =>
            row.map((x, j) => {
              const pivot = pivots[i] === j && stairs(m.slice(0, i + 1), w) && !m.slice(i + 1).some((r) => lead(r, w) === j)
              return (
                <button key={`${i},${j}`} type="button" className={`mul-cell${j === w ? ' bar' : ''}${last?.row === i ? ' fresh' : ''}${pivot ? ' pivot' : ''}`} aria-label={`Row ${i + 1}, column ${j + 1}: ${fraction(x)}${pivot ? ', a pivot' : ''}`} onClick={() => tap(i, j)}>
                  {fraction(x)}
                </button>
              )
            }),
          )}
        </div>
      </div>
      <p className="mul-say" aria-live="polite">
        {end ? (params.done ?? (kind === 'one' ? 'Done. A pivot in every column: exactly one solution.' : kind === 'none' ? `Row ${zeroRow + 1} now says 0 = ${fraction(m[zeroRow].slice(w).find((v) => v !== 0) ?? 0)}. That can’t be: no solution.` : 'Done. A column without a pivot: one unknown is free, so there are endlessly many solutions.')) : note}
      </p>
      <div className="row center" style={{ gap: 10, justifyContent: 'center' }}>
        {swap && swap.kind === 'swap' && (
          <button type="button" className="btn small" onClick={() => go(swap)}>
            Swap rows {swap.row + 1} and {swap.from + 1}
          </button>
        )}
        {log.length > 0 && (
          <button type="button" className="btn small" onClick={() => (setM(a), setLog([]), setNote('Tap a number to clear it.'))}>
            Start again
          </button>
        )}
      </div>
      {(params.multipliers || params.det) && (
        <div className="plot-read">
          {params.multipliers && (
            <div>
              <span>The multipliers, each in its place</span>
              <span className="mul-table" style={{ gridTemplateColumns: `repeat(${a.length}, minmax(26px, auto))` }}>
                {a.flatMap((_, i) =>
                  a.map((_, j) => (
                    <b key={`${i},${j}`} style={{ textAlign: 'center', color: i > j ? 'var(--plot-1)' : 'var(--ink-3)' }}>
                      {lower(i, j)}
                    </b>
                  )),
                )}
              </span>
            </div>
          )}
          {params.det && (
            <div>
              <span>
                {end ? (
                  <>
                    {log.filter((s) => s.kind === 'swap').length % 2 ? '−(' : ''}
                    {m.map((r, i) => (r[i] < 0 ? `(${fraction(r[i])})` : fraction(r[i]))).join(' × ')}
                    {log.filter((s) => s.kind === 'swap').length % 2 ? ')' : ''} = <b>{fraction(determinant(a))}</b>
                  </>
                ) : (
                  'The determinant appears when the staircase is done.'
                )}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
