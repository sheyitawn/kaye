import { useState } from 'react'
import { schedule, scheduleSolved, type ScheduleSetup } from '../engine/kalman'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, withUnit } from './Sliders'

export type ScheduleParams = ScheduleSetup & { unit: string; tick: string; top: number }

/** Plan the readings before the trip: tap a tick to look or not to look, and see how unsure you'd be. */
export function Schedule({ params }: { params: ScheduleParams }) {
  const { unit, tick, top, goal } = params
  const [plan, setPlan] = useState(params.plan)
  const s = schedule(params, plan)
  const limit = goal?.worst?.[1]
  const flip = (i: number) => setPlan([...plan].map((c, k) => (k === i ? (c === '1' ? '0' : '1') : c)).join(''))
  return (
    <div className="plot">
      <Graph x={[0, plan.length]} y={[0, top]} h={190} whole xLabel={tick} yLabel={`spread, ${unit}`} label={`At worst ${num(s.worst, 2)} ${unit}, with ${s.reads} readings`}>
        {(g) => (
          <g fill="none" strokeLinejoin="round">
            {limit !== undefined && <path d={`M${g.x(0)},${g.y(limit)}H${g.x(plan.length)}`} stroke="var(--plot-3)" strokeWidth={1.8} strokeDasharray="5 4" />}
            <path d={g.path(s.line)} stroke="var(--plot-1)" strokeWidth={2.4} />
            {[...plan].map((c, i) => c === '1' && <circle key={i} cx={g.x(i + 1)} cy={g.y(s.line.filter((q) => q[0] === i + 1).at(-1)![1])} r={4} fill="var(--plot-1)" />)}
          </g>
        )}
      </Graph>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${plan.length}, 1fr)`, gap: 3, padding: '0 8px 0 30px' }}>
        {[...plan].map((c, i) => (
          <button key={i} type="button" aria-pressed={c === '1'} aria-label={`Tick ${i + 1}: ${c === '1' ? 'a reading' : 'no reading'}`} onClick={() => flip(i)} style={{ height: 40, borderRadius: 8, border: '2px solid', borderColor: c === '1' ? 'var(--plot-1)' : 'var(--line)', background: c === '1' ? 'var(--plot-1)' : 'var(--surface)', color: c === '1' ? 'var(--surface)' : 'var(--ink-3)', fontWeight: 700, fontSize: 12, padding: 0 }}>
            {i + 1}
          </button>
        ))}
      </div>
      <p className="small center muted" style={{ margin: '6px 0' }}>Tap a tick to take a reading there, or to skip it.</p>
      <div className="plot-read" aria-live="polite">
        <Goal goal={goal} solved={scheduleSolved(params, plan)} />
        <div>
          <span>readings <b>{s.reads}</b></span>
          <span>at worst <b>{withUnit(num(s.worst, 2), unit)}</b></span>
          <span>at the end <b>{withUnit(num(s.end, 2), unit)}</b></span>
        </div>
      </div>
      <button type="button" className="btn small ghost" disabled={plan === params.plan} onClick={() => setPlan(params.plan)}>Start again</button>
    </div>
  )
}
