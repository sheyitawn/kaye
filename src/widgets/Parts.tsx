import { useState } from 'react'
import { partOf, partsSolved, partsStart, type PartsSetup, type Wires } from '../engine/steerPics'
import { play } from '../ui/sound'
import { Goal } from './Goal'
import { num } from './Sliders'

export type PartsParams = PartsSetup & { /** Say of each box what it is. */ tell?: boolean }

/** States as boxes between the order and the sensor. Tap a wire to cut or join it. */
export function Parts({ params }: { params: PartsParams }) {
  const [w, setW] = useState<Wires>(() => partsStart(params))
  const n = params.states.length, step = 56, H = n * step + 14
  const flip = (i: number, k: 'in' | 'out') => { play('select'); setW(w.map((q, j) => (j === i ? { ...q, [k]: !q[k] } : q))) }
  const y = (i: number) => 34 + i * step, mid = (y(0) + y(n - 1)) / 2
  const shows = params.states.filter((_, i) => w[i].in && w[i].out)
  const wire = (i: number, k: 'in' | 'out') => {
    const on = w[i][k], fixed = params.states[i].fixed?.includes(k), [a, b] = k === 'in' ? [44, 104] : [236, 296], c = (a + b) / 2
    const body = <path d={on ? `M${a},${mid}C${c},${mid} ${c},${y(i)} ${b},${y(i)}` : k === 'in' ? `M${b - 14},${y(i)}H${b}` : `M${a},${y(i)}h14`} fill="none" stroke={on ? 'var(--plot-1)' : 'var(--line)'} strokeWidth={on ? 2.6 : 3} strokeLinecap="round" />
    // The outgoing wires run from the box to the sensor, so their bend is the other way round.
    const line = k === 'in' || !on ? body : <path d={`M${a},${y(i)}C${c},${y(i)} ${c},${mid} ${b},${mid}`} fill="none" stroke="var(--plot-1)" strokeWidth={2.6} strokeLinecap="round" />
    if (fixed) return <g key={k + i}>{line}</g>
    const at = k === 'in' ? 86 : 254
    return (
      <g key={k + i} role="button" tabIndex={0} aria-pressed={on} aria-label={`Wire ${k === 'in' ? 'from the order to' : 'to the sensor from'} ${params.states[i].name}`} style={{ cursor: 'pointer' }} onClick={() => flip(i, k)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(i, k) } }}>
        {line}
        <rect x={at - 22} y={y(i) - 22} width={44} height={44} fill="transparent" />
        <circle cx={at} cy={y(i)} r={8} fill={on ? 'var(--plot-1)' : 'var(--surface)'} stroke={on ? 'var(--surface)' : 'var(--ink-3)'} strokeWidth={2} />
      </g>
    )
  }
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${H}`} role="group" aria-label="States between the order and the sensor">
        {params.states.map((_, i) => [wire(i, 'in'), wire(i, 'out')])}
        <rect x={2} y={mid - 16} width={42} height={32} rx={8} fill="var(--ink-2)" />
        <text x={23} y={mid + 5} textAnchor="middle" fontSize={12} fontWeight={800} fill="var(--surface)">order</text>
        <rect x={296} y={mid - 16} width={42} height={32} rx={8} fill="var(--ink-2)" />
        <text x={317} y={mid + 5} textAnchor="middle" fontSize={11} fontWeight={800} fill="var(--surface)">sensor</text>
        {params.states.map((s, i) => {
          const on = w[i].in && w[i].out
          return (
            <g key={s.name}>
              <rect x={104} y={y(i) - 21} width={132} height={42} rx={10} fill="var(--surface)" stroke={on ? 'var(--plot-1)' : 'var(--line)'} strokeWidth={2.4} />
              <text x={170} y={y(i) - 3} textAnchor="middle" className="svg-text" fontSize={12.5} fontWeight={800}>{s.name}</text>
              <text x={170} y={y(i) + 13} textAnchor="middle" className="svg-text" fontSize={10.5}>{params.tell ? partOf(w[i]) : `pole ${num(s.pole, Number.isInteger(s.pole) ? 0 : 1)}`}</text>
            </g>
          )
        })}
      </svg>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={partsSolved(params, w)} />
        <div><span>from outside you see <b>{shows.length ? `${shows.length === 1 ? 'the pole' : 'the poles'} ${shows.map((s) => num(s.pole, Number.isInteger(s.pole) ? 0 : 1)).join(', ')}` : 'nothing'}</b></span></div>
      </div>
    </div>
  )
}
