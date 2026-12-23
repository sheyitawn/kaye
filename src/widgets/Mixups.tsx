import { useState } from 'react'
import { mixupsAt, type MixupsSetup } from '../engine/machinePics'
import { Goal } from './Goal'
import { num } from './Sliders'

const VIEWS = ['counts', 'share of each row', 'share of each column', 'only the mistakes']

/** Who is taken for whom: a table you can read in four ways. Tap a square. */
export function Mixups({ params: p }: { params: MixupsSetup }) {
  const [view, setView] = useState(p.view ?? 0), [cell, setCell] = useState<[number, number] | null>(null), t = mixupsAt(p.m, view), n = p.names.length, most = Math.max(...t.flat()), k = 252 / n, L = 84, T = 40, unit = view ? '%' : ''
  const solved = !!p.goal && !!cell && cell[0] === p.goal.cell[0] && cell[1] === p.goal.cell[1], rows = p.m.map((r) => r.reduce((a, b) => a + b, 0)), cols = p.names.map((_, j) => p.m.reduce((a, r) => a + r[j], 0))
  return (
    <div className="plot">
      <div className="chips">{VIEWS.map((v, i) => <button key={v} type="button" className="chip" aria-pressed={view === i} onClick={() => setView(i)}>{v}</button>)}</div>
      <svg viewBox={`0 0 340 ${T + 252 + 4}`} role="group" aria-label="Rows: what it really is. Columns: what the model said.">
        <text x={L} y={12} className="svg-text" fontSize={11}>the model said →</text>
        <text x={0} y={12} className="svg-text" fontSize={11}>really ↓</text>
        {p.names.map((a, j) => <text key={a} x={L + (j + 0.5) * k} y={T - 8} textAnchor="middle" className="svg-text" fontSize={n > 4 ? 9 : 11}>{a}</text>)}
        {p.names.map((a, i) => <text key={a} x={L - 6} y={T + (i + 0.5) * k + 4} textAnchor="end" className="svg-text" fontSize={11}>{a}</text>)}
        {t.flatMap((r, i) => r.map((v, j) => { const mine = cell?.[0] === i && cell[1] === j; return (
          <g key={`${i} ${j}`} tabIndex={0} role="button" aria-label={`Really ${p.names[i]}, called ${p.names[j]}: ${num(v, 0)}${unit}`} style={{ cursor: 'pointer' }} onClick={() => setCell([i, j])} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setCell([i, j]) } }}>
            <rect x={L + j * k + 1.5} y={T + i * k + 1.5} width={k - 3} height={k - 3} rx={5} fill={i === j ? 'var(--plot-2)' : 'var(--plot-1)'} fillOpacity={0.06 + (0.6 * v) / most} stroke={mine ? 'var(--ink)' : 'none'} strokeWidth={2.6} />
            <text x={L + (j + 0.5) * k} y={T + (i + 0.5) * k + 5} textAnchor="middle" fontSize={n > 4 ? 12 : 15} fontWeight={700} fill="var(--ink)">{num(v, 0)}{unit}</text>
          </g>) }))}
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-2)' }} />right</span><span><i style={{ background: 'var(--plot-1)' }} />taken for something else</span></div>
      <div className="plot-read" aria-live="polite"><Goal goal={p.goal} solved={solved} />{cell && <div><span><b>{p.m[cell[0]][cell[1]]}</b> of {rows[cell[0]]} {p.names[cell[0]]} were called {p.names[cell[1]]}. The model said “{p.names[cell[1]]}” <b>{cols[cell[1]]}</b> times.</span></div>}</div>
    </div>
  )
}
