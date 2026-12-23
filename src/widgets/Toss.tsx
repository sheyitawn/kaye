import { useState } from 'react'
import { toss, tossSolved, type TossSetup } from '../engine/kalman'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type TossParams = Omit<TossSetup, 'sliders'> & { sliders: Slider[]; x: [number, number]; y: [number, number]; /** Show the true flight from the start. */ show?: boolean }
const [ON, DOT, END] = ['var(--plot-1)', 'var(--ink-3)', 'var(--plot-3)']

/** A ring flies, a camera follows it, and a filter says where it will come down. */
export function Toss({ params }: { params: TossParams }) {
  const [set, setSet] = useState(() => startValues(params.sliders))
  const [seed, setSeed] = useState(params.seed)
  const t = toss(params, set, seed)
  const done = t.n === t.all
  return (
    <div className="plot">
      <Graph x={params.x} y={params.y} h={200} xLabel="m along" yLabel="m high" label={`After ${t.n} pictures the filter says ${num(t.spot, 1)} give or take ${num(2 * t.sd, 1)} metres`}>
        {(g) => (
          <g fill="none" strokeLinejoin="round">
            {(params.show || done) && <path d={g.path([...t.path, [t.land, 0]])} stroke="var(--ink)" strokeWidth={1.4} strokeDasharray="5 4" />}
            {t.seen.slice(0, t.n).map(([a, b], k) => <circle key={k} cx={g.x(a)} cy={g.y(b)} r={3} fill={DOT} />)}
            <path d={g.path(t.track)} stroke={ON} strokeWidth={2.4} />
            <path d={g.path(t.ahead)} stroke={ON} strokeWidth={2} strokeDasharray="2 5" strokeLinecap="round" />
            <path d={`M${g.x(t.spot - 2 * t.sd)},${g.y(0)}H${g.x(t.spot + 2 * t.sd)}`} stroke={ON} strokeWidth={8} strokeOpacity={0.45} strokeLinecap="round" />
            <path d={`M${g.x(t.land)},${g.y(0) - 2}l-6,-11h12z`} fill={END} />
          </g>
        )}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: DOT, borderRadius: 9, width: 7, height: 7 }} />pictures</span>
        <span><i style={{ background: ON }} />filter, dotted: what it expects</span>
        <span><i style={{ background: END, width: 8, height: 8 }} />lands here</span>
      </div>
      <Sliders sliders={params.sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={tossSolved(params, set, seed)} />
        <div>
          <span>pictures <b>{t.n}</b></span>
          <span>expected at <b>{num(t.spot, 1)} ± {num(2 * t.sd, 1)} m</b></span>
          <span>off by <b>{num(t.miss, 1)} m</b></span>
        </div>
      </div>
      <button type="button" className="btn small ghost" onClick={() => setSeed(seed + 1)}>Other noise</button>
    </div>
  )
}
