import { useState } from 'react'
import { softmaxAt, type SoftmaxSetup } from '../engine/machinePics'
import { Readout } from './Readout'
import { COLORS } from './Square'
import { num, startValues, type Slider } from './Sliders'

export type SoftmaxParams = Omit<SoftmaxSetup, 'sliders'> & { sliders?: Slider[] }

/** Scores become shares that add up to one. */
export function Softmax({ params: p }: { params: SoftmaxParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { scores, shares, out } = softmaxAt(p, vals), row = 42
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${row * p.names.length + 22}`} role="img" aria-label={p.names.map((n, i) => `${n}: score ${num(scores[i], 1)}, share ${num(100 * shares[i], 0)} percent`).join('. ')}>
        <text x={0} y={11} className="svg-text" fontSize={11}>score</text>
        <text x={114} y={11} className="svg-text" fontSize={11}>share</text>
        {p.names.map((n, i) => { const y = 20 + i * row; return (
          <g key={n}>
            <text x={0} y={y + 12} fontSize={13} fontWeight={700} fill="var(--ink)">{n}{p.truth === i ? ' ✓' : ''}</text>
            <text x={0} y={y + 29} className="svg-text" fontSize={12}>{num(scores[i], 1)}</text>
            <rect x={114} y={y + 3} width={180} height={28} rx={6} fill="var(--surface-2)" />
            <rect x={114} y={y + 3} width={Math.max(2, 180 * shares[i])} height={28} rx={6} fill={COLORS[i]} />
            <text x={338} y={y + 22} textAnchor="end" fontSize={13} fontWeight={700} fill="var(--ink)">{num(100 * shares[i], shares[i] < 0.1 ? 1 : 0)}%</text>
          </g>) })}
      </svg>
      {p.truth !== undefined && <div className="plot-legend"><span>✓ what it really is</span></div>}
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
