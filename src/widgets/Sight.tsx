import { useState } from 'react'
import { sightAt, type SightSetup } from '../engine/see'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type SightParams = Omit<SightSetup, 'sliders'> & { sliders?: Slider[] }

/** One neuron on top, and everything below that can reach it. */
export function Sight({ params: p }: { params: SightParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, rows, out } = sightAt(p, vals), low = rows[0], half = Math.max(4, (low.at(-1)! - low[0]) / 2), k = Math.min(20, 150 / half), row = Math.min(52, 150 / s.layers), top = 22, spread = rows.map((_, l) => s.step ** l)
  const x = (l: number, v: number) => 170 + v * spread[l] * k, y = (l: number) => top + (rows.length - 1 - l) * row
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${top + (rows.length - 1) * row + 34}`} role="img" aria-label={`One output sees ${out.sees} inputs`}>
        {rows.slice(1).map((r, l) => r.map((v) => Array.from({ length: s.k }, (_, i) => { const hole = s.gap ? 2 ** l : 1, w = v * s.step + (i - (s.k - 1) / 2) * hole; return <line key={`${l} ${v} ${i}`} x1={x(l + 1, v)} y1={y(l + 1)} x2={x(l, w)} y2={y(l)} stroke="var(--plot-1)" strokeOpacity={0.45} strokeWidth={1.4} /> })))}
        {rows.map((r, l) => <g key={l}>{Array.from({ length: Math.floor(160 / (k * spread[l])) * 2 + 1 }, (_, i) => i - Math.floor(160 / (k * spread[l]))).map((v) => <circle key={v} cx={x(l, v)} cy={y(l)} r={Math.max(1.6, Math.min(6, k * 0.34))} fill={r.includes(v) ? 'var(--plot-1)' : 'var(--edge)'} />)}</g>)}
        <path d={`M${x(0, low[0]) - 5},${y(0) + 11}v5H${x(0, low.at(-1)!) + 5}v-5`} fill="none" stroke="var(--ink)" strokeWidth={1.8} />
        <text x={170} y={y(0) + 30} textAnchor="middle" fontSize={12} fontWeight={700} style={{ fill: 'var(--ink)' }}>{out.sees} dots of the picture</text>
      </svg>
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
