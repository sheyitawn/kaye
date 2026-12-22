import { useMemo, useState } from 'react'
import { downhill, gradient, hillSolved, LANDS, type HillSetup } from '../engine/calc'
import { scale, size, type Vec } from '../engine/plane'
import { Arrow, Board, mapper, pair } from './Board'
import { tidy } from './Graph'
import { rings } from './Portrait'
import { num } from './Sliders'
import { useWon } from './useWon'

export type HillParams = HillSetup & {
  /** What to show at the point: the slope along each axis, the gradient, or both. */
  show?: ('slopes' | 'gradient')[]
  /** What the height is called. */
  name?: string
}

const RING = 'var(--plot-2)'
const POINT = 'var(--plot-1)'
const STEEP = 'var(--plot-3)'
const N = 60

/** A landscape seen from above. Walk on it, and see which way is up; or let a point roll down in steps. */
export function Hill({ params }: { params: HillParams }) {
  const r = params.r ?? 3
  const [at, setAt] = useState<Vec>(params.start)
  const [rate, setRate] = useState(params.walk?.rate ?? 0)
  const solved = hillSolved(params, at, rate)
  useWon(solved)
  const m = mapper(r)
  const { f } = LANDS[params.f]
  const show = params.show ?? ['gradient']
  const maps = useMemo(() => {
    const grid = (i: number) => -r + (2 * r * i) / N
    const all = Array.from({ length: 21 }, (_, i) => Array.from({ length: 21 }, (_, j) => f(-r + (r * i) / 10, -r + (r * j) / 10))).flat()
    const [lo, hi] = [Math.min(...all), Math.max(...all)]
    const levels = params.f === 'trough' ? [0.25, 1, 2.5, 5, 9, 15, 23, 33, 45] : Array.from({ length: 13 }, (_, i) => lo + ((hi - lo) * (i + 0.5)) / 13)
    return rings(f, levels, grid, grid, N, N, m.x, m.y)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.f, r])
  const g = gradient(params.f, at)
  const long = size(g)
  const tip = scale(Math.min(1, (0.4 * r) / (long || 1)), g)
  const path = params.walk ? downhill(params.f, params.start, rate, params.walk.n) : []
  const off = (v: number) => Math.max(-9 * r, Math.min(9 * r, v))
  const end = path.at(-1)
  return (
    <div className="plot">
      <Board r={r} snap={0.25} label="A landscape seen from above, as rings of equal height" handles={params.walk ? [] : [{ name: 'the point', at, color: POINT, move: setAt }]}>
        <path d={maps} fill="none" stroke={RING} strokeOpacity={0.75} strokeWidth={1.5} />
        {params.goal?.level && !solved && <circle cx={m.x(params.start[0])} cy={m.y(params.start[1])} r={9} fill="none" stroke="var(--ink)" strokeWidth={2} strokeDasharray="4 3" />}
        {!params.walk && show.includes('slopes') && (
          <g>
            <Arrow r={r} from={at} to={[at[0] + Math.sign(g[0]) * Math.min(Math.abs(g[0]) * 0.35, 0.4 * r), at[1]]} color={STEEP} wide={2.2} />
            <Arrow r={r} from={at} to={[at[0], at[1] + Math.sign(g[1]) * Math.min(Math.abs(g[1]) * 0.35, 0.4 * r)]} color={STEEP} wide={2.2} />
          </g>
        )}
        {!params.walk && show.includes('gradient') && long > 0.05 && <Arrow r={r} from={at} to={[at[0] + tip[0], at[1] + tip[1]]} color={POINT} name="up" />}
        {params.walk && (
          <g>
            <path d={`M${path.map((p) => `${m.x(off(p[0])).toFixed(1)},${m.y(off(p[1])).toFixed(1)}`).join('L')}`} fill="none" stroke={POINT} strokeOpacity={0.6} strokeWidth={1.6} />
            {path.map((p, i) => Math.max(Math.abs(p[0]), Math.abs(p[1])) <= r && <circle key={i} cx={m.x(p[0])} cy={m.y(p[1])} r={i ? 3.6 : 7} fill={POINT} stroke="var(--surface)" strokeWidth={1.5} />)}
          </g>
        )}
      </Board>
      {params.walk && (
        <label className="plot-slider">
          <span className="row between small">
            <span>Step size</span>
            <strong>{num(rate)}</strong>
          </span>
          <input type="range" min={params.walk.min} max={params.walk.max} step={params.walk.step} value={rate} onChange={(e) => setRate(Number(e.target.value))} />
        </label>
      )}
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        {end ? (
          <div>
            <span>
              after {params.walk!.n} steps <b style={{ color: POINT }}>{size(end) > 99 ? 'far away' : pair(end, 2)}</b>
            </span>
          </div>
        ) : (
          <div>
            <span>
              at <b style={{ color: POINT }}>{pair(at, 2)}</b> {params.name ?? 'the height'} is <b style={{ color: RING }}>{tidy(f(at[0], at[1]))}</b>
            </span>
          </div>
        )}
        {!params.walk && show.includes('slopes') && (
          <div>
            <span>
              slope to the right <b style={{ color: STEEP }}>{tidy(g[0])}</b>, upwards <b style={{ color: STEEP }}>{tidy(g[1])}</b>
            </span>
          </div>
        )}
        {!params.walk && show.includes('gradient') && (
          <div>
            <span>
              gradient <b style={{ color: POINT }}>{pair(g, 2)}</b>, steepness <b>{tidy(long)}</b>
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
