import { useState } from 'react'
import { CURVES, nearSolved, taylor, term, type NearSetup } from '../engine/calc'
import { Graph, tidy, trace } from './Graph'
import { useWon } from './useWon'

const CURVE = 'var(--plot-2)'
const POLY = 'var(--plot-1)'

/** A polynomial that hugs a curve at 0: every further power makes it stay close for longer. */
export function Near({ params }: { params: NearSetup }) {
  const { f } = CURVES[params.f]
  const [n, setN] = useState(params.n)
  const [at, setAt] = useState(params.probe)
  const solved = nearSolved(params, n)
  useWon(solved)
  const fixed = !!params.goal
  const x = fixed ? params.probe : at
  const parts = Array.from({ length: n + 1 }, (_, k) => [k, term(params.f, k)] as const).filter(([, c]) => Math.abs(c) > 1e-12)
  return (
    <div className="plot">
      <Graph x={params.x} y={params.y} label="A curve and the polynomial that hugs it" handle={fixed ? undefined : { name: 'Where the two are compared', at: [at, f(at)], color: CURVE, snap: 0.05, move: setAt }}>
        {(g) => (
          <g>
            <path d={g.path(trace(f, ...params.x, 400))} fill="none" stroke={CURVE} strokeWidth={2.6} />
            <path d={g.path(trace((v) => taylor(params.f, n, v), ...params.x, 240))} fill="none" stroke={POLY} strokeWidth={2.4} />
            <path d={`M${g.x(x)},${g.y(f(x))}V${g.y(Math.max(params.y[0] - 1, Math.min(params.y[1] + 1, taylor(params.f, n, x))))}`} stroke="var(--ink-3)" strokeWidth={2} strokeDasharray="3 3" />
            <circle cx={g.x(x)} cy={g.y(f(x))} r={5} fill={CURVE} stroke="var(--surface)" strokeWidth={1.5} />
          </g>
        )}
      </Graph>
      <label className="plot-slider">
        <span className="row between small">
          <span>Highest power</span>
          <strong>{n}</strong>
        </span>
        <input type="range" min={0} max={params.most ?? 10} step={1} value={n} onChange={(e) => setN(Number(e.target.value))} />
      </label>
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        <div>
          <span>
            <b style={{ color: POLY }}>
              {parts.slice(0, 5).map(([k, c], i) => (
                <span key={k}>
                  {c < 0 ? ' − ' : i ? ' + ' : ''}
                  {(k === 0 || fraction(Math.abs(c))[0] !== '1') && fraction(Math.abs(c))[0]}
                  {k > 0 && 'x'}
                  {k > 1 && <sup>{k}</sup>}
                  {fraction(Math.abs(c))[1]}
                </span>
              ))}
              {parts.length > 5 && ' …'}
              {!parts.length && '0'}
            </b>
          </span>
        </div>
        <div>
          <span>
            at x = <b>{tidy(x)}</b>: curve <b style={{ color: CURVE }}>{tidy(f(x), 4)}</b>, polynomial <b style={{ color: POLY }}>{tidy(taylor(params.f, n, x), 4)}</b>
          </span>
        </div>
      </div>
    </div>
  )
}

/** 0.1666… as ['1', '/6'], so it can be written x³/6. */
const fraction = (c: number) => {
  for (let q = 1; q <= 5040; q++) if (Math.abs(c * q - Math.round(c * q)) < 1e-7 && Math.round(c * q)) return [String(Math.round(c * q)), q === 1 ? '' : `/${q}`]
  return [c.toPrecision(2), '']
}
