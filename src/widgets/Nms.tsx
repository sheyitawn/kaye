import { useState } from 'react'
import { nmsAt, type NmsSetup } from '../engine/see'
import { Bottle, Water } from './Bottle'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type NmsParams = Omit<NmsSetup, 'sliders'> & { sliders?: Slider[] }
const K = 34

/** Many guesses for a few bottles. Two sliders decide who stays. */
export function Nms({ params: p }: { params: NmsParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { kept, out } = nmsAt(p, vals)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 238" role="img" aria-label={`${kept.length} boxes left`}>
        <Water w={340} h={238} id="nms-water" />
        {p.things.map((t, i) => <Bottle key={i} x={((t[0] + t[2]) / 2) * K} y={((t[1] + t[3]) / 2) * K} h={(t[3] - t[1]) * K * 0.96} turn={0} />)}
        {p.guesses.map((g, i) => ({ g, i, on: kept.includes(i) })).sort((a, b) => +a.on - +b.on).map(({ g, i, on }) => <g key={i}><rect x={g.box[0] * K} y={g.box[1] * K} width={(g.box[2] - g.box[0]) * K} height={(g.box[3] - g.box[1]) * K} fill={on ? 'var(--plot-1)' : 'none'} fillOpacity={0.1} stroke={on ? 'var(--plot-1)' : 'var(--ink-3)'} strokeWidth={on ? 2.8 : 1} strokeDasharray={on ? undefined : '3 4'} strokeOpacity={on ? 1 : 0.7} />{on && <text x={g.box[0] * K + 3} y={Math.max(12, g.box[1] * K - 4)} fontSize={12} fontWeight={800} className="halo" style={{ fill: 'var(--ink)' }}>{g.score.toFixed(2)}</text>}</g>)}
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-1)' }} />stays</span><span><i style={{ background: 'var(--ink-3)' }} />thrown away</span></div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
