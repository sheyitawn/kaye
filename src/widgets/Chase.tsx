import { useMemo, useState } from 'react'
import { chaseAt, type ChaseSetup } from '../engine/sea'
import type { Pt } from '../engine/plotModels'
import { Board, mapper } from './Board'
import { Craft } from './Quays'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type ChaseParams = Omit<ChaseSetup, 'sliders'> & { sliders?: Slider[] }

/** The boat goes for something that drifts: straight at it, or at where it will be. */
export function Chase({ params }: { params: ChaseParams }) {
  const [vals, setVals] = useState(() => startValues(params.sliders ?? [])), key = JSON.stringify(vals), q = useMemo(() => chaseAt(params, JSON.parse(key)), [params, key]), { r } = params, m = mapper(r), [t, controls] = useFilm(q.film.at(-1)!.t, 5, 1e9)
  const past = q.film.filter((f) => f.t <= t + 1e-6), now = past.at(-1)!, line = (l: Pt[]) => l.map((v, i) => `${i ? 'L' : 'M'}${m.x(v[0]).toFixed(1)},${m.y(v[1]).toFixed(1)}`).join('')
  return (
    <div className="plot">
      <Board r={r} snap={1} bare handles={[]} label={q.out.caught ? `She gets there after ${num(q.out.time, 0)} seconds` : 'She doesn’t get there'}>
        {past.filter((_, i) => i % 16 === 0).map((f) => <path key={f.t} d={line([f.boat, f.target])} stroke="var(--ink-3)" strokeOpacity={0.5} strokeWidth={1} />)}
        <path d={line(past.map((f) => f.target))} fill="none" stroke="var(--plot-2)" strokeWidth={2} strokeDasharray="4 4" />
        <path d={line(past.map((f) => f.boat))} fill="none" stroke="var(--plot-1)" strokeWidth={2.6} />
        <circle cx={m.x(now.target[0])} cy={m.y(now.target[1])} r={6} fill="var(--plot-2)" stroke="var(--surface)" strokeWidth={1.6} />
        <Craft at={[now.boat[0], now.boat[1], now.h]} m={m} />
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />boat</span>
        <span><i style={{ background: 'var(--plot-2)' }} />what drifts</span>
        <span><i style={{ background: 'var(--ink-3)' }} />line of sight, every 4 s</span>
      </div>
      {controls}
      <Readout p={params} out={q.out} vals={vals} onVals={setVals} />
    </div>
  )
}
