import { useState } from 'react'
import { RAD } from '../engine/bends'
import { overlayAt, overlayPose, overlayPress, overlaySolved, type OverlaySetup } from '../engine/turns'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type OverlayParams = Omit<OverlaySetup, 'sliders'> & { sliders?: Slider[]; /** Join the points of the chart to an outline. */ outline?: boolean; names?: [string, string] }
const WORD = { middle: 'Middle on middle', turn: 'Best turn', round: 'Nearest, then fit' }

/** A cloud of points from the sensor, to be laid on the points of the chart. */
export function Overlay({ params }: { params: OverlayParams }) {
  const { model, x, y, buttons = [], outline, names = ['chart', 'seen by the sensor'] } = params
  const [at, setAt] = useState(() => overlayPose({ ...params.set, ...startValues(params.sliders ?? []) }))
  const [presses, setPresses] = useState(0)
  const s = overlayAt(params, at)
  return (
    <div className="plot">
      <Graph x={x} y={y} square label={`The points miss by ${num(s.off, 2)} metres`} xLabel="metres">
        {(g) => (
          <g>
            {outline && <path d={g.path(model)} fill="none" stroke="var(--ink-3)" strokeWidth={2} />}
            {s.dots.map((d, i) => <path key={i} d={g.path([d, model[s.to[i]]])} stroke="var(--plot-2)" strokeWidth={1.5} />)}
            {model.map((q, i) => <rect key={i} x={g.x(q[0]) - 4} y={g.y(q[1]) - 4} width={8} height={8} fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.2} />)}
            {s.dots.map((d, i) => <circle key={i} cx={g.x(d[0])} cy={g.y(d[1])} r={5} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={1.5} />)}
          </g>
        )}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink)', width: 8, height: 8 }} />{names[0]}</span>
        <span><i style={{ background: 'var(--plot-1)', borderRadius: 9, width: 8, height: 8 }} />{names[1]}</span>
        <span><i style={{ background: 'var(--plot-2)' }} />{params.known ? 'belongs together' : 'nearest point'}</span>
      </div>
      <div className="row center" style={{ gap: 8, flexWrap: 'wrap' }}>
        {buttons.map((b) => <button key={b} type="button" className="btn small" onClick={() => { setAt(overlayPress(params, at, b)); setPresses(presses + 1) }}>{WORD[b]}</button>)}
        {buttons.length > 0 && <button type="button" className="btn small ghost" onClick={() => { setAt(overlayPose({ ...params.set, ...startValues(params.sliders ?? []) })); setPresses(0) }}>From the start</button>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={{ x: at[0], y: at[1], turn: at[2] / RAD }} onChange={(v) => { setAt([v.x, v.y, v.turn * RAD]); setPresses(0) }} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={overlaySolved(params, at, presses)} />
        <div>
          <span>sum of squares <b>{num(s.bill, 2)} m²</b></span>
          <span>that’s <b>{num(s.off, 2)} m</b> per point</span>
          <span>turned by <b>{num(at[2] / RAD, 1)}°</b></span>
          {buttons.length > 0 && <span>pressed <b>{presses}</b></span>}
        </div>
      </div>
    </div>
  )
}
