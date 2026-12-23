import { useMemo, useState } from 'react'
import { averageOf, bestOf, likelySolved, logLikelihood, phi, type LikelySetup } from '../engine/curves'
import { Goal } from './Goal'
import { Graph, trace } from './Graph'
import { num, Sliders } from './Sliders'

const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']

/** Push a bell over the readings until they are as likely as they can be. Each height is how likely that reading was. */
export function Likely({ params }: { params: LikelySetup }) {
  const { data, from, to, free } = params
  const [mu, setMu] = useState(params.mu.value)
  const [sd, setSd] = useState(params.sd.value)
  const best = useMemo(() => bestOf(params), [params])
  const f = (x: number) => phi((x - mu) / sd) / sd
  const top = (phi(0) / (free === 'both' ? params.sd.min : sd)) * 1.12
  const digits = params.mu.step < 0.1 ? 2 : params.mu.step < 1 ? 1 : 0
  return (
    <div className="plot">
      <Graph x={[from, to]} y={[0, top]} h={204} yLabel="density" label={`A bell around ${num(mu, digits)} over ${data.length} readings`} handle={{ name: 'The centre of the bell', at: [mu, f(mu)], color: ON, snap: params.mu.step, move: setMu }}>
        {(g) => (
          <g>
            <path d={g.path(trace(f, from, to, 240))} stroke={ON} strokeWidth={2.4} fill="none" />
            {data.map((x, i) => (
              <g key={i}>
                <path d={`M${g.x(x)},${g.y(0)}V${g.y(f(x))}`} stroke={DOT} strokeWidth={2.6} />
                <circle cx={g.x(x)} cy={g.y(0)} r={5} fill={DOT} stroke="var(--surface)" strokeWidth={1.5} />
              </g>
            ))}
          </g>
        )}
      </Graph>
      <p className="small center muted" style={{ margin: '0 0 6px' }}>
        {params.what}
      </p>
      {free === 'both' && <Sliders sliders={[{ param: 'sd', label: 'spread σ', min: params.sd.min, max: params.sd.max, step: params.sd.step, value: sd }]} values={{ sd }} onChange={(v) => setSd(v.sd)} />}
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={likelySolved(params, mu, sd, best)} />
        <div>
          <span>
            log-likelihood <b style={{ color: ON }}>{num(logLikelihood(data, mu, sd), 2)}</b>
          </span>
          <span>
            sum of squared misses <b style={{ color: DOT }}>{num(averageOf(data.map((x) => (x - mu) ** 2)) * data.length, 2)}</b>
          </span>
        </div>
        <div>
          <span>
            centre <b>{num(mu, digits)}</b>
          </span>
          {free === 'both' && (
            <span>
              spread <b>{num(sd, params.sd.step < 0.1 ? 2 : 1)}</b>
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
