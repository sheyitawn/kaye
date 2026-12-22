import { useState } from 'react'
import { flowMat, growth, lines, orbit, orbitMat, orbitSolved, values, type OrbitSetup } from '../engine/stay'
import { scale, size, type Vec } from '../engine/plane'
import { Board, mapper, pair } from './Board'
import { eigenText } from './Eigen'
import { num, Sliders, startValues, type Slider } from './Sliders'
import { useWon } from './useWon'

export type OrbitParams = Omit<OrbitSetup, 'sliders'> & {
  sliders?: Slider[]
  /** How many steps are drawn when the page opens; all of them if left out. */
  from?: number
  /** Say what the two numbers of the matrix are. */
  tell?: boolean
  /** What one step is called: "step", "day", "s". */
  unit?: string
}

const DOT = 'var(--plot-2)'
const START = 'var(--plot-1)'
const LINE = 'var(--plot-3)'

/** The same move again and again (or all the time): where does a start end up? */
export function Orbit({ params }: { params: OrbitParams }) {
  const r = params.r ?? 5
  const sliders = params.sliders ?? []
  const [start, setStart] = useState<Vec>(params.start)
  const [set, setSet] = useState(() => startValues(sliders))
  const [k, setK] = useState(params.from ?? params.n)
  const m = orbitMat(params, set)
  const step = params.flow ? 0.1 : 1
  const pts = orbit(m, start, params.n, params.flow)
  const now = params.flow ? Math.round(k * 20) : k
  const solved = !!params.goal && orbitSolved(params, m, start)
  useWon(solved)
  const b = mapper(r)
  const at = (q: Vec) => `${b.x(Math.max(-9 * r, Math.min(9 * r, q[0]))).toFixed(1)},${b.y(Math.max(-9 * r, Math.min(9 * r, q[1]))).toFixed(1)}`
  const kept = params.lines ? lines(m) : []
  const v = values(m)[0]
  const unit = params.unit ?? (params.flow ? 's' : 'step')
  const here = params.flow ? orbitPoint(m, start, k) : pts[now]
  return (
    <div className="plot">
      <Board r={r} snap={params.snap ?? 0.5} label="Where a start goes when the same move is repeated" handles={params.drag ? [{ name: 'the start', at: start, color: START, move: setStart }] : []}>
        {kept !== 'all' &&
          kept.map((l) => {
            const tip = scale(-(r - 0.7) / Math.max(Math.abs(l.dir[0]), Math.abs(l.dir[1])), l.dir)
            const name = `${params.flow ? 'λ = ' : '× '}${num(l.value, Math.abs(l.value - Math.round(l.value)) < 1e-6 ? 0 : 2)}`
            // The name stands beside the lower end of its line, on the inner side.
            const x = b.x(tip[0]) + (tip[0] > 0.01 ? -1 : 1) * (14 + name.length * 3.4)
            const down = Math.max(4, 20 - 16 * Math.abs(l.dir[1] / (l.dir[0] || 1e-9)))
            return (
              <g key={l.value}>
                <path d={`M${at(scale(-3 * r, l.dir))}L${at(scale(3 * r, l.dir))}`} stroke={LINE} strokeOpacity={0.4} strokeWidth={5} />
                <text x={x} y={b.y(tip[1]) + down} textAnchor="middle" className="svg-text" fontSize={13} fontWeight={800} style={{ fill: LINE }}>
                  {name}
                </text>
              </g>
            )
          })}
        <path d={`M${pts.slice(0, now + 1).map(at).join('L')}`} fill="none" stroke={DOT} strokeOpacity={params.flow ? 1 : 0.4} strokeWidth={params.flow ? 2.6 : 1.4} />
        {!params.flow && pts.slice(1, now + 1).map((q, i) => (Math.max(Math.abs(q[0]), Math.abs(q[1])) < r * 1.05 ? <circle key={i} cx={b.x(q[0])} cy={b.y(q[1])} r={i + 1 === now ? 6.5 : 4} fill={DOT} stroke="var(--surface)" strokeWidth={1.5} /> : null))}
        {params.flow && <circle cx={b.x(here[0])} cy={b.y(here[1])} r={6.5} fill={DOT} stroke="var(--surface)" strokeWidth={2} />}
        {!params.drag && <circle cx={b.x(start[0])} cy={b.y(start[1])} r={7} fill={START} stroke="var(--surface)" strokeWidth={2} />}
      </Board>
      <label className="plot-slider">
        <span className="row between small">
          <span>{params.flow ? 'Time' : 'Steps'}</span>
          <strong>{params.flow ? `${num(k, 1)} ${unit}` : `${k} ${unit}${k === 1 || unit.length < 3 ? '' : 's'}`}</strong>
        </span>
        <input type="range" min={0} max={params.n} step={step} value={k} onChange={(e) => setK(Number(e.target.value))} />
      </label>
      {!!sliders.length && <Sliders sliders={sliders} values={set} onChange={setSet} />}
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        <div>
          <span>
            start <b style={{ color: START }}>{pair(start)}</b>
          </span>
          <span>
            now <b style={{ color: DOT }}>{size(here) > 9999 ? 'far away' : pair(here, 2)}</b>
          </span>
        </div>
        {params.tell && (
          <div>
            <span>
              λ = <b>{eigenText(m)}</b>
            </span>
            {!!v.im && !params.flow && (
              <span>
                size <b>{num(growth(v))}</b>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

const orbitPoint = (m: OrbitSetup['m'], u: Vec, t: number): Vec => {
  const e = flowMat(m, t)
  return [e[0][0] * u[0] + e[0][1] * u[1], e[1][0] * u[0] + e[1][1] * u[1]]
}
