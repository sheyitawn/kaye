import { useState } from 'react'
import { sampleRound, type EstimateSetup } from '../engine/curves'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, type Slider } from './Sliders'

export type EstimateParams = Omit<EstimateSetup, 'n'> & { n: Slider }

const W = 340
const [L, R] = [34, 330]
const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']

/** Take a small sample, measure its spread around its own average, and do that again and again. */
export function Estimate({ params }: { params: EstimateParams }) {
  const { sd } = params
  const [n, setN] = useState(params.n.value)
  const fresh = { k: 0, sum: 0, last: undefined as undefined | ReturnType<typeof sampleRound>, path: [] as [number, number][] }
  const [s, setS] = useState(fresh)
  const run = (k: number) => {
    let { sum, last } = s
    const path = [...s.path]
    const every = Math.max(1, Math.floor(k / 60))
    for (let i = 1; i <= k; i++) { last = sampleRound(n, sd, Math.random); sum += last.squares; if (i % every === 0) path.push([s.k + i, sum / (s.k + i)]) }
    setS({ k: s.k + k, sum, last, path: path.length > 400 ? path.filter((_, i) => i % 2) : path })
  }
  const truth = sd * sd
  const X = (v: number) => (L + R) / 2 + (v / (4 * sd)) * ((R - L) / 2)
  const end = Math.max(20, s.k)
  const line = (by: number): Pt[] => s.path.map(([k, q]) => [k, q / by])
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} 62`} role="img" aria-label="The last sample">
        <path d={`M${L},34H${R}`} stroke="var(--ink-3)" strokeWidth={1.4} />
        <path d={`M${X(0)},18V48`} stroke="var(--ink)" strokeWidth={1.8} />
        <text x={X(0)} y={12} textAnchor="middle" className="svg-text" fontSize={10.5}>
          the truth
        </text>
        {s.last ? (
          <g>
            {s.last.x.map((v, i) => <circle key={i} cx={Math.max(L, Math.min(R, X(v)))} cy={34} r={5} fill={ON} stroke="var(--surface)" strokeWidth={1.5} />)}
            <path d={`M${X(s.last.mean)},40l6,11h-12Z`} fill={DOT} />
            <text x={X(s.last.mean)} y={61} textAnchor="middle" className="svg-text halo" fontSize={10.5} style={{ fill: DOT }}>
              their average
            </text>
          </g>
        ) : (
          <text x={R} y={56} textAnchor="end" className="svg-text" fontSize={10.5}>
            No sample yet.
          </text>
        )}
      </svg>
      <Graph whole x={[0, end]} y={[0, truth * 1.75]} h={178} yLabel="average estimate of the variance" xLabel="samples" label="Two ways to estimate the variance">
        {(g) => (
          <g fill="none">
            <path d={g.path([[0, truth], [end, truth]])} stroke="var(--ink)" strokeWidth={1.4} strokeDasharray="5 4" />
            <path d={g.path(line(n))} stroke={ON} strokeWidth={2.4} strokeLinejoin="round" />
            <path d={g.path(line(n - 1))} stroke={DOT} strokeWidth={2.4} strokeLinejoin="round" />
          </g>
        )}
      </Graph>
      <div className="row center" style={{ gap: 8, marginTop: 6 }}>
        {[1, 100, 1000].map((k) => (
          <button key={k} type="button" className="btn small" onClick={() => run(k)}>
            {k === 1 ? 'Once' : `${k} times`}
          </button>
        ))}
      </div>
      <div className="plot-legend">
        {[[ON, 'divided by n'], [DOT, 'divided by n − 1']].map(([c, name]) => (
          <span key={name}>
            <i style={{ background: c }} />
            {name}
          </span>
        ))}
      </div>
      <Sliders sliders={[params.n]} values={{ [params.n.param]: n }} onChange={(v) => { setN(v[params.n.param]); setS(fresh) }} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={!!params.goal && s.k >= params.goal.rounds} />
        <div>
          <span>
            {s.k} {s.k === 1 ? 'sample' : 'samples'}
          </span>
          {s.k > 0 && (
            <>
              <span>
                by n <b style={{ color: ON }}>{num(s.sum / s.k / n, 2)}</b>
              </span>
              <span>
                by n − 1 <b style={{ color: DOT }}>{num(s.sum / s.k / (n - 1), 2)}</b>
              </span>
            </>
          )}
          <span>
            truth <b>{num(truth, 2)}</b>
          </span>
        </div>
      </div>
    </div>
  )
}
