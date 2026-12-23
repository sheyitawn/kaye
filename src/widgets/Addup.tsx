import { Fragment, useState } from 'react'
import { addUp, type AddupSetup } from '../engine/curves'
import { Goal } from './Goal'
import { tidy } from './Graph'
import { num, Sliders } from './Sliders'

const W = 340
const [L, R, BASE] = [14, 326, 96]
const ON = 'var(--plot-1)'

/** Every pair of values has its cell. The pairs with the same sum lie on a slope: together they are one bar. */
export function Addup({ params }: { params: AddupSetup }) {
  const { x, y } = params
  const [sum, setSum] = useState(params.start)
  const total = addUp(x, y)
  const rows = y.at.map((v, i) => ({ v, p: y.p[i] })).reverse()
  const top = Math.max(...x.p) * Math.max(...y.p)
  const cell = { display: 'grid', placeItems: 'center', minHeight: Math.min(36, 220 / rows.length), borderRadius: 6, fontWeight: 700, fontSize: x.at.length > 5 ? 11 : 13 } as const
  const slot = (R - L) / total.at.length
  const high = Math.max(...total.p)
  const now = total.p[total.at.indexOf(sum)] ?? 0
  const [lo, hi] = [total.at[0], total.at[total.at.length - 1]]
  return (
    <div className="plot">
      <p className="small muted" style={{ margin: '0 0 6px' }}>
        Across: {x.name}. Up: {y.name}.
      </p>
      <div role="img" aria-label={`Chances of all pairs. Sum ${sum}: ${num(now, 3)}`} style={{ display: 'grid', gridTemplateColumns: `auto repeat(${x.at.length}, 1fr)`, gap: 3 }}>
        {rows.map((r) => (
          <Fragment key={r.v}>
            <span style={{ ...cell, padding: '0 6px', color: 'var(--ink-2)' }}>{r.v}</span>
            {x.at.map((v, j) => {
              const on = Math.abs(v + r.v - sum) < 1e-9
              return (
                <span key={v} style={{ ...cell, background: `color-mix(in srgb, ${on ? ON : 'var(--ink-3)'} ${Math.round((on ? 25 : 6) + ((on ? 55 : 30) * x.p[j] * r.p) / top)}%, var(--surface-2))`, color: on ? 'var(--ink)' : 'var(--ink-2)' }}>
                  {tidy(x.p[j] * r.p, x.at.length > 5 ? 3 : 3)}
                </span>
              )
            })}
          </Fragment>
        ))}
        <span />
        {x.at.map((v) => (
          <span key={v} className="small center" style={{ fontWeight: 700, color: 'var(--ink-2)' }}>
            {v}
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} 116`} role="img" aria-label="The chance of each sum" style={{ marginTop: 6 }}>
        <path d={`M${L},${BASE}H${R}`} stroke="var(--ink-3)" strokeWidth={1.2} />
        {total.at.map((v, i) => {
          const h = (total.p[i] / high) * (BASE - 18)
          const on = v === sum
          return (
            <g key={v}>
              <rect x={L + i * slot + slot * 0.12} y={BASE - h} width={slot * 0.76} height={h} rx={3} fill={on ? ON : 'var(--ink-3)'} fillOpacity={on ? 0.8 : 0.4} />
              <text x={L + (i + 0.5) * slot} y={BASE + 14} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={on ? 800 : 500}>
                {v}
              </text>
            </g>
          )
        })}
      </svg>
      <Sliders sliders={[{ param: 'sum', label: 'the sum', min: lo, max: hi, step: 1, value: sum }]} values={{ sum }} onChange={(v) => setSum(v.sum)} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={params.goal?.sum === sum} />
        <div>
          <span>
            sum {sum}: <b style={{ color: ON }}>{num(now, 3)}</b>
          </span>
        </div>
      </div>
    </div>
  )
}
