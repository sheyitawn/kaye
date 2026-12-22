import { useMemo, useState } from 'react'
import { energyAt, energySolved, height, landscape, lines, symmetric, values, type EnergySetup } from '../engine/stay'
import { scale, type Vec } from '../engine/plane'
import { Board, mapper, pair } from './Board'
import { rings } from './Portrait'
import { num, Sliders, startValues, type Slider } from './Sliders'
import { useWon } from './useWon'

export type EnergyParams = Omit<EnergySetup, 'sliders'> & {
  sliders?: Slider[]
  /** Show the landscape from the side as well. */
  side?: boolean
  /** Only the ring where the energy is 1, with its axes. */
  ring?: boolean
  /** What to say under the picture. */
  tell?: ('tests' | 'values' | 'kind' | 'axes')[]
}

const UP = 'var(--plot-1)'
const DOWN = 'var(--plot-2)'
const AXIS = 'var(--plot-3)'
const N = 60
const whole = (v: number, digits = 2) => num(v, Math.abs(v - Math.round(v)) < 1e-6 ? 0 : digits)
const WORDS = { bowl: 'a bowl', dome: 'a dome', saddle: 'a saddle', valley: 'a valley with a flat floor' }

/** ax² + 2bxy + cy² as a landscape: rings of equal height from above, and the shape from the side. */
export function Energy({ params }: { params: EnergyParams }) {
  const r = params.r ?? 3
  const sliders = params.sliders ?? []
  const [set, setSet] = useState(() => startValues(sliders))
  const [p, setP] = useState<Vec>(params.p ?? [1, 0])
  const q = energyAt(params, set)
  const solved = energySolved(params, set, p)
  useWon(solved)
  const m = mapper(r)
  const kind = landscape(q)
  const tell = params.tell ?? ['kind']
  const s = symmetric(q)
  const kept = lines(s)
  const [l1, l2] = values(s).map((v) => v.re)
  const grid = (levels: number[], f: (x: number, y: number) => number) => rings(f, levels, (i) => -r + (2 * r * i) / N, (j) => -r + (2 * r * j) / N, N, N, m.x, m.y)
  const { a, b, c } = q
  const paths = useMemo(() => {
    const f = (x: number, y: number) => a * x * x + 2 * b * x * y + c * y * y
    const most = Math.max(...[0, 30, 60, 90, 120, 150].map((d) => Math.abs(f(r * Math.cos((d * Math.PI) / 180), r * Math.sin((d * Math.PI) / 180)))), 1)
    const levels = [0.02, 0.08, 0.18, 0.32, 0.5, 0.72, 0.98].map((k) => k * most)
    return { up: grid(levels, f), down: grid(levels.map((x) => -x), f), one: grid([1], f), zero: grid([1e-9], f) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, b, c, r])
  const want = params.goal?.ring
  return (
    <div className="plot">
      <Board r={r} snap={r > 2 ? 0.25 : 0.1} label="Rings of equal height, seen from above" handles={params.p ? [{ name: 'the point', at: p, color: AXIS, move: setP }] : []}>
        {!params.ring && (
          <g fill="none" strokeWidth={1.8}>
            <path d={paths.up} stroke={UP} />
            <path d={paths.down} stroke={DOWN} strokeDasharray="5 3" />
          </g>
        )}
        {want && !solved && <path d={grid([1], (x, y) => height(want, [x, y]))} fill="none" stroke="var(--ink)" strokeWidth={2} strokeDasharray="4 4" />}
        {params.ring && <path d={paths.one} fill="none" stroke={UP} strokeWidth={3} />}
        {params.ring && kept !== 'all' && (
          <g>
            {kept.map((l) => {
              if (l.value <= 1e-6) return null
              const tip = scale(1 / Math.sqrt(l.value), l.dir)
              return <path key={l.value} d={`M${m.x(-tip[0])},${m.y(-tip[1])}L${m.x(tip[0])},${m.y(tip[1])}`} stroke={AXIS} strokeWidth={3} />
            })}
          </g>
        )}
      </Board>
      {params.side && <Side q={q} />}
      {!!sliders.length && <Sliders sliders={sliders} values={set} onChange={setSet} />}
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        {params.p && (
          <div>
            <span>
              at <b style={{ color: AXIS }}>{pair(p, 2)}</b> the energy is <b>{whole(height(q, p))}</b>
            </span>
          </div>
        )}
        {tell.includes('tests') && (
          <div>
            <span>
              a = <b>{whole(a)}</b>
            </span>
            <span>
              ac − b² = <b>{whole(a * c - b * b)}</b>
            </span>
          </div>
        )}
        {tell.includes('values') && (
          <div>
            <span>
              λ = <b>{whole(l1)}</b> and <b>{whole(l2)}</b>
            </span>
          </div>
        )}
        {tell.includes('axes') && l2 > 1e-6 && (
          <div>
            <span>
              half axes <b>{whole(1 / Math.sqrt(l2))}</b> and <b>{whole(1 / Math.sqrt(l1))}</b>
            </span>
          </div>
        )}
        {tell.includes('kind') && (
          <div>
            <span>
              it’s <b>{WORDS[kind]}</b>
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

/** The same landscape as a wire net, seen from the side. */
function Side({ q }: { q: { a: number; b: number; c: number } }) {
  const [W, H] = [340, 170]
  const most = Math.max(...[0, 45, 90, 135].map((d) => Math.abs(height(q, [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)]))), 0.5)
  const at = (x: number, y: number) => {
    const z = Math.max(-1.6, Math.min(1.6, height(q, [x, y]) / most))
    return `${(W / 2 + 92 * (x - 0.55 * y)).toFixed(1)},${(H / 2 + 26 * (0.55 * x + y) - 36 * z).toFixed(1)}`
  }
  const steps = Array.from({ length: 11 }, (_, i) => -1 + i * 0.2)
  const fine = Array.from({ length: 31 }, (_, i) => -1 + i / 15)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The landscape from the side">
      <g fill="none" strokeWidth={1.3}>
        {steps.map((v) => (
          <path key={v} d={`M${fine.map((t) => at(t, v)).join('L')}`} stroke={UP} strokeOpacity={0.75} />
        ))}
        {steps.map((v) => (
          <path key={v} d={`M${fine.map((t) => at(v, t)).join('L')}`} stroke={DOWN} strokeOpacity={0.55} />
        ))}
      </g>
      <circle cx={W / 2} cy={H / 2} r={4.5} fill={AXIS} />
    </svg>
  )
}
