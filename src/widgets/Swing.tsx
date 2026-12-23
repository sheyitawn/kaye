import { useState } from 'react'
import { swingAt, swingSolved, type SwingSetup } from '../engine/heading'
import type { Pt } from '../engine/plotModels'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type SwingParams = Omit<SwingSetup, 'sliders'> & { sliders?: Slider[]; /** The largest error that fits in the picture, in degrees. */ top?: number }

/** One full turn with a compass on board. Honest dots lie on a circle around the middle. */
export function Swing({ params }: { params: SwingParams }) {
  const { top = 30 } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const s = swingAt(params, set)
  const r = 1.6, m = mapper(r)
  const moved = s.dots.some((d) => Math.hypot(d.raw[0] - d.fixed[0], d.raw[1] - d.fixed[1]) > 0.01)
  return (
    <div className="plot">
      <Board r={r} snap={1} handles={[]} bare label={`Worst heading error ${num(s.worst, 1)} degrees`}>
        <circle cx={m.x(0)} cy={m.y(0)} r={m.k} fill="none" stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="5 5" />
        {moved && s.dots.map((d) => <circle key={d.h} cx={m.x(-d.raw[1] / 100)} cy={m.y(d.raw[0] / 100)} r={2.4} fill="var(--ink-3)" />)}
        {s.dots.map((d) => <circle key={d.h} cx={m.x(-d.fixed[1] / 100)} cy={m.y(d.fixed[0] / 100)} r={3.6} fill="var(--plot-1)" />)}
        {[-1, 1].map((v) => (
          <g key={v} className="svg-text halo" fontSize={11}>
            <text x={m.x(v * 0.86)} y={m.y(0) + 13} textAnchor="middle">{num(v, 0)}</text>
            <text x={m.x(0) - 5} y={m.y(v * 0.86) + 4} textAnchor="end">{num(v, 0)}</text>
          </g>
        ))}
        <text x={m.x(0) + 6} y={14} className="svg-text halo" fontSize={11}>pull ahead</text>
        <text x={333} y={m.y(0) - 7} textAnchor="end" className="svg-text halo" fontSize={11}>pull to port</text>
      </Board>
      <Graph x={[0, 360]} y={[-top, top]} h={130} xLabel="true heading, degrees" yLabel="heading error, degrees" label="Heading error over one turn">
        {(g) => (
          <g fill="none">
            {moved && <path d={g.path(s.dots.map((d): Pt => [d.h, d.was]))} stroke="var(--ink-3)" strokeWidth={1.6} strokeDasharray="4 4" />}
            <path d={g.path(s.dots.map((d): Pt => [d.h, d.off]))} stroke="var(--plot-1)" strokeWidth={2.4} />
          </g>
        )}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />{moved ? 'corrected' : 'as measured'}</span>
        {moved && <span><i style={{ background: 'var(--ink-3)' }} />as measured</span>}
        <span><i style={{ background: 'var(--ink-3)' }} />no iron on board (dashed circle)</span>
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={swingSolved(params, set)} />
        <div>
          <span>worst error <b>{num(s.worst, 1)}°</b></span>
          <span>on average <b>{num(s.lean, 1)}°</b></span>
          <span>pull from <b>{num(s.near / 100, 2)}</b> to <b>{num(s.far / 100, 2)}</b></span>
        </div>
      </div>
    </div>
  )
}
