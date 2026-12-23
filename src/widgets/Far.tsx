import { useMemo, useState } from 'react'
import { bottle, farAt, turned, type FarSetup } from '../engine/see'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type FarParams = Omit<FarSetup, 'sliders'> & { sliders?: Slider[] }
const INKS = ['var(--plot-2)', 'var(--blue)', 'var(--surface)', 'var(--red)'], S = 150

/** What is left of a bottle in the picture, dot by dot, and where it floats. */
export function Far({ params: p }: { params: FarParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, px, out } = farAt(p, vals), n = Math.max(2, Math.min(60, Math.round(px / 0.72)))
  // The bottle fills 72% of a square of n by n dots; every dot shows the mix of what lies under it.
  const dots = useMemo(() => Array.from({ length: n * n }, (_, q) => { const l = [0, 0, 0, 0]; for (const a of [0.17, 0.5, 0.83]) for (const b of [0.17, 0.5, 0.83]) l[bottle(...turned((((q % n) + a) / n - 0.5) / 0.72, (0.5 - (Math.floor(q / n) + b) / n) / 0.72, s.turn))]++; return l.map((v) => v / 9) }), [n, s.turn])
  const c = S / n, reach = Math.max(12, s.dist * 1.15), k = 150 / reach, half = Math.tan((s.view * Math.PI) / 360)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 178" role="img" aria-label={`The bottle is ${num(px, 0)} dots tall`}>
        <rect x={4} y={4} width={S} height={S} fill="var(--surface-3)" />
        {dots.map((l, q) => <g key={q}>{l.map((v, i) => v > 0 && <rect key={i} x={4 + (q % n) * c} y={4 + Math.floor(q / n) * c} width={c + 0.25} height={c + 0.25} fill={INKS[i]} fillOpacity={i ? v : 0.35 * v} />)}</g>)}
        <rect x={4} y={4} width={S} height={S} fill="none" stroke="var(--ink-3)" />
        <text x={4} y={170} className="svg-text" fontSize={11}>what the network gets</text>
        <path d={`M250,156L${250 - Math.min(84, 150 * half)},${156 - Math.min(150, 84 / half)}${84 / half < 150 ? `V6H334V${156 - 84 / half}` : `H${250 + 150 * half}`}Z`} fill="var(--plot-2)" fillOpacity={0.14} />
        <path d="M250,150l7,16h-14z" fill="var(--ink)" />
        <circle cx={250} cy={156 - s.dist * k} r={5} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={1.5} />
        <line x1={250} x2={250} y1={148} y2={163 - s.dist * k} stroke="var(--ink-3)" strokeDasharray="4 3" />
        <text x={258} y={156 - (s.dist * k) / 2} fontSize={12} fontWeight={700} className="halo" style={{ fill: 'var(--ink)' }}>{num(s.dist, 0)} m</text>
      </svg>
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
