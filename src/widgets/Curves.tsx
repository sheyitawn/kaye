import { useState } from 'react'
import { curvesAt, RAD, type CurvesSetup } from '../engine/sea'
import type { Pt } from '../engine/plotModels'
import { Board, mapper } from './Board'
import { Craft } from './Quays'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type CurvesParams = Omit<CurvesSetup, 'sliders'> & { sliders?: Slider[] }
const NAMES = ['left, straight, left', 'right, straight, right', 'left, straight, right', 'right, straight, left', 'right, left, right', 'left, right, left']

/** From one place and heading to another with a smallest turning circle: the six curves, and the shortest. */
export function Curves({ params }: { params: CurvesParams }) {
  const { r, snap } = params, [vals, setVals] = useState(() => startValues(params.sliders ?? [])), [to, setTo] = useState<Pt>([params.to[0], params.to[1]]), p = { ...params, to: [to[0], to[1], params.to[2]] as [number, number, number] }, q = curvesAt(p, vals), m = mapper(r), h1 = (vals.h1 ?? params.set?.h1 ?? params.to[2]) * RAD
  const line = (l: Pt[]) => l.map((v, i) => `${i ? 'L' : 'M'}${m.x(v[0]).toFixed(1)},${m.y(v[1]).toFixed(1)}`).join('')
  return (
    <div className="plot">
      <Board r={r} snap={snap ?? 1} bare handles={snap ? [{ name: 'the goal', at: to, color: 'var(--plot-2)', move: (v) => setTo([v[0], v[1]]) }] : []} label={`The curve shown is ${num(q.shown.long, 1)} metres long, the shortest ${num(q.best.long, 1)}`}>
        {q.all.map((c) => c.pts.length > 0 && c !== q.shown && <path key={c.type} d={line(c.pts)} fill="none" stroke="var(--ink-3)" strokeOpacity={0.4} strokeWidth={1.2} />)}
        {q.shown.pts.length > 0 && <path d={line(q.shown.pts)} fill="none" stroke="var(--plot-1)" strokeWidth={3} />}
        <Craft at={[params.from[0], params.from[1], params.from[2] * RAD]} m={m} size={1.3} />
        <Craft at={[to[0], to[1], h1]} m={m} size={1.3} color="var(--plot-2)" ghost />
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />{NAMES[q.all.indexOf(q.shown)]}{q.shown.pts.length ? '' : ': not possible here'}</span>
        <span><i style={{ background: 'var(--plot-2)' }} />the goal{snap ? ' (drag it)' : ''}</span>
      </div>
      <Readout p={params} out={q.out} vals={vals} onVals={setVals} />
    </div>
  )
}
