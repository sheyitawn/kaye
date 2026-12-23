import { useMemo, useState } from 'react'
import { draw, SAMPLERS, type Pmf, type SampleSetup } from '../engine/numbers'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num } from './Sliders'

const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']

/** Do it again and again, and pile up the numbers that come out, or follow their average. */
export function Sample({ params }: { params: SampleSetup }) {
  const [s, setS] = useState({ n: 0, sum: 0, last: [] as number[], count: Array<number>(params.to + 2).fill(0), path: [] as Pt[] })
  const solved = !!params.goal && s.n >= params.goal.n
  const run = (n: number) => {
    const got = draw(params.kind, Math.random, n, params.set)
    const count = [...s.count]
    let { sum } = s
    const path = [...s.path]
    const every = Math.max(1, Math.floor(n / 80))
    got.forEach((v, i) => {
      count[Math.min(v, params.to + 1)]++
      sum += v
      if ((i + 1) % every === 0) path.push([s.n + i + 1, sum / (s.n + i + 1)])
    })
    setS({ n: s.n + n, sum, last: got.slice(-8), count, path: path.length > 600 ? path.filter((_, i) => i % 2) : path })
  }
  const kind = SAMPLERS[params.kind] as { exact?: (s: Record<string, number>) => Pmf; mean: (s: Record<string, number>) => number }
  const exact = useMemo(() => (params.truth ? kind.exact?.(params.set ?? {}) : undefined), [params, kind])
  const mean = params.truth ? kind.mean(params.set ?? {}) : undefined
  const bars = params.show !== 'mean'
  // The numbers only name things, such as who came first: shares say something, an average doesn’t.
  const named = Number.isNaN(kind.mean(params.set ?? {}))
  const share = s.count.map((c) => (s.n ? c / s.n : 0))
  const high = Math.max(0.1, ...share.slice(0, -1), ...(exact?.p ?? []))
  const top = Math.ceil(high * 10.4) / 10
  const [a, b] = [-0.7, params.to + 0.7]
  const slot = 296 / (b - a)
  const endX = Math.max(20, s.n)
  const far = s.path.length ? Math.max(...s.path.map((p) => p[1])) : params.to
  const roof = params.show === 'mean' ? Math.max(params.to, Math.ceil((far * 1.1) / 5) * 5) : 1
  return (
    <div className="plot">
      <Graph whole x={bars ? [a, b] : [0, endX]} y={bars ? [0, top] : [0, roof]} h={190} yLabel={bars ? 'share of all tries' : `average so far, ${params.what}`} xLabel={bars ? undefined : 'tries'} label={`Results of ${s.n} tries`}>
        {(g) =>
          bars ? (
            <g>
              {share.slice(0, -1).map((h, v) => (
                <rect key={v} x={g.x(v) - slot * 0.38} y={g.y(h)} width={slot * 0.76} height={g.y(0) - g.y(h)} rx={Math.min(3, slot * 0.2)} fill={ON} fillOpacity={0.62} />
              ))}
              {exact?.at.map((v, i) => v <= params.to && <circle key={v} cx={g.x(v)} cy={g.y(exact.p[i])} r={Math.min(4.5, slot * 0.35)} fill={DOT} stroke="var(--surface)" strokeWidth={1.2} />)}
              {mean !== undefined && Number.isFinite(mean) && <path d={`M${g.x(mean)},${g.y(0)}V${g.y(top)}`} stroke="var(--ink)" strokeWidth={1.4} strokeDasharray="5 4" />}
            </g>
          ) : (
            <g fill="none">
              {mean !== undefined && Number.isFinite(mean) && <path d={g.path([[0, mean], [endX, mean]])} stroke="var(--ink)" strokeWidth={1.4} strokeDasharray="5 4" />}
              <path d={g.path(s.path)} stroke={ON} strokeWidth={2.4} strokeLinejoin="round" />
            </g>
          )
        }
      </Graph>
      <p className="small center muted" style={{ margin: '2px 0 8px', minHeight: '1.4em' }}>
        {s.n ? `Last: ${s.last.join(', ')}` : bars ? params.what : 'Nothing tried yet.'}
      </p>
      <div className="row center" style={{ gap: 8 }}>
        {[1, 100, 1000].map((n) => (
          <button key={n} type="button" className="btn small" onClick={() => run(n)}>
            {n === 1 ? 'Once' : `${n} times`}
          </button>
        ))}
      </div>
      {exact && (
        <div className="plot-legend">
          <span>
            <i style={{ background: ON }} />
            your tries
          </span>
          <span>
            <i style={{ background: DOT }} />
            the theory
          </span>
        </div>
      )}
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>
            {s.n} {s.n === 1 ? 'try' : 'tries'}
          </span>
          {s.n > 0 && !named && (
            <span>
              average <b style={{ color: ON }}>{num(s.sum / s.n, 2)}</b>
            </span>
          )}
          {named && share.slice(0, -1).map((h, v) => h > 0 && (
            <span key={v}>
              {v}: <b style={{ color: ON }}>{num(h, 2)}</b>
            </span>
          ))}
          {mean !== undefined && Number.isFinite(mean) && (
            <span>
              expected <b style={{ color: DOT }}>{num(mean, 2)}</b>
            </span>
          )}
        </div>
        {bars && s.count.at(-1)! > 0 && (
          <div>
            <span>
              beyond the picture: <b>{s.count.at(-1)}</b>
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
