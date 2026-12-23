import { useState } from 'react'
import { logbookSolved, LOGS, LOG_T, type LogbookSetup } from '../engine/trust'
import { Goal } from './Goal'
import { num } from './Sliders'

const INK = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)', 'var(--violet)'], ROW = 46, X = (t: number) => 6 + (328 * t) / LOG_T
/** Four signals from one trip. Which one went wrong first, and when? */
export function Logbook({ params: p }: { params: LogbookSetup }) {
  const log = LOGS[p.scene], [t, setT] = useState(10), [pick, setPick] = useState(-1), solved = logbookSolved(p, pick, t)
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${4 * ROW + 6}`} role="img" aria-label={`Four signals over ${LOG_T} seconds`}>
        {log.names.map((n, i) => { const [lo, hi] = log.range[i], y = (v: number) => (i + 1) * ROW - 4 - ((ROW - 18) * (Math.max(lo, Math.min(hi, v)) - lo)) / (hi - lo); return (
          <g key={n}>
            <rect x={6} y={i * ROW + 12} width={328} height={ROW - 14} rx={4} fill={pick === i ? 'var(--soft-blue)' : 'var(--surface-2)'} />
            <path d={log.lines[i].map((v, k) => `${k ? 'L' : 'M'}${X(k).toFixed(1)},${y(v).toFixed(1)}`).join('')} fill="none" stroke={INK[i]} strokeWidth={1.8} />
            <text x={8} y={i * ROW + 10} className="svg-text" fontSize={10.5}>{n}</text><text x={334} y={i * ROW + 10} textAnchor="end" className="svg-text" fontSize={10.5}>{num(log.lines[i][Math.round(t)], 1)}{log.units[i] === '%' || log.units[i] === '°' ? '' : ' '}{log.units[i]}</text>
          </g>
        ) })}
        <path d={`M${X(t)},8V${4 * ROW + 4}`} stroke="var(--ink)" strokeWidth={1.8} />
      </svg>
      <label className="plot-slider"><span className="row between small"><span>Your mark</span><strong>{num(t, 0)} s</strong></span><input type="range" min={0} max={LOG_T} step={1} value={t} onChange={(e) => setT(Number(e.target.value))} /></label>
      <div className="small" style={{ margin: '8px 0 5px' }}>What went wrong first?</div>
      <div className="chips">{log.names.map((n, i) => <button key={n} type="button" className="chip" aria-pressed={pick === i} onClick={() => setPick(i)}>{n}</button>)}</div>
      <div className="plot-read" aria-live="polite" style={{ marginTop: 8 }}><Goal goal={p.goal} solved={solved} />{pick >= 0 && !solved && <div><span>{pick === log.first ? 'The right signal. Is the mark where it begins?' : 'That one went wrong, too. But did another go before it?'}</span></div>}</div>
    </div>
  )
}
