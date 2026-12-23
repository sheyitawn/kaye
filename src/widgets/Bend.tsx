import { useState } from 'react'
import { bendAt, bendSolved, RULES, type BendSetup } from '../engine/longrun'
import { Goal } from './Goal'
import { Graph, trace } from './Graph'
import { num, Sliders, withUnit } from './Sliders'
import { Span } from './Span'

export type BendParams = BendSetup & {
  /** What is put in, and what comes out: "speed (km/h)", "minutes". */
  names: [string, string]
  unit?: string
  digits?: number
}
const [ON, DOT, THIRD] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']

/** A bent rule and two values. The average of the results lies on the straight line between them, not on the curve. */
export function Bend({ params }: { params: BendParams }) {
  const { from, to, snap, names, digits = 1 } = params
  const [ends, setEnds] = useState(params.start)
  const [w, setW] = useState(params.w?.value ?? 0.5)
  const g = (x: number) => (params.times ?? 1) * RULES[params.rule](x)
  const c = bendAt(params, ends, w)
  const [a, b] = ends
  const all = trace(g, from, to, 200).filter((p) => Number.isFinite(p[1]))
  const [low, high] = [Math.min(0, ...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))]
  const show = (v: number) => withUnit(num(v, digits), params.unit)
  return (
    <div className="plot">
      <Graph x={[from, to]} y={[low, high + (high - low) * 0.04]} h={214} xLabel={names[0]} yLabel={names[1]} label={`${names[1]} for ${names[0]}, at ${num(a, 1)} and ${num(b, 1)}`}>
        {(f) => (
          <g fill="none" strokeLinecap="round">
            <path d={f.path(all)} stroke={ON} strokeWidth={2.6} />
            <path d={f.path([[a, g(a)], [b, g(b)]])} stroke={DOT} strokeWidth={2.2} strokeDasharray="6 5" />
            <path d={`M${f.x(c.mean)},${f.y(low)}V${f.y(Math.min(c.inside, c.outside))}`} stroke="var(--ink-3)" strokeWidth={1.4} strokeDasharray="3 4" />
            <path d={f.path([[c.mean, c.inside], [c.mean, c.outside]])} stroke={THIRD} strokeWidth={5} />
            {[a, b].map((x, i) => (
              <circle key={i} cx={f.x(x)} cy={f.y(g(x))} r={5.5} fill={ON} stroke="var(--surface)" strokeWidth={1.6} />
            ))}
            <circle cx={f.x(c.mean)} cy={f.y(c.inside)} r={4.5} fill={ON} stroke="var(--surface)" strokeWidth={1.4} />
            <circle cx={f.x(c.mean)} cy={f.y(c.outside)} r={4.5} fill={DOT} stroke="var(--surface)" strokeWidth={1.4} />
          </g>
        )}
      </Graph>
      <Span ends={ends} from={from} to={to} snap={snap} move={setEnds} />
      {params.w && <Sliders sliders={[{ param: 'w', label: 'Chance of the right one', ...params.w }]} values={{ w }} onChange={(v) => setW(v.w)} />}
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={bendSolved(params, ends, w)} />
        <div>
          <span>
            the values <b>{num(a, snap < 1 ? 1 : 0)}</b> and <b>{num(b, snap < 1 ? 1 : 0)}</b>, average <b>{num(c.mean, 1)}</b>
          </span>
        </div>
        <div>
          <span>
            rule at the average <b style={{ color: ON }}>{show(c.inside)}</b>
          </span>
          <span>
            average of the rule <b style={{ color: DOT }}>{show(c.outside)}</b>
          </span>
          <span>
            gap <b style={{ color: THIRD }}>{show(c.gap)}</b>
          </span>
        </div>
      </div>
    </div>
  )
}
