import { useState } from 'react'
import { areaSolved, CURVES, exact, strips, total, type AreaSetup } from '../engine/calc'
import { Graph, tidy, trace } from './Graph'
import { useWon } from './useWon'

export type AreaParams = AreaSetup & {
  xLabel?: string
  yLabel?: string
  /** What the area is called and measured in, e.g. "distance" and "m". */
  name?: string
  unit?: string
  /** Show the area so far as a curve of its own. The numbers are its range. */
  grow?: [number, number]
  /** Say how far off the strips are. */
  tell?: boolean
}

const CURVE = 'var(--plot-2)'
const AREA = 'var(--plot-1)'
const SUM = 'var(--plot-3)'

/** The area under a curve: cut into strips, or exact, with an end you can move. */
export function Area({ params }: { params: AreaParams }) {
  const { f } = CURVES[params.f]
  const [b, setB] = useState(params.b)
  const [n, setN] = useState(params.n ?? 0)
  const solved = areaSolved(params, b, n || 1)
  useWon(solved)
  const cut = n ? strips(params.f, params.a, b, n, params.rule) : []
  const whole = exact(params.f, params.a, b)
  const name = params.name ?? 'area'
  return (
    <div className="plot">
      <Graph x={params.x} y={params.y} xLabel={params.xLabel} yLabel={params.yLabel} label="The area under a curve" handle={params.move ? { name: 'The right end', at: [b, 0], color: AREA, snap: 0.05, move: (x) => setB(Math.max(params.a, x)) } : undefined}>
        {(g) => (
          <g>
            {n ? (
              cut.map((s, i) => <path key={i} d={`M${g.x(s.x)},${g.y(0)}V${g.y(s.left)}L${g.x(s.x + s.w)},${g.y(s.right)}V${g.y(0)}Z`} fill={AREA} fillOpacity={0.28} stroke={AREA} strokeWidth={n > 30 ? 0.6 : 1.3} />)
            ) : (
              <path d={`${g.path([[params.a, 0], ...trace(f, params.a, b), [b, 0]])}Z`} fill={AREA} fillOpacity={0.28} />
            )}
            <path d={g.path(trace(f, ...params.x))} fill="none" stroke={CURVE} strokeWidth={2.6} />
          </g>
        )}
      </Graph>
      {params.grow && (
        <Graph x={params.x} y={params.grow} h={150} yLabel={`${name} so far`} label="The area so far">
          {(g) => (
            <g>
              <path d={g.path(trace((x) => exact(params.f, params.a, x), params.a, Math.max(params.a + 1e-6, b)))} fill="none" stroke={SUM} strokeWidth={2.6} />
              <circle cx={g.x(b)} cy={g.y(whole)} r={6} fill={SUM} stroke="var(--surface)" strokeWidth={2} />
            </g>
          )}
        </Graph>
      )}
      {!!n && (
        <label className="plot-slider">
          <span className="row between small">
            <span>Strips</span>
            <strong>{n}</strong>
          </span>
          <input type="range" min={1} max={params.most ?? 40} step={1} value={n} onChange={(e) => setN(Number(e.target.value))} />
        </label>
      )}
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        {!!n && (
          <div>
            <span>
              the strips give <b style={{ color: AREA }}>{tidy(total(cut), 3)}</b> {params.unit}
            </span>
            {params.tell && (
              <span>
                off by <b>{tidy(Math.abs(total(cut) - whole), 3)}</b>
              </span>
            )}
          </div>
        )}
        {(!n || params.move) && (
          <div>
            <span>
              from <b>{tidy(params.a)}</b> to <b>{tidy(b)}</b>: {name} <b style={{ color: SUM }}>{tidy(whole)}</b> {params.unit}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
