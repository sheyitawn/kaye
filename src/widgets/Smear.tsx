import { useMemo, useState } from 'react'
import { curve } from '../engine/curves'
import { smearAt, smearSolved, type SmearSetup } from '../engine/pairs'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph, trace } from './Graph'
import { num } from './Sliders'

export type SmearParams = SmearSetup & { names: [string, string]; what: string }
const [ON, DOT, THIRD] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']

/** The curve of a sum, built point by point: the second curve, turned round, slides over the first, and the overlap is added up. */
export function Smear({ params }: { params: SmearParams }) {
  const { f, g: second, from, to, names } = params
  const [t, setT] = useState(params.t.value)
  const [F, G] = [(x: number) => curve(f.kind).pdf(x, f.set), (x: number) => curve(second.kind).pdf(t - x, second.set)]
  const whole = useMemo(() => trace((v) => smearAt(params, v), from, to, 140), [params, from, to])
  const tall = useMemo(() => 1.15 * Math.max(...trace((x) => Math.max(curve(params.f.kind).pdf(x, params.f.set), curve(params.g.kind).pdf(x, params.g.set)), from, to, 400).map((p) => p[1])), [params, from, to])
  const both = trace((x) => F(x) * G(x), from, to, 400)
  const top = 1.15 * Math.max(...whole.map((p) => p[1]))
  const now = smearAt(params, t)
  const highest = Math.max(1e-9, ...trace((x) => curve(f.kind).pdf(x, f.set), from, to, 200).map((p) => p[1])) * Math.max(1e-9, ...trace((x) => curve(second.kind).pdf(x, second.set), from, to, 200).map((p) => p[1]))
  return (
    <div className="plot">
      <Graph x={[from, to]} y={[0, tall]} h={164} xLabel={names[0]} yLabel="density" label={`${names[0]}, and ${names[1]} turned round and shifted by ${num(t, 1)}`}>
        {(g) => (
          <g>
            <path d={`${g.path([[from, 0], ...both.map((p): Pt => [p[0], (p[1] / highest) * tall * 0.86]), [to, 0]])}Z`} fill={THIRD} fillOpacity={0.4} />
            <path d={g.path(trace(F, from, to, 400))} stroke={ON} strokeWidth={2.4} fill="none" strokeLinejoin="round" />
            <path d={g.path(trace(G, from, to, 400))} stroke={DOT} strokeWidth={2.4} fill="none" strokeLinejoin="round" />
          </g>
        )}
      </Graph>
      <div className="plot-legend">
        {[[ON, names[0]], [DOT, `what ${names[1]} must add`], [THIRD, 'both at once']].map(([c, name]) => (
          <span key={name}>
            <i style={{ background: c }} />
            {name}
          </span>
        ))}
      </div>
      <Graph x={[from, to]} y={[0, top]} h={164} xLabel={params.what} yLabel="density of the sum" label={`Density of the sum at ${num(t, 1)}: ${num(now, 3)}`} handle={{ name: 'The sum', at: [t, now], color: THIRD, snap: params.t.step, move: (v) => setT(Math.max(params.t.min, Math.min(params.t.max, v))) }}>
        {(g) => (
          <g>
            <path d={g.path(whole)} stroke="var(--ink-3)" strokeWidth={1.6} strokeDasharray="4 4" fill="none" />
            <path d={g.path([...whole.filter((p) => p[0] < t), [t, now]])} stroke={THIRD} strokeWidth={2.8} fill="none" strokeLinejoin="round" />
          </g>
        )}
      </Graph>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={smearSolved(params, t)} />
        <div>
          <span>
            sum <b>{num(t, params.t.step < 0.1 ? 2 : params.t.step < 1 ? 1 : 0)}</b>
          </span>
          <span>
            density there <b style={{ color: THIRD }}>{num(now, 3)}</b>
          </span>
        </div>
      </div>
    </div>
  )
}
