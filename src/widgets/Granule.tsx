import { useState } from 'react'
import { granuleAt, granuleSolved, type GranuleSetup } from '../engine/sugar'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type GranuleParams = Omit<GranuleSetup, 'sliders'> & { sliders: Slider[] }
/** Chains of starch in a grain: lined up when raw, loose when cooked, partly lined up again in the cold. */
export function Granule({ params: p }: { params: GranuleParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders)), { melted, order, out } = granuleAt(p, vals), N = 9
  // Some chains find each other again in the cold, the others stay loose.
  const loose = (i: number) => (order >= 1 ? 0 : i % 3 === 1 ? Math.max(0, melted - (order - (1 - melted)) * 2.6) : melted)
  const wave = (i: number) => { const w = loose(i), y0 = 24 + i * 16, y1 = 24 + ((i * 5) % N) * 16; return Array.from({ length: 61 }, (_, k) => { const u = k / 60, swing = w * (17 * Math.sin(u * 9 + i * 2.1) + 9 * Math.sin(u * 17 + i * 1.3)); return `${k ? 'L' : 'M'}${(24 + u * 292).toFixed(1)},${(y0 + (y1 - y0) * u * w * 0.55 + swing).toFixed(1)}` }).join('') }
  return (
    <div className="plot">
      <svg viewBox="0 0 340 178" role="img" aria-label={melted < 0.1 ? 'Chains lie side by side' : order > 0.15 ? 'Some chains have lined up again' : 'The chains float loose'}>
        <rect x={4} y={4} width={332} height={170} rx={22} fill="var(--soft-blue)" opacity={0.25 + 0.75 * melted} />
        {Array.from({ length: N }, (_, i) => <path key={i} d={wave(i)} fill="none" stroke={melted > 0.5 && loose(i) < 0.55 ? 'var(--plot-2)' : 'var(--plot-1)'} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />)}
        {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={20 + ((i * 73) % 300)} cy={18 + ((i * 41) % 146)} r={2.6} fill="var(--plot-3)" opacity={melted * 0.9} />)}
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-1)' }} />chain of starch</span><span><i style={{ background: 'var(--plot-2)' }} />lined up again</span><span><i style={{ background: 'var(--plot-3)', width: 6, height: 6, borderRadius: 3 }} />water</span></div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} solved={p.goal ? granuleSolved(p, vals) : undefined} />
    </div>
  )
}
