import { useState } from 'react'
import { kicksAt, kicksSolved, type KicksSetup } from '../engine/steerPics'
import { Arrow, Board, mapper, pair } from './Board'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type KicksParams = Omit<KicksSetup, 'sliders'> & { sliders: Slider[]; axes: [string, string] }
const COLORS = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)', 'var(--ink-3)']

/** What each push does to the state by the last tick, laid tip to tail. */
export function Kicks({ params }: { params: KicksParams }) {
  const { r, target, axes } = params
  const [set, setSet] = useState(() => startValues(params.sliders))
  const k = kicksAt(params, set), m = mapper(r), far = 3 * r
  return (
    <div className="plot">
      <Board r={r} snap={0.5} handles={[]} label="The state after the last tick">
        {k.dirs.map((d, i) => { const l = Math.hypot(...d) || 1; return <path key={i} d={`M${m.x((-d[0] / l) * far)},${m.y((-d[1] / l) * far)}L${m.x((d[0] / l) * far)},${m.y((d[1] / l) * far)}`} stroke={COLORS[i]} strokeOpacity={0.35} strokeWidth={1.4} strokeDasharray="3 4" /> })}
        <circle cx={m.x(target[0])} cy={m.y(target[1])} r={Math.max(7, (params.goal?.near ?? 0) * m.k)} fill="var(--plot-3)" fillOpacity={0.25} stroke="var(--plot-3)" strokeWidth={1.6} />
        {k.tips.slice(1).map((q, i) => <Arrow key={i} r={r} from={k.tips[i]} to={q} color={COLORS[i]} />)}
        <circle cx={m.x(k.end[0])} cy={m.y(k.end[1])} r={5} fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.6} />
        <text x={332} y={m.y(0) - 7} textAnchor="end" className="svg-text halo" fontSize={11}>{axes[0]}</text>
        <text x={m.x(0) + 7} y={18} className="svg-text halo" fontSize={11}>{axes[1]}</text>
      </Board>
      <div className="plot-legend">
        {params.sliders.map((s, i) => <span key={s.param}><i style={{ background: COLORS[i] }} />{s.label}</span>)}
        <span><i style={{ background: 'var(--plot-3)', opacity: 0.5, borderRadius: 9, width: 10, height: 10 }} />wish</span>
      </div>
      <Sliders sliders={params.sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={kicksSolved(params, set)} />
        <div>
          <span>state <b>{pair(k.end)}</b></span>
          <span>missing by <b>{num(k.miss, 1)}</b></span>
        </div>
      </div>
    </div>
  )
}
