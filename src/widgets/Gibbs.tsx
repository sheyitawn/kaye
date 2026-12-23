import { useState } from 'react'
import type { Pt } from '../engine/plotModels'
import { gibbsSolved, redraw, type GibbsSetup } from '../engine/wander'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type GibbsParams = Omit<GibbsSetup, 'sliders'> & { sliders?: Slider[]; names: [string, string] }
const [ON, DOT, THIRD] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']
const FAR = 4

/** Two linked numbers. Each is drawn afresh in turn, given the other: the walker only goes sideways and up and down. */
export function Gibbs({ params }: { params: GibbsParams }) {
  const sliders = params.sliders ?? []
  const [set, setSet] = useState(() => startValues(sliders))
  const rho = set.rho ?? params.set.rho
  const [all, setAll] = useState<Pt[]>([params.first])
  const n = all.length - 1
  const go = (k: number) => { const more: Pt[] = []; let at = all[n]; for (let i = 0; i < k; i++) more.push((at = redraw(at, rho, Math.random))); setAll([...all, ...more].slice(-4001)) }
  const again = () => setAll([params.first])
  const path = all.slice(-13).flatMap((p, i, l): Pt[] => (i ? [[p[0], l[i - 1][1]], p] : [p]))
  const ring = (k: number) => Array.from({ length: 73 }, (_, i): Pt => { const a = (i * Math.PI) / 36; const [u, v] = [k * Math.cos(a), k * Math.sin(a)]; return [u, rho * u + Math.sqrt(1 - rho * rho) * v] })
  const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length
  const got = all.slice(1)
  return (
    <div className="plot">
      <Graph square x={[-FAR, FAR]} y={[-FAR, FAR]} xLabel={params.names[0]} yLabel={params.names[1]} label={`${n} rounds over a cloud with correlation ${num(rho, 2)}`}>
        {(g) => (
          <g fill="none" strokeLinejoin="round">
            {[1, 2].map((k) => (
              <path key={k} d={g.path(ring(k))} stroke={DOT} strokeWidth={1.8} strokeOpacity={k === 1 ? 1 : 0.6} />
            ))}
            {all.map((p, i) => (
              <circle key={i} cx={g.x(p[0])} cy={g.y(p[1])} r={n > 300 ? 1.5 : 2.4} fill={ON} fillOpacity={0.6} />
            ))}
            <path d={g.path(path)} stroke={THIRD} strokeWidth={1.8} />
            <circle cx={g.x(all[n][0])} cy={g.y(all[n][1])} r={5} fill={THIRD} stroke="var(--surface)" strokeWidth={1.4} />
          </g>
        )}
      </Graph>
      <div className="row center" style={{ gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
        {[1, 10, 500].map((k) => (
          <button key={k} type="button" className="btn small" onClick={() => go(k)}>
            {k} {k === 1 ? 'round' : 'rounds'}
          </button>
        ))}
        <button type="button" className="btn small ghost" onClick={again} disabled={!n}>
          Start again
        </button>
      </div>
      {!!sliders.length && <Sliders sliders={sliders} values={set} onChange={(v) => { setSet(v); again() }} />}
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={gibbsSolved(params, set, n)} />
        <div>
          <span>
            rounds <b>{n}</b>
          </span>
          {n > 1 && (
            <span>
              averages <b style={{ color: ON }}>{num(mean(got.map((p) => p[0])), 2)}</b> and <b style={{ color: ON }}>{num(mean(got.map((p) => p[1])), 2)}</b>
            </span>
          )}
        </div>
        <div>
          <span>
            after one round, {num(rho * rho, 2)} of the old place is left
          </span>
        </div>
      </div>
    </div>
  )
}
