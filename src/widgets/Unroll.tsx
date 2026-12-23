import { useState } from 'react'
import { unrollAt, type UnrollSetup } from '../engine/machinePics'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type UnrollParams = Omit<UnrollSetup, 'sliders'> & { sliders?: Slider[] }
const tint = (v: number) => `color-mix(in srgb, var(--plot-1) ${Math.round(100 * v)}%, var(--plot-2))`

/** A rolled-up sheet, seen from the side. Press it flat, or unroll it: who stays a neighbour of whom? */
export function Unroll({ params: p }: { params: UnrollParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, at, flat, along, out } = unrollAt(p, vals), k = 32, lo = Math.min(...flat), hi = Math.max(...flat), a = (s.angle * Math.PI) / 180
  return (
    <div className="plot">
      <svg viewBox="0 0 340 344" role="img" aria-label={`Above the sheet, below its points on one line. ${Math.round(out.kept)} percent of the neighbours stay neighbours`}>
        {!s.way && <line x1={170 - 150 * Math.cos(a)} y1={150 + 150 * Math.sin(a)} x2={170 + 150 * Math.cos(a)} y2={150 - 150 * Math.sin(a)} stroke="var(--ink-3)" strokeWidth={1.6} strokeDasharray="5 4" />}
        <path d={`M${at.map(([x, y]) => `${170 + k * x},${150 - k * y}`).join('L')}`} fill="none" stroke="var(--edge)" strokeWidth={2} />
        {at.map(([x, y], i) => <circle key={i} cx={170 + k * x} cy={150 - k * y} r={5} fill={tint(along[i])} stroke="var(--surface)" strokeWidth={1} />)}
        <text x={0} y={314} className="svg-text" fontSize={11}>on one line</text>
        <line x1={10} x2={330} y1={330} y2={330} stroke="var(--edge)" strokeWidth={1.4} />
        {flat.map((v, i) => <rect key={i} x={10 + (320 * (v - lo)) / (hi - lo) - 1.4} y={320} width={2.8} height={20} fill={tint(along[i])} />)}
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-2)' }} />inner end</span><span><i style={{ background: 'var(--plot-1)' }} />outer end</span></div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
