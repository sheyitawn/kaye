import { useState } from 'react'
import { axesSolved, coordinates, turned, type AxesSetup } from '../engine/nearest'
import { add, scale, type Vec } from '../engine/plane'
import { Arrow, Board, mapper, pair } from './Board'
import { Sliders } from './Sliders'
import { useWon } from './useWon'

export interface AxesParams extends AxesSetup {
  names?: [string, string]
  /** Whose axes they are. */
  who?: string
}

const ONE = 'var(--plot-1)'
const TWO = 'var(--plot-2)'
const P = 'var(--plot-3)'

/** One point, two descriptions: in the usual axes and in somebody else’s. */
export function Axes({ params }: { params: AxesParams }) {
  const r = params.r ?? 5
  const [b1, setB1] = useState<Vec>(params.b1)
  const [b2, setB2] = useState<Vec>(params.b2)
  const [p, setP] = useState<Vec>(params.p)
  const [set, setSet] = useState<Record<string, number>>({ angle: params.slider?.value ?? 0 })
  const [u, v] = params.slider ? [turned(b1, set.angle), turned(b2, set.angle)] : [b1, b2]
  const c = coordinates(u, v, p)
  const solved = axesSolved(params, u, v, p)
  useWon(solved)
  const can = params.drag ?? ['p']
  const [n1, n2] = params.names ?? ['b₁', 'b₂']
  const m = mapper(r)
  const far = 12
  const at = (q: Vec) => `${m.x(q[0]).toFixed(1)},${m.y(q[1]).toFixed(1)}`
  const lines = Array.from({ length: 2 * far + 1 }, (_, i) => i - far)
  return (
    <div className="plot">
      <Board
        r={r}
        snap={params.snap ?? 1}
        label="A point and two pairs of axes"
        handles={[
          ...(can.includes('b1') ? [{ name: n1, at: b1, color: ONE, move: setB1 }] : []),
          ...(can.includes('b2') ? [{ name: n2, at: b2, color: TWO, move: setB2 }] : []),
          ...(can.includes('p') ? [{ name: 'the point', at: p, color: P, move: setP }] : []),
        ]}
      >
        {c && (
          <g strokeOpacity={0.4} strokeWidth={1.1}>
            {lines.map((k) => (
              <g key={k}>
                <path d={`M${at(add(scale(k, v), scale(-far, u)))}L${at(add(scale(k, v), scale(far, u)))}`} stroke={ONE} />
                <path d={`M${at(add(scale(k, u), scale(-far, v)))}L${at(add(scale(k, u), scale(far, v)))}`} stroke={TWO} />
              </g>
            ))}
          </g>
        )}
        {c && (
          <g strokeDasharray="6 4" strokeWidth={2.4} fill="none">
            <path d={`M${at([0, 0])}L${at(scale(c[0], u))}`} stroke={ONE} />
            <path d={`M${at(scale(c[0], u))}L${at(p)}`} stroke={TWO} />
          </g>
        )}
        <Arrow r={r} to={u} color={ONE} name={n1} />
        <Arrow r={r} to={v} color={TWO} name={n2} />
        {!can.includes('p') && <circle cx={m.x(p[0])} cy={m.y(p[1])} r={8} fill={P} stroke="var(--surface)" strokeWidth={2} />}
      </Board>
      {params.slider && <Sliders sliders={[params.slider]} values={set} onChange={setSet} />}
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        <div>
          <span>
            usual axes <b>{pair(p, 2)}</b>
          </span>
          <span>
            {params.who ?? 'the other axes'} <b style={{ color: P }}>{c ? pair(c.map((x) => Math.round(x * 100) / 100) as Vec, 2) : 'no numbers: the axes lie on one line'}</b>
          </span>
        </div>
      </div>
    </div>
  )
}
