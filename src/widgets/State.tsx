import { useState } from 'react'
import { linkOf, placedStart, placedStep, stateSolved, stretched, type Cov, type StateSetup } from '../engine/filters'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, withUnit, type Slider } from './Sliders'

export type StateParams = Omit<StateSetup, 'sliders'> & {
  sliders?: Slider[]
  /** What the two numbers are: ["place", "speed"], and their units. */
  names: [string, string]
  units: [string, string]
  range: [[number, number], [number, number]]
  roll?: string
  read?: string
}
const [ON, READ] = ['var(--plot-1)', 'var(--plot-3)']
/** The line two spreads out. */
export const ring = ([x, y]: [number, number], [a, b, d]: Cov, k = 2): Pt[] => {
  const l = Math.sqrt(a), m = b / l, n = Math.sqrt(Math.max(0, d - m * m))
  return Array.from({ length: 81 }, (_, i): Pt => { const t = (i / 40) * Math.PI; return [x + k * l * Math.cos(t), y + k * (m * Math.cos(t) + n * Math.sin(t))] })
}

/** A belief about two numbers at once, as a cloud. Time shears it, and a reading of the first number cuts it down. */
export function State({ params }: { params: StateParams }) {
  const { names, units, range, mode } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [walk, setWalk] = useState(() => placedStart(params))
  const s = mode === 'stretch' ? stretched(params, set) : walk
  const last = mode === 'stretch' ? { kind: 'roll' as const, x: params.x, P: params.P, z: undefined, K: undefined } : walk.last
  const [place, speed] = [Math.sqrt(s.P[0]), Math.sqrt(s.P[2])]
  const r = set.r ?? params.r
  const go = (kind: 'roll' | 'read') => setWalk(placedStep(params, set, walk, kind))
  return (
    <div className="plot">
      <Graph x={range[0]} y={range[1]} h={224} xLabel={`${names[0]}, ${units[0]}`} yLabel={`${names[1]}, ${units[1]}`} label={`${names[0]} ${num(s.x[0], 1)} give or take ${num(place, 2)}, ${names[1]} ${num(s.x[1], 2)} give or take ${num(speed, 2)}`}>
        {(g) => (
          <g fill="none">
            {last?.z !== undefined && <path d={`M${g.x(last.z - 2 * r)},${g.y(range[1][0])}V${g.y(range[1][1])}H${g.x(last.z + 2 * r)}V${g.y(range[1][0])}Z`} fill={READ} fillOpacity={0.2} />}
            {last?.z !== undefined && <path d={`M${g.x(last.z)},${g.y(range[1][0])}V${g.y(range[1][1])}`} stroke={READ} strokeWidth={1.8} />}
            {last && <path d={`${g.path(ring(last.x, last.P))}Z`} stroke="var(--ink-3)" strokeWidth={1.6} strokeDasharray="5 4" />}
            <path d={`${g.path(ring(s.x, s.P))}Z`} fill={ON} fillOpacity={0.18} stroke={ON} strokeWidth={2.4} />
            <circle cx={g.x(s.x[0])} cy={g.y(s.x[1])} r={4} fill={ON} />
            {mode === 'steps' && <path d={`M${g.x(s.truth[0]) - 5},${g.y(s.truth[1]) - 5}l10,10m0,-10l-10,10`} stroke="var(--ink)" strokeWidth={2.2} />}
          </g>
        )}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: ON }} />belief</span>
        {last && <span><i style={{ background: 'var(--ink-3)' }} />before</span>}
        {last?.z !== undefined && <span><i style={{ background: READ }} />reading</span>}
        {mode === 'steps' && <span>× truth</span>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      {mode === 'steps' && (
        <div className="row center" style={{ gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
          <button type="button" className="btn small" disabled={s.x[0] + 2 * place > range[0][1] + (range[0][1] - range[0][0]) * 0.15} onClick={() => go('roll')}>{params.roll ?? 'One second on'}</button>
          <button type="button" className="btn small" onClick={() => go('read')}>{params.read ?? 'Read the place'}</button>
          <button type="button" className="btn small ghost" disabled={!last} onClick={() => setWalk(placedStart(params))}>Start again</button>
        </div>
      )}
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={stateSolved(params, s)} />
        {last?.K && (
          <div>
            <span>surprise <b>{withUnit(num(last.z! - last.x[0], 2), units[0])}</b></span>
            <span>gains <b>{num(last.K[0], 2)}</b> and <b>{num(last.K[1], 2)}</b></span>
          </div>
        )}
        <div>
          <span>{names[0]} <b>{num(s.x[0], 1)}</b> ± <b>{num(place, 2)}</b></span>
          <span>{names[1]} <b>{num(s.x[1], 2)}</b> ± <b>{num(speed, 2)}</b></span>
          <span>correlation <b>{num(linkOf(s.P), 2)}</b></span>
        </div>
      </div>
    </div>
  )
}
