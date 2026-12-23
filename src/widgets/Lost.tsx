import { useState } from 'react'
import { lookWorth, lostAt, lostSolved, type LostSetup } from '../engine/evidence'
import { Goal } from './Goal'
import { num } from './Sliders'

export type LostParams = LostSetup & { /** Names of the kinds of square, if `see` differs. */ kinds?: { name: string; see: number }[]; worth?: 'chance' | 'bits' }
const W = 340

/** Something floats in one of these squares. Every tap is a look that finds nothing: the square loses belief, all others win some. */
export function Lost({ params }: { params: LostParams }) {
  const { wide, prior, see, kinds, worth = 'chance' } = params
  const [looked, setLooked] = useState<number[]>([])
  const s = lostAt(params, looked)
  const high = prior.length / wide
  const a = (W - 8) / wide
  const h = Math.min(a, 58)
  const top = Math.max(...s.bel)
  const deep = (i: number) => !!kinds && typeof see !== 'number' && see[i] === kinds[1]?.see
  const look = (i: number) => setLooked([...looked, i])
  const last = looked.at(-1)
  const before = lostAt(params, looked.slice(0, -1))
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${high * h + 8}`} role="group" aria-label={`${prior.length} squares, ${looked.length} looks so far`}>
        {s.bel.map((b, i) => {
          const [x, y] = [4 + (i % wide) * a, 4 + Math.floor(i / wide) * h]
          const n = looked.filter((k) => k === i).length
          return (
            <g key={i} tabIndex={0} role="button" className="board-handle" aria-label={`Square ${i + 1}: ${num(100 * b, 0)} percent, looked ${n} times`} onClick={() => look(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); look(i) } }}>
              <rect x={x + 1.5} y={y + 1.5} width={a - 3} height={h - 3} rx={6} fill="var(--surface)" stroke={i === last ? 'var(--plot-3)' : 'var(--line)'} strokeWidth={i === last ? 2.6 : 1.4} />
              <rect x={x + 1.5} y={y + 1.5} width={a - 3} height={h - 3} rx={6} fill="var(--plot-1)" fillOpacity={0.08 + 0.72 * (b / top)} />
              {deep(i) && <path d={`M${x + 8},${y + h - 9}q5,-5 10,0t10,0t10,0`} fill="none" stroke="var(--plot-2)" strokeWidth={2.4} />}
              <text x={x + a / 2} y={y + h / 2 + 4} textAnchor="middle" className="svg-text halo" fontSize={12} fontWeight={700}>{num(100 * b, b < 0.0995 ? 1 : 0)}%</text>
              {n > 0 && <text x={x + a - 7} y={y + 15} textAnchor="end" className="svg-text halo" fontSize={10}>{n}×</text>}
            </g>
          )
        })}
      </svg>
      {kinds && (
        <div className="plot-legend">
          {kinds.map((k, i) => <span key={k.name}>{i === 1 && <i style={{ background: 'var(--plot-2)' }} />}{k.name}: a look sees it {num(100 * k.see, 0)}% of the time</span>)}
        </div>
      )}
      <div className="row center">
        <button type="button" className="btn small ghost" disabled={!looked.length} onClick={() => setLooked([])}>Start again</button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={lostSolved(params, looked)} />
        <div>
          <span>looks <b>{looked.length}{params.goal && ` of ${params.goal.looks}`}</b></span>
          <span>found by now with a chance of <b>{num(100 * s.found, 1)}%</b></span>
          <span>doubt <b>{num(s.bits, 2)} bits</b></span>
          {last !== undefined && <span>your last look was worth <b>{worth === 'bits' ? `${num(lookWorth(params, before.bel, last).bits, 2)} bits` : `${num(100 * lookWorth(params, before.bel, last).chance, 1)}%`}</b></span>}
        </div>
      </div>
    </div>
  )
}
