import { useState } from 'react'
import { GAUGES, ordersAt, ordersSolved, SIGNALS, type OrdersSetup } from '../engine/gut'
import { Goal } from './Goal'

const [X, W, ROW] = [168, 160, 30]
/** Four signals run digestion. Switch one off and see what comes to a stop; or find out which one a patient lacks. */
export function Orders({ params: p }: { params: OrdersSetup }) {
  const [on, setOn] = useState(p.on), o = ordersAt(on), sick = p.patient && ordersAt(p.patient)
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${GAUGES.length * ROW + 6}`} role="img" aria-label={GAUGES.map(([k, name]) => `${name} ${Math.round(o[k])}`).join(', ')}>
        {GAUGES.map(([k, name], i) => { const y = 4 + i * ROW; return (
          <g key={k}>
            <text x={X - 8} y={y + 17} textAnchor="end" className="svg-text" fontSize={11.5} fontWeight={700}>{name}</text>
            <rect x={X} y={y + 4} width={W} height={18} rx={5} fill="var(--surface-2)" />
            <rect x={X} y={y + 4} width={Math.max(2, (W * o[k]) / 100)} height={18} rx={5} fill="var(--plot-1)" style={{ transition: 'width 0.4s' }} />
            {sick && <path d={`M${X + Math.max(2, (W * sick[k]) / 100)},${y}v26`} stroke="var(--plot-2)" strokeWidth={4} strokeLinecap="round" />}
          </g>
        ) })}
      </svg>
      {sick && <div className="plot-legend"><span><i style={{ background: 'var(--plot-1)' }} />your settings</span><span><i style={{ background: 'var(--plot-2)' }} />the patient</span></div>}
      <div className="chips" style={{ margin: '10px 0' }} role="group" aria-label="Signals that work">{SIGNALS.map((name, i) => <button key={name} type="button" className="chip" aria-pressed={!!on[i]} onClick={() => setOn(on.map((v, k) => (k === i ? 1 - v : v)))}>{name} {on[i] ? 'on' : 'off'}</button>)}</div>
      <div className="plot-read" aria-live="polite"><Goal goal={p.goal} solved={ordersSolved(p, on)} /></div>
    </div>
  )
}
