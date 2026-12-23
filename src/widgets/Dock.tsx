import { useMemo, useState } from 'react'
import { dockAt, dockSolved, type DockSetup } from '../engine/steerPics'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type DockParams = Omit<DockSetup, 'sliders'> & { sliders: Slider[]; /** Hide the numbers under the picture. */ quiet?: boolean }
const [ON, TWO, WILD] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']

/** A boat seen from above, and its dot on the map of place and speed. */
export function Dock({ params }: { params: DockParams }) {
  const { x, y, target, goal, dt } = params
  const [set, setSet] = useState(() => startValues(params.sliders))
  const d = useMemo(() => dockAt(params, set), [params, set])
  const push = params.sliders.some((s) => /^u\d/.test(s.param))
  const T = d.path.at(-1)!.t
  const [t, bar] = useFilm(Math.max(T, 0.01), Math.max(1, T / 8), Infinity)
  const now = d.path.findLast((q) => q.t <= t + 1e-9) ?? d.path[0]
  const [sx, W] = [(v: number) => 20 + ((v - x[0]) / (x[1] - x[0])) * 300, 340]
  const pts = d.path.map((q): Pt => [q.at[0], q.at[1]])
  const tol = goal && [goal.x ?? goal.rest, goal.v]
  return (
    <div className="plot">
      {push && (
        <svg viewBox={`0 0 ${W} 56`} role="img" aria-label={`The boat at ${num(now.at[0], 1)} metres`}>
          <rect x={8} y={20} width={W - 16} height={28} rx={6} fill="var(--plot-2)" fillOpacity={0.12} />
          {target && <path d={`M${sx(target[0])},14V52`} stroke={WILD} strokeWidth={2} strokeDasharray="4 3" />}
          <g transform={`translate(${Math.max(10, Math.min(W - 10, sx(now.at[0])))} 34)`}>
            <path d="M-15,-7H6L15,0L6,7H-15Z" fill={ON} />
            {Math.abs(now.u) > 0.01 && <path d={now.u > 0 ? 'M-19,-4l-9,4l9,4Z' : 'M19,-4l9,4l-9,4Z'} fill="var(--ink-3)" />}
          </g>
          {target && <text x={sx(target[0])} y={10} textAnchor="middle" className="svg-text" fontSize={11}>{target[1] ? 'wish' : 'stop here'}</text>}
        </svg>
      )}
      <Graph x={x} y={y} h={230} xLabel="place, m" yLabel="speed, m/s" label="The map of place and speed">
        {(g) => (
          <g>
            {d.edge.length > 0 && <path d={`${g.path(d.edge)}Z`} fill={TWO} fillOpacity={0.2} stroke={TWO} strokeWidth={1.4} />}
            {goal && target && tol && (goal.v || goal.x) && !goal.inside && (
              <rect x={g.x((goal.x ?? [target[0]])[0])} y={g.y((goal.v ?? [0, 0])[1])} width={goal.x ? g.x(goal.x[1]) - g.x(goal.x[0]) : 0} height={goal.v ? g.y(goal.v[0]) - g.y(goal.v[1]) : 0} fill={WILD} fillOpacity={0.25} />
            )}
            {push && <path d={g.path(pts)} fill="none" stroke={ON} strokeWidth={2.4} />}
            {push && d.joints.slice(0, -1).map((q, i) => <circle key={i} cx={g.x(q[0])} cy={g.y(q[1])} r={3} fill="var(--surface)" stroke={ON} strokeWidth={2} />)}
            <circle cx={g.x(params.start[0])} cy={g.y(params.start[1])} r={5} fill="var(--ink-3)" />
            {target && <path d={`M${g.x(target[0]) - 6},${g.y(target[1])}h12m-6,-6v12`} stroke={WILD} strokeWidth={2.6} strokeLinecap="round" />}
            {push && <circle cx={g.x(now.at[0])} cy={g.y(now.at[1])} r={6} fill={ON} stroke="var(--surface)" strokeWidth={2} />}
          </g>
        )}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink-3)', borderRadius: 9, width: 8, height: 8 }} />start</span>
        {push && <span><i style={{ background: ON }} />way of the boat</span>}
        {d.edge.length > 0 && <span><i style={{ background: TWO, opacity: 0.6, width: 10, height: 10 }} />all it can reach</span>}
        {target && <span><b style={{ color: WILD }}>+</b> wish</span>}
      </div>
      {push && bar}
      <Sliders sliders={params.sliders} values={set} onChange={setSet} />
      {(goal || !params.quiet) && (
        <div className="plot-read" aria-live="polite">
          <Goal goal={goal} solved={dockSolved(params, set)} />
          {!params.quiet && push && (
            <div>
              <span>after {num(params.sliders.filter((s) => /^u\d/.test(s.param)).length * dt, 0)} s at <b>{num(d.end[0], 1)} m</b></span>
              <span>with <b>{num(d.end[1], 2)} m/s</b></span>
              {goal?.work && <span>pushed in all <b>{num(d.work, 1)}</b></span>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
