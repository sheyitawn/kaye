import { useState } from 'react'
import { eigenAt, lines, values, type EigenSetup } from '../engine/stay'
import { angleBetween, apply, scale, size, type Vec } from '../engine/plane'
import { Arrow, Board, mapper, pair } from './Board'
import { num } from './Sliders'
import { useWon } from './useWon'

const X = 'var(--plot-1)'
const AX = 'var(--plot-2)'
const LINE = 'var(--plot-3)'

/** Turn an arrow all the way round and watch where the machine sends it. On a few lines the two agree. */
export function Eigen({ params }: { params: EigenSetup }) {
  const { m } = params
  const r = params.r ?? 5
  const [deg, setDeg] = useState(params.start ?? 0)
  const all = lines(m)
  const [found, setFound] = useState<number[]>([])
  const { x, ax, hit, value } = eigenAt(m, deg)
  const seen = hit >= 0 && !found.includes(hit) ? [...found, hit] : found
  const solved = !!params.goal && seen.length === params.goal.find
  useWon(solved)
  const go = (next: number) => {
    const to = ((Math.round(next) % 360) + 360) % 360
    const h = eigenAt(m, to).hit
    // Remember the line we leave as well as the one we land on.
    setFound([...new Set([...seen, ...(h >= 0 ? [h] : [])])])
    setDeg(to)
  }
  const b = mapper(r)
  const at = (q: Vec) => `${b.x(q[0]).toFixed(1)},${b.y(q[1]).toFixed(1)}`
  const reach = Math.max(...[0, 45, 90, 135].map((d) => size(apply(m, [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)]))), 1)
  const path = Array.from({ length: 121 }, (_, i) => apply(m, [Math.cos((i * Math.PI) / 60), Math.sin((i * Math.PI) / 60)]))
  return (
    <div className="plot">
      <Board r={r} snap={0.01} label="An arrow and where the machine sends it" handles={[{ name: 'x', at: x, color: X, move: (v) => size(v) && go((Math.atan2(v[1], v[0]) * 180) / Math.PI) }]}>
        {all !== 'all' &&
          seen.map((k) => {
            const far = scale(3 * r, all[k].dir)
            const tip = scale(Math.min(r - 0.6, reach + 0.9), all[k].dir)
            return (
              <g key={k}>
                <path d={`M${at(scale(-1, far))}L${at(far)}`} stroke={LINE} strokeOpacity={0.45} strokeWidth={5} />
                <text x={b.x(-tip[0]) - 4} y={b.y(-tip[1]) - 8} textAnchor="middle" className="svg-text" fontSize={13} fontWeight={800} style={{ fill: LINE }}>
                  × {num(all[k].value, Number.isInteger(Math.round(all[k].value * 1e6) / 1e6) ? 0 : 2)}
                </text>
              </g>
            )
          })}
        <circle cx={b.x(0)} cy={b.y(0)} r={b.k} fill="none" stroke={X} strokeOpacity={0.45} strokeWidth={1.5} />
        {params.path && <path d={`M${path.map(at).join('L')}`} fill="none" stroke={AX} strokeOpacity={0.45} strokeWidth={1.5} />}
        <Arrow r={r} to={ax} color={AX} name="Ax" />
        <Arrow r={r} to={x} color={X} name="x" />
      </Board>
      <label className="plot-slider">
        <span className="row between small">
          <span>Turn x</span>
          <strong>{deg}°</strong>
        </span>
        <input type="range" min={0} max={359} step={1} value={deg} onChange={(e) => go(Number(e.target.value))} />
      </label>
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : `${params.goal.text}${params.goal.find > 1 ? ` Found ${seen.length} of ${params.goal.find}.` : ''}`}</span>
          </div>
        )}
        <div>
          <span>
            x = <b style={{ color: X }}>{pair(x, 2)}</b>
          </span>
          <span>
            Ax = <b style={{ color: AX }}>{pair(ax, 2)}</b>
          </span>
        </div>
        <div>
          <span>
            {value !== undefined ? (
              <>
                same line: Ax is <b>{num(value, Number.isInteger(Math.round(value * 1e6) / 1e6) ? 0 : 2)}</b> times x
              </>
            ) : size(ax) < 1e-9 ? (
              'Ax is zero'
            ) : (
              <>
                Ax points <b>{num(angleBetween(x, ax), 0)}°</b> away from x
              </>
            )}
          </span>
        </div>
      </div>
    </div>
  )
}

/** "3 and 1", or "0.6 ± 0.8i, size 1". */
export function eigenText(m: Parameters<typeof values>[0], digits = 2) {
  const [p, q] = values(m)
  const n = (v: number) => num(v, Math.abs(v - Math.round(v)) < 1e-6 ? 0 : digits)
  return p.im ? `${n(p.re)} ± ${n(p.im)}i` : `${n(p.re)} and ${n(q.re)}`
}
