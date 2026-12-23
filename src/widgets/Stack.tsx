import { useState } from 'react'
import { piles, stackSolved, type StackSetup } from '../engine/numbers'
import { Goal } from './Goal'
import { tidy } from './Graph'

const W = 340
const ON = 'var(--plot-1)'

/** Give each outcome its number. The outcomes with the same number pile up, and that's the distribution. */
export function Stack({ params }: { params: StackSetup }) {
  const { names, mass, max } = params
  const [numbers, setNumbers] = useState(names.map(() => 0))
  const solved = stackSolved(params, numbers)
  const cols = params.cols ?? Math.min(6, names.length)
  const cell = Math.min(W / cols, 62)
  const left = (W - cols * cell) / 2
  const rows = Math.ceil(names.length / cols)
  const high = piles(numbers, mass, max)
  const tap = (i: number) => setNumbers(numbers.map((x, k) => (k === i ? (x + 1) % (max + 1) : x)))
  const base = 132
  const wide = Math.min(62, (W - 20) / (max + 1))
  const from = (W - wide * (max + 1)) / 2
  // The highest pile the right answer makes sets the scale, so the bars keep their size.
  const top = Math.max(...piles(params.want, mass, max), ...high)
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${rows * cell + 4}`} role="group" aria-label="Outcomes. Tap one to change its number.">
        {names.map((n, i) => {
          const [x, y] = [left + ((i % cols) + 0.5) * cell, 2 + (Math.floor(i / cols) + 0.5) * cell]
          return (
            <g key={i} role="button" tabIndex={0} aria-label={`${n}: ${numbers[i]}`} style={{ cursor: 'pointer' }} onClick={() => tap(i)} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tap(i) } }}>
              <circle cx={x} cy={y} r={cell / 2 - 2.5} fill={ON} fillOpacity={0.12 + (0.55 * numbers[i]) / max} stroke="var(--edge)" strokeWidth={2} />
              <text x={x} y={y - 4} textAnchor="middle" className="svg-text" fontSize={Math.min(12, (cell - 8) / (0.56 * n.length))} fontWeight={700}>
                {n}
              </text>
              <text x={x} y={y + 15} textAnchor="middle" className="svg-text" fontSize={17} fontWeight={800} style={{ fill: 'var(--ink)' }}>
                {numbers[i]}
              </text>
            </g>
          )
        })}
      </svg>
      <svg viewBox={`0 0 ${W} ${base + 20}`} role="img" aria-label={high.map((p, v) => `${v}: ${tidy(p, 3)}`).join(', ')}>
        <path d={`M8,${base}H${W - 8}`} stroke="var(--ink-3)" strokeWidth={1.2} />
        {high.map((p, v) => {
          const h = ((base - 22) * p) / top
          const x = from + (v + 0.5) * wide
          return (
            <g key={v}>
              <rect x={x - wide * 0.36} y={base - h} width={wide * 0.72} height={h} rx={3} fill={ON} fillOpacity={0.62} style={{ transition: 'all 0.25s' }} />
              {p > 0 && (
                <text x={x} y={base - h - 5} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={800} style={{ fill: 'var(--ink)' }}>
                  {tidy(p, 3)}
                </text>
              )}
              <text x={x} y={base + 15} textAnchor="middle" className="svg-text" fontSize={12} fontWeight={700}>
                {v}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>Below: the chance of each {params.what}.</span>
        </div>
      </div>
    </div>
  )
}
