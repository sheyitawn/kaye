import { useState } from 'react'
import { choose, pascalSolved, type PascalSetup } from '../engine/chance'
import { Goal } from './Goal'

const W = 340
const ON = 'var(--plot-1)'
const PARENT = 'var(--plot-2)'

/** Pascal's triangle. Tap a number: it's the sum of the two above it. */
export function Pascal({ params }: { params: PascalSetup }) {
  const [at, setAt] = useState<[number, number] | undefined>(params.start)
  const n = params.rows + 1
  const cell = Math.min(W / n, 40)
  const tall = Math.min(cell, 30)
  const solved = pascalSolved(params, at)
  const parent = (r: number, k: number) => !!at && r === at[0] - 1 && (k === at[1] || k === at[1] - 1)
  const [a, b] = at ? [choose(at[0] - 1, at[1] - 1), choose(at[0] - 1, at[1])] : [0, 0]
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${n * tall + 6}`} role="group" aria-label="Pascal’s triangle">
        {Array.from({ length: n }, (_, r) =>
          Array.from({ length: r + 1 }, (_, k) => {
            const x = W / 2 + (k - r / 2) * cell
            const y = 3 + (r + 0.5) * tall
            const [me, up] = [at?.[0] === r && at[1] === k, parent(r, k)]
            return (
              <g key={`${r}-${k}`} role="button" tabIndex={0} aria-label={`${r} choose ${k}`} style={{ cursor: 'pointer' }} onClick={() => setAt([r, k])} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setAt([r, k]) } }}>
                <rect x={x - cell / 2 + 1.5} y={y - tall / 2 + 1.5} width={cell - 3} height={tall - 3} rx={8} fill={me ? ON : up ? PARENT : 'var(--surface-2)'} fillOpacity={me || up ? 0.55 : 1} />
                <text x={x} y={y + 4.5} textAnchor="middle" className="svg-text" fontSize={13} fontWeight={800} style={{ fill: 'var(--ink)' }}>
                  {choose(r, k)}
                </text>
              </g>
            )
          }),
        )}
      </svg>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>
            {at ? (
              <>
                row {at[0]}, place {at[1]}: <b style={{ color: ON }}>{choose(...at)}</b>
                {at[0] > 0 && a > 0 && b > 0 && (
                  <>
                    {' '}= <b style={{ color: PARENT }}>{a}</b> + <b style={{ color: PARENT }}>{b}</b>
                  </>
                )}
              </>
            ) : (
              'Rows and places both start at 0. Tap a number.'
            )}
          </span>
        </div>
      </div>
    </div>
  )
}
