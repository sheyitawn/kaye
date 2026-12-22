import { useState } from 'react'
import { fourSays, fourSolved, type FourSetup } from '../engine/solve'
import { num, Sliders } from './Sliders'
import { useWon } from './useWon'

const ROW = 'var(--plot-1)'
const NULL = 'var(--plot-2)'
const COL = 'var(--plot-3)'
const LEFT = 'var(--ink-3)'
const W = 340
const H = 236

/** The four spaces of a matrix, drawn by their sizes. */
export function Four({ params }: { params: FourSetup }) {
  const [set, setSet] = useState<Record<string, number>>({ m: params.m, n: params.n, r: params.r })
  const { m, n } = set
  const r = Math.min(set.r, m, n)
  const s = fourSays(m, n, r)
  const solved = !!params.goal && fourSolved(params.goal, m, n, r)
  useWon(solved)
  const unit = 170 / Math.max(m, n, 4)
  const tower = (x: number, total: number, low: string, high: string, names: [string, string], where: string) => {
    const top = 26
    const cell = (k: number, color: string) => <rect key={k} x={x} y={top + k * unit + 1.5} width={104} height={unit - 3} rx={6} fill={color} fillOpacity={color === LEFT ? 0.35 : 0.75} />
    // In the middle block, or the one above the middle, so that no gap runs through the words.
    const mid = (from: number, to: number) => top + (Math.floor((from + to - 1) / 2) + 0.5) * unit + 5
    return (
      <g>
        <text x={x + 52} y={16} textAnchor="middle" className="svg-text" fontSize={13} fontWeight={800}>
          {where}
        </text>
        {Array.from({ length: total }, (_, k) => cell(k, k < r ? low : high))}
        {r > 0 && (
          <text x={x + 52} y={mid(0, r)} textAnchor="middle" fontSize={13} fontWeight={800} fill="var(--on-plot, #fff)">
            {names[0]} · {r}
          </text>
        )}
        {total > r && (
          <text x={x + 52} y={mid(r, total)} textAnchor="middle" fontSize={13} fontWeight={800} fill="var(--on-plot, #fff)">
            {names[1]} · {total - r}
          </text>
        )}
      </g>
    )
  }
  const y = 26 + (Math.max(r, 0.6) * unit) / 2
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Row space ${r}, null space ${n - r}, column space ${r}, left null space ${m - r}`}>
        {tower(14, n, ROW, NULL, ['rows', 'null'], `what goes in: ${n}`)}
        {tower(222, m, COL, LEFT, ['columns', 'left null'], `what comes out: ${m}`)}
        {r > 0 && (
          <g stroke="var(--ink-2)" strokeWidth={2.4} fill="none">
            <path d={`M124 ${y}H208`} />
            <path d={`M200 ${y - 6}L210 ${y}L200 ${y + 6}`} />
          </g>
        )}
        {n > r && (
          <g stroke="var(--ink-3)" strokeWidth={1.8} fill="none" strokeDasharray="4 4">
            <path d={`M124 ${26 + ((r + n) / 2) * unit}Q168 ${26 + ((r + n) / 2) * unit} 168 212`} />
          </g>
        )}
        {n > r && (
          <text x={168} y={228} textAnchor="middle" className="svg-text" fontSize={13} fontWeight={800}>
            0
          </text>
        )}
      </svg>
      <Sliders
        sliders={[
          { param: 'm', label: 'Rows (equations)', min: 1, max: 6, step: 1, value: params.m },
          { param: 'n', label: 'Columns (unknowns)', min: 1, max: 6, step: 1, value: params.n },
          { param: 'r', label: 'Rank (pivots)', min: 0, max: Math.min(m, n), step: 1, value: params.r },
        ]}
        values={{ m, n, r }}
        onChange={setSet}
      />
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        <div>
          <span>{s.every ? 'Every b can be reached.' : `Some b can’t be reached: b must pass ${num(m - r, 0)} test${m - r > 1 ? 's' : ''}.`}</span>
          <span>{s.only ? 'Never more than one solution.' : `If there is a solution, ${num(n - r, 0)} unknown${n - r > 1 ? 's are' : ' is'} free.`}</span>
        </div>
      </div>
    </div>
  )
}
