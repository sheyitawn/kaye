import { useState } from 'react'
import { CURVES, H_STEPS, slideStep, slopeAt, slopeSolved, type SlopeSetup } from '../engine/calc'
import type { Pt } from '../engine/plotModels'
import { Graph, tidy, trace } from './Graph'
import { useWon } from './useWon'

export type SlopeParams = SlopeSetup & {
  xLabel?: string
  yLabel?: string
  /** What the slope is called and measured in, e.g. "speed" and "m/s". */
  name?: string
  unit?: string
  /** Paint the slope as a curve of its own, wherever the point has been. The numbers are its range. */
  paint?: [number, number]
}

const CURVE = 'var(--plot-2)'
const POINT = 'var(--plot-1)'
const SLOPE = 'var(--plot-3)'

/** A point on a curve and the line through it: how steep is it here? */
export function Slope({ params }: { params: SlopeParams }) {
  const { f } = CURVES[params.f]
  const [at, setAt] = useState(params.at)
  const [k, setK] = useState(() => (params.h ? H_STEPS.indexOf(params.h) : 0))
  const [been, setBeen] = useState<[number, number]>([params.at, params.at])
  const h = params.h ? H_STEPS[k] : 0
  const slope = slopeAt(params.f, at, h)
  const solved = slopeSolved(params, at, h)
  useWon(solved)
  const move = (x: number) => {
    setAt(x)
    setBeen([Math.min(been[0], x), Math.max(been[1], x)])
  }
  const long = params.x[1] - params.x[0]
  const line: Pt[] = [
    [at - long, f(at) - long * slope],
    [at + long, f(at) + long * slope],
  ]
  const name = params.name ?? 'slope'
  return (
    <div className="plot">
      <Graph x={params.x} y={params.y} xLabel={params.xLabel} yLabel={params.yLabel} label="A curve with the line that touches it" handle={params.h ? undefined : { name: 'The point on the curve', at: [at, f(at)], color: POINT, snap: slideStep(params.x), move }}>
        {(g) => (
          <g fill="none">
            <path d={g.path(trace(f, ...params.x))} stroke={CURVE} strokeWidth={2.6} />
            {!Number.isNaN(slope) && <path d={g.path(line)} stroke={SLOPE} strokeWidth={2.2} />}
            {!!h && (
              <g>
                <path d={`M${g.x(at)},${g.y(f(at))}H${g.x(at + h)}V${g.y(f(at + h))}`} stroke="var(--ink-3)" strokeWidth={1.6} strokeDasharray="4 4" />
                <circle cx={g.x(at + h)} cy={g.y(f(at + h))} r={6} fill={SLOPE} stroke="var(--surface)" strokeWidth={2} />
                <circle cx={g.x(at)} cy={g.y(f(at))} r={7} fill={POINT} stroke="var(--surface)" strokeWidth={2} />
              </g>
            )}
          </g>
        )}
      </Graph>
      {params.paint && (
        <Graph x={params.x} y={params.paint} h={150} yLabel={name} label={`The ${name} at every place you have been`}>
          {(g) => (
            <g>
              <path d={g.path(trace((x) => slopeAt(params.f, x), ...been))} fill="none" stroke={SLOPE} strokeWidth={2.6} />
              <circle cx={g.x(at)} cy={g.y(Number.isNaN(slope) ? 0 : slope)} opacity={Number.isNaN(slope) ? 0 : 1} r={6} fill={SLOPE} stroke="var(--surface)" strokeWidth={2} />
            </g>
          )}
        </Graph>
      )}
      {!!h && (
        <label className="plot-slider">
          <span className="row between small">
            <span>Distance h to the second point</span>
            <strong>{h}</strong>
          </span>
          <input type="range" min={0} max={H_STEPS.length - 1} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} />
        </label>
      )}
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        <div>
          <span>
            at <b style={{ color: POINT }}>{tidy(at)}</b> the height is <b style={{ color: CURVE }}>{tidy(f(at))}</b>
          </span>
        </div>
        <div>
          {h ? (
            <span>
              up <b>{tidy(f(at + h) - f(at), 4)}</b> over <b>{h}</b>: {name} <b style={{ color: SLOPE }}>{tidy(slope, 3)}</b> {params.unit}
            </span>
          ) : (
            <span>
              {name} <b style={{ color: SLOPE }}>{Number.isNaN(slope) ? 'none here: it jumps' : tidy(slope)}</b> {params.unit}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
