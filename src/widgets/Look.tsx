import { useState } from 'react'
import { lookAt, type ShoreSetup } from '../engine/see'
import { Bottle } from './Bottle'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type LookParams = Omit<ShoreSetup, 'sliders'> & { sliders?: Slider[] }

/** The camera's picture and the chart: one dot in the picture becomes a place on the water. */
export function Look({ params: p }: { params: LookParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, u, v, line, dist, bearing, out } = lookAt(p, vals), k = 170 / s.wide, h = s.high * k, r = Math.max(12, s.dist * 1.25), q = 132 / r, side = dist > 9000 ? 0 : dist * Math.tan((bearing * Math.PI) / 180), far = Math.min(dist, r * 1.08), size = Math.max(9, Math.min(60, (0.3 * 460 * k) / s.dist * 1.6)), pin = (e: number, n: number): [number, number] => [262 + Math.max(-74, Math.min(74, e * q)), 146 - Math.min(140, n * q)], [ax, ay] = pin(s.side, s.dist), [bx, by] = pin(side * (far / Math.max(dist, 0.01)), far)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 178" role="img" aria-label={`Seen ${num(dist, 1)} metres away, really ${num(s.dist, 1)}`}>
        <clipPath id="look-clip"><rect x={3} y={14} width={170} height={h} rx={6} /></clipPath>
        <g clipPath="url(#look-clip)">
          <rect x={3} y={14} width={170} height={h} fill="var(--surface-3)" />
          <rect x={3} y={14 + Math.max(0, line * k)} width={170} height={h} fill="var(--plot-2)" fillOpacity={0.25} />
          <line x1={3} x2={173} y1={14 + (s.high / 2 - (s.wide / 2 / Math.tan((s.view * Math.PI) / 360)) * Math.tan((s.down * Math.PI) / 180)) * k} y2={14 + (s.high / 2 - (s.wide / 2 / Math.tan((s.view * Math.PI) / 360)) * Math.tan((s.down * Math.PI) / 180)) * k} stroke="var(--ink-3)" strokeDasharray="4 3" />
          <Bottle x={3 + u * k} y={14 + v * k - size / 2} h={size} />
          <rect x={3 + u * k - size * 0.3} y={14 + v * k - size * 1.08} width={size * 0.6} height={size * 1.12} fill="none" stroke="var(--plot-1)" strokeWidth={2} />
          <circle cx={3 + u * k} cy={14 + v * k} r={3.4} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={1.2} />
        </g>
        <text x={3} y={10} className="svg-text" fontSize={11}>the picture</text><text x={3} y={158} className="svg-text" fontSize={11}>dashed: where the horizon</text><text x={3} y={170} className="svg-text" fontSize={11}>should be</text>
        <text x={190} y={10} className="svg-text" fontSize={11}>the chart</text>
        <path d="M262,140l8,19h-16z" fill="var(--ink)" /><line x1={262} x2={262} y1={140} y2={14} stroke="var(--edge)" />
        <line x1={262} y1={146} x2={bx} y2={by} stroke="var(--plot-1)" strokeDasharray="4 3" />
        <circle cx={ax} cy={ay} r={6} fill="var(--plot-2)" stroke="var(--surface)" strokeWidth={1.6} /><path d={`M${bx - 6},${by - 6}l12,12m0,-12l-12,12`} stroke="var(--plot-1)" strokeWidth={3} />
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-2)' }} />where it floats</span><span><i style={{ background: 'var(--plot-1)' }} />where the boat thinks it floats</span></div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
