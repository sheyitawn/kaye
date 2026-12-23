import { useState } from 'react'
import { areaOfBlob, cloudsAt, cloudsSolved, type Blob, type CloudsSetup } from '../engine/filters'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { num, Sliders, startValues, withUnit, type Slider } from './Sliders'

export type MeldParams = Omit<CloudsSetup, 'sliders'> & { sliders?: Slider[]; reach: number; names: [string, string]; unit: string }
const [A, B, C] = ['var(--plot-2)', 'var(--plot-3)', 'var(--plot-1)']

/** Two sensors, two clouds about the same spot, and the smaller cloud they make together. */
export function Meld({ params }: { params: MeldParams }) {
  const { reach, names, unit } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const { a, b, blob } = cloudsAt(params, set)
  const m = mapper(reach)
  const oval = (o: Blob, color: string, fill: number, wide: number) => (
    <g key={color}>
      <ellipse cx={m.x(o.at[0])} cy={m.y(o.at[1])} rx={2 * o.long * m.k} ry={Math.max(1, 2 * o.short * m.k)} transform={`rotate(${-o.turn} ${m.x(o.at[0])} ${m.y(o.at[1])})`} fill={color} fillOpacity={fill} stroke={color} strokeWidth={wide} />
      <circle cx={m.x(o.at[0])} cy={m.y(o.at[1])} r={3.5} fill={color} />
    </g>
  )
  return (
    <div className="plot">
      <Board r={reach} snap={1} handles={[]} label={`Together: longest spread ${num(blob.long, 2)} ${unit}`}>
        {oval(a, A, 0.1, 2)}
        {oval(b, B, 0.1, 2)}
        {oval(blob, C, 0.3, 2.6)}
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: A }} />{names[0]}</span>
        <span><i style={{ background: B }} />{names[1]}</span>
        <span><i style={{ background: C }} />together</span>
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={cloudsSolved(params, set)} />
        <div>
          <span>together: longest spread <b>{withUnit(num(blob.long, 2), unit)}</b></span>
          <span>shortest <b>{withUnit(num(blob.short, 2), unit)}</b></span>
          <span>area of one spread <b>{num(areaOfBlob(blob), 1)} {unit}²</b></span>
        </div>
      </div>
    </div>
  )
}
