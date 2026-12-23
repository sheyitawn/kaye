import { useState } from 'react'
import { stacksAt, stacksSolved, type StacksSetup } from '../engine/longrun'
import { Goal } from './Goal'
import { num } from './Sliders'

export type StacksParams = StacksSetup & {
  /** What one counter is: "reading". */
  what: string
}
const [ON, DOT, THIRD] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']
const [W, FLOOR, R] = [340, 186, 7.5]

/** Counters that you move between columns: values on a line, or chances. */
export function Stacks({ params }: { params: StacksParams }) {
  const { names, mode, truth } = params
  const all = params.start.reduce((a, b) => a + b, 0)
  const [count, setCount] = useState(params.start)
  const hand = all - count.reduce((a, b) => a + b, 0)
  const s = stacksAt(params, count)
  const full = hand === 0
  const chances = mode === 'surprise' || mode === 'belief'
  const wide = (W - 16) / names.length
  const mid = (i: number) => 8 + wide * (i + 0.5)
  const change = (i: number, by: number) => setCount(count.map((c, j) => (j === i ? c + by : c)))
  // Two counters side by side once a column gets high.
  const pair = Math.min(R * 2 + 2, wide / 2 - 1)
  const spot = (i: number, k: number) => (all > 9 ? { x: mid(i) + (k % 2 ? 0.5 : -0.5) * pair, y: FLOOR - R - 1 - Math.floor(k / 2) * (R * 2 + 1) } : { x: mid(i), y: FLOOR - R - 1 - k * (R * 2 + 1) })
  // Where the average lies between the columns, for evenly spaced values.
  const at = params.at
  const place = (v: number) => mid(0) + ((v - at![0]) / (at![at!.length - 1] - at![0])) * (mid(names.length - 1) - mid(0))
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} 206`} role="img" aria-label={names.map((n, i) => `${n}: ${count[i]}`).join(', ')}>
        <path d={`M6,${FLOOR}H${W - 6}`} stroke="var(--ink-3)" strokeWidth={1.4} />
        {names.map((n, i) => (
          <g key={n}>
            {!chances && s.out[i] && full && <rect x={mid(i) - wide / 2 + 1} y={26} width={wide - 2} height={FLOOR - 26} rx={8} fill={DOT} fillOpacity={0.13} />}
            {truth && <path d={`M${mid(i) - wide * 0.36},${FLOOR - truth[i] * all * (R * 2 + 1)}h${wide * 0.72}`} stroke={DOT} strokeWidth={3} strokeLinecap="round" />}
            {Array.from({ length: count[i] }, (_, k) => (
              <circle key={k} cx={spot(i, k).x} cy={spot(i, k).y} r={R} fill={ON} stroke="var(--surface)" strokeWidth={1.4} />
            ))}
            <text x={mid(i)} y={201} textAnchor="middle" className="svg-text" fontSize={names.length > 7 ? 10 : 12}>
              {n}
            </text>
            {chances && full && (
              <text x={mid(i)} y={14} textAnchor="middle" className="svg-text" fontSize={10.5}>
                {count[i] ? `${num(Math.log2(1 / s.share[i]), Number.isInteger(Math.log2(1 / s.share[i])) ? 0 : 2)} ${Math.log2(1 / s.share[i]) === 1 ? 'bit' : 'bits'}` : '∞ bits'}
              </text>
            )}
          </g>
        ))}
        {!chances && full && (
          <g>
            <path d={`M${place(s.mean)},${FLOOR + 1}l-6,8h12Z`} fill={THIRD} />
            {mode === 'beyond' && s.sd > 0 && [-1, 1].map((d) => { const x = place(s.mean + d * (params.from ?? 2) * s.sd); return x > 4 && x < W - 4 && <path key={d} d={`M${x},22V${FLOOR}`} stroke={DOT} strokeWidth={1.8} strokeDasharray="4 4" /> })}
          </g>
        )}
      </svg>
      <div className="row center" style={{ gap: 0, padding: '0 2.4%' }}>
        {names.map((n, i) => (
          <span key={n} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
            <button type="button" className="btn small" style={{ padding: 0, width: '86%', maxWidth: 48, minWidth: 0, minHeight: 34 }} aria-label={`One ${params.what} more at ${n}`} disabled={!hand} onClick={() => change(i, 1)}>
              +
            </button>
            <button type="button" className="btn small ghost" style={{ padding: 0, width: '86%', maxWidth: 48, minWidth: 0, minHeight: 34 }} aria-label={`One ${params.what} fewer at ${n}`} disabled={!count[i]} onClick={() => change(i, -1)}>
              −
            </button>
          </span>
        ))}
      </div>
      <div className="plot-legend">
        <span>
          <i style={{ background: ON }} />
          {mode === 'belief' ? 'what you believe' : `one ${params.what}`}
        </span>
        {truth && (
          <span>
            <i style={{ background: DOT }} />
            the truth
          </span>
        )}
        {!chances && (
          <span>
            <i style={{ background: THIRD }} />
            average
          </span>
        )}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={stacksSolved(params, count)} />
        <div>{full ? chances ? (
          <>
            <span>
              surprise on average <b style={{ color: ON }}>{Number.isFinite(s.average) ? `${num(s.average, 3)} bits` : 'without end'}</b>
            </span>
            {truth && (
              <span>
                at the least <b style={{ color: DOT }}>{num(s.least, 3)}</b>
              </span>
            )}
          </>
        ) : (
          <>
            <span>
              average <b>{num(s.mean, 2)}</b>
            </span>
            {mode === 'beyond' && (
              <span>
                spread <b>{num(s.sd, 2)}</b>
              </span>
            )}
            <span>
              {mode === 'beyond' ? `at least ${params.from ?? 2} spreads off` : `${params.from} or more`} <b style={{ color: DOT }}>{num(100 * s.beyond, 1)}%</b>
            </span>
            <span>
              limit <b>{num(100 * s.limit, 1)}%</b>
            </span>
          </>
        ) : (
          <span>
            in your hand: <b>{hand}</b>. Put {hand === 1 ? 'it' : 'them'} down.
          </span>
        )}</div>
      </div>
    </div>
  )
}
