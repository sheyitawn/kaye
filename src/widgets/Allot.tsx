import { useState } from 'react'
import { allotAt, allotSolved, type AllotSetup } from '../engine/studies'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type AllotParams = Omit<AllotSetup, 'sliders'> & { sliders: Slider[] }
const L = 12, W = 316, H = 54
/** Who ends up in which group? One pair of bars for each thing in which people differ. */
export function Allot({ params: p }: { params: AllotParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders)), { share, gaps, out } = allotAt(p, vals), k = (W - 40) / 100
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${p.traits.length * H + 4}`} role="img" aria-label={p.traits.map((t, i) => `${t.name}: ${num(share[i][0], 0)} percent against ${num(share[i][1], 0)}`).join('. ')}>
        {p.traits.map((t, i) => (
          <g key={t.name} transform={`translate(0 ${i * H})`}>
            <text x={L} y={13} className="svg-text" fontSize={12} fontWeight={800}>{t.name}{t.secret ? ' (nobody asked)' : ''}</text>
            <text x={L + W} y={13} textAnchor="end" className="svg-text" fontSize={11}>{num(gaps[i], 0)} points apart</text>
            {share[i].map((v, j) => <g key={j}><rect x={L} y={19 + j * 14} width={W - 40} height={11} rx={3} fill="var(--surface-2)" /><rect x={L} y={19 + j * 14} width={v * k} height={11} rx={3} fill={j ? 'var(--plot-2)' : 'var(--plot-1)'} opacity={t.secret ? 0.55 : 1} /><text x={L + W} y={28 + j * 14} textAnchor="end" className="svg-text" fontSize={11}>{num(v, 0)}%</text></g>)}
          </g>
        ))}
      </svg>
      <div className="plot-legend">{p.groups.map((g, j) => <span key={g}><i style={{ background: j ? 'var(--plot-2)' : 'var(--plot-1)' }} />{g}</span>)}</div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} solved={p.goal ? allotSolved(p, vals) : undefined} />
    </div>
  )
}
