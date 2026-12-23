import { useState } from 'react'
import type { Pt } from '../engine/plotModels'
import { storiesAt, storiesSolved, type StoriesSetup } from '../engine/where'
import { Goal } from './Goal'
import { Graph, trace } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type StoriesParams = Omit<StoriesSetup, 'sliders'> & { sliders?: Slider[] }

/** Several answers to "where is she?", each with its own bell and weight. */
export function Stories({ params }: { params: StoriesParams }) {
  const [set, setSet] = useState(() => startValues(params.sliders ?? [])), q = storiesAt(params, set), L = params.length
  const bell = (x: number, m: number, s: number) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI))
  const curve = (o: { m: number; s: number; w: number }): Pt[] => trace((x) => o.w * bell(x, o.m, o.s), Math.max(0, o.m - 4 * o.s), Math.min(L, o.m + 4 * o.s), 60)
  const top = Math.max(0.05, ...q.list.map((o) => o.w * bell(o.m, o.m, o.s))) * 1.15
  return (
    <div className="plot">
      <Graph x={[0, L]} y={[0, top]} h={190} xLabel="along the quay, m" yLabel="belief" label={`${q.list.length} stories about where the boat is; the heaviest is off by ${num(q.off, 1)} metres`}>
        {(g) => (
          <>
            {params.lights.map((l) => <g key={l}><path d={g.path([[l, 0], [l, top]])} stroke="var(--plot-2)" strokeWidth={1.2} strokeDasharray="3 4" /><circle cx={g.x(l)} cy={g.y(top) + 7} r={5} fill="var(--plot-2)" /></g>)}
            {q.list.map((o, i) => <path key={i} d={`${g.path(curve(o))}L${g.x(Math.min(L, o.m + 4 * o.s))},${g.y(0)}L${g.x(Math.max(0, o.m - 4 * o.s))},${g.y(0)}Z`} fill="var(--plot-1)" fillOpacity={0.25} stroke="var(--plot-1)" strokeWidth={2} />)}
            {q.list.map((o, i) => (o.w > 0.02 ? <text key={i} x={g.x(o.m)} y={Math.max(g.y(top) + 30, g.y(o.w * bell(o.m, o.m, o.s)) - 5)} textAnchor="middle" className="svg-text halo" fontSize={11} fontWeight={800}>{num(100 * o.w, 0)}%</text> : null))}
            <path d="M-9,-5H4L11,0L4,5H-9Z" fill="var(--ink)" transform={`translate(${g.x(q.at)} ${g.y(0) - 6})`} />
          </>
        )}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />a story, with its weight</span>
        <span><i style={{ background: 'var(--plot-2)' }} />light</span>
        <span><i style={{ background: 'var(--ink)' }} />the boat</span>
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={storiesSolved(params, set)} />
        <div>
          <span>next light ahead <b>{q.saw === undefined ? '–' : `${num(q.saw, 1)} m`}</b></span>
          <span>stories <b>{q.list.length}</b></span>
          <span>heaviest one is off by <b>{num(q.off, 1)} m</b></span>
        </div>
      </div>
    </div>
  )
}
