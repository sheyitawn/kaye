import { useMemo, useState } from 'react'
import { relaxAt, relaxSolved, type RelaxSetup } from '../engine/turns'
import type { Pose } from '../engine/bends'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type RelaxParams = Omit<RelaxSetup, 'sliders'> & { sliders?: Slider[]; x: [number, number]; y: [number, number] }

/** A trip around the block, from wheels that lie a little. One spring says: this is where I began. */
export function Relax({ params }: { params: RelaxParams }) {
  const { x, y } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const s = useMemo(() => relaxAt(params, set), [params, set])
  const all: Record<string, number> = { loop: 0.1, ...params.set, ...set }
  const flat = (l: Pose[]) => l.map((q): Pt => [q[0], q[1]])
  return (
    <div className="plot">
      <Graph x={x} y={y} square label={`The end misses the start by ${num(s.gap, 1)} metres`} xLabel="metres">
        {(g) => (
          <g fill="none" strokeLinejoin="round">
            <path d={g.path(flat(s.truth))} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="5 4" />
            <path d={g.path(flat(s.raw))} stroke="var(--ink-3)" strokeWidth={2} />
            {all.loop > 0 && <path d={g.path([s.x[0], s.x.at(-1)!].map((q): Pt => [q[0], q[1]]))} stroke="var(--plot-3)" strokeWidth={2.6} />}
            <path d={g.path(flat(s.x))} stroke="var(--plot-1)" strokeWidth={2.2} />
            {s.x.map((q, i) => <path key={i} d="M0,-6L4.2,5L0,2.6L-4.2,5Z" transform={`translate(${g.x(q[0])},${g.y(q[1])}) rotate(${90 - (q[2] * 180) / Math.PI})`} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={0.8} />)}
          </g>
        )}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink-3)' }} />what the wheels say</span>
        <span><i style={{ background: 'var(--plot-1)' }} />after straightening</span>
        <span><i style={{ background: 'var(--ink)' }} />truth (dashed)</span>
        {all.loop > 0 && <span><i style={{ background: 'var(--plot-3)' }} />“back at the start”</span>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={relaxSolved(params, set)} />
        <div>
          <span>end misses the start by <b>{num(s.gap, 2)} m</b></span>
          <span>worst place on the way <b>{num(s.worst, 1)} m</b></span>
          <span>bill <b>{num(s.bill, s.bill < 100 ? 1 : 0)}</b></span>
        </div>
      </div>
    </div>
  )
}
