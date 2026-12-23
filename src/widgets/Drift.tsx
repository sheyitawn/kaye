import { useState } from 'react'
import { driftAt, RAD, type DriftSetup } from '../engine/sea'
import { Arrow, Board, mapper } from './Board'
import { Craft } from './Quays'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type DriftParams = Omit<DriftSetup, 'sliders'> & { sliders?: Slider[] }

/** Speed through the water plus current makes speed over the ground. The arrows are speeds. */
export function Drift({ params }: { params: DriftParams }) {
  const [vals, setVals] = useState(() => startValues(params.sliders ?? [])), q = driftAt(params, vals), r = 2.6, m = mapper(r), s = { head: 0, U: 1.5, ...params.set, ...vals } as Record<string, number>, from: [number, number] = [0, -0.6]
  const add = (a: number[], b: number[]): [number, number] => [a[0] + b[0], a[1] + b[1]], tip = add(from, q.own), end = add(from, q.sum), c = (params.path ?? 0) * RAD
  return (
    <div className="plot">
      <Board r={r} snap={0.1} bare handles={[]} label={`She points to ${num(s.head, 0)} degrees and goes to ${num(q.out.course, 0)}`}>
        {params.path !== undefined && <path d={`M${m.x(from[0] - 4 * Math.sin(c))},${m.y(from[1] - 4 * Math.cos(c))}L${m.x(from[0] + 5 * Math.sin(c))},${m.y(from[1] + 5 * Math.cos(c))}`} stroke="var(--ink)" strokeWidth={1.8} strokeDasharray="6 5" />}
        {params.reach && <circle cx={m.x(from[0] + q.flow[0])} cy={m.y(from[1] + q.flow[1])} r={s.U * m.k} fill="var(--plot-1)" fillOpacity={0.1} stroke="var(--plot-1)" strokeOpacity={0.5} />}
        <Arrow r={r} from={from} to={tip} color="var(--plot-1)" />
        <Arrow r={r} from={tip} to={end} color="var(--plot-3)" />
        <Arrow r={r} from={from} to={end} color="var(--ink)" wide={4} />
        <Craft at={[from[0], from[1], s.head * RAD]} m={m} size={1.5} color="var(--plot-1)" />
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />through the water, where she points</span>
        <span><i style={{ background: 'var(--plot-3)' }} />current</span>
        <span><i style={{ background: 'var(--ink)' }} />over the ground</span>
        {params.reach && <span>circle: every speed she can reach</span>}
      </div>
      <Readout p={params} out={q.out} vals={vals} onVals={setVals} />
    </div>
  )
}
