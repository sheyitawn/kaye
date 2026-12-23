import { useState } from 'react'
import { coastAt, coastSolved, type CoastSetup } from '../engine/drawmap'
import type { Pt } from '../engine/plotModels'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type CoastParams = Omit<CoastSetup, 'sliders'> & { sliders?: Slider[] }

/** A way across a bay, as wide as the doubt about where the boat is. It shrinks near a light. */
export function Coast({ params }: { params: CoastParams }) {
  const [set, setSet] = useState(() => startValues(params.sliders ?? [])), [bends, setBends] = useState<Pt[]>(params.bends), q = coastAt(params, bends, set), m = mapper(params.r)
  return (
    <div className="plot">
      <Board r={params.r} snap={1} bare handles={bends.map((b, i) => ({ name: `bend ${i + 1}`, at: b, color: 'var(--plot-1)', move: (v) => setBends(bends.map((o, j) => (j === i ? v : o))) }))} label={`A way of ${num(q.long, 0)} metres; she arrives with a spread of ${num(q.spread, 1)} metres`}>
        {params.lights.map((l, i) => <circle key={i} cx={m.x(l[0])} cy={m.y(l[1])} r={q.s.sight * m.k} fill="var(--plot-2)" fillOpacity={0.12} stroke="var(--plot-2)" strokeOpacity={0.5} />)}
        {q.way.map((w, i) => (i % 2 ? null : <circle key={i} cx={m.x(w.at[0])} cy={m.y(w.at[1])} r={w.sd * m.k} fill="var(--plot-1)" fillOpacity={0.14} />))}
        <path d={q.way.map((w, i) => `${i ? 'L' : 'M'}${m.x(w.at[0]).toFixed(1)},${m.y(w.at[1]).toFixed(1)}`).join('')} fill="none" stroke="var(--plot-1)" strokeWidth={2} />
        {params.lights.map((l, i) => <path key={i} d="M0,-9L2.6,-2.8L9,-2.8L3.9,1.2L5.8,7.5L0,3.7L-5.8,7.5L-3.9,1.2L-9,-2.8L-2.6,-2.8Z" transform={`translate(${m.x(l[0])} ${m.y(l[1])})`} fill="var(--plot-2)" stroke="var(--surface)" strokeWidth={1} />)}
        <path d={`M${m.x(params.to[0])},${m.y(params.to[1] + q.s.door)}V${m.y(params.to[1] + q.s.door) - 16}M${m.x(params.to[0])},${m.y(params.to[1] - q.s.door)}v16`} stroke="var(--ink)" strokeWidth={5} strokeLinecap="round" />
        <circle cx={m.x(params.from[0])} cy={m.y(params.from[1])} r={5.5} fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.4} />
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />way, as wide as the doubt</span>
        <span><i style={{ background: 'var(--plot-2)' }} />light, and how far it helps</span>
        <span><i style={{ background: 'var(--ink)' }} />harbour mouth</span>
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={coastSolved(params, bends, set)} />
        <div>
          <span>length <b>{num(q.long, 0)} m</b></span>
          <span>spread on arrival <b>{num(q.spread, 1)} m</b></span>
          <span>hits the mouth <b>{num(q.safe, 0)}%</b></span>
        </div>
      </div>
    </div>
  )
}
