import { useState } from 'react'
import { carry, RULES, type CarrySetup, type RuleName } from '../engine/numbers'
import { Goal } from './Goal'
import { tidy } from './Graph'

const W = 340
const [L, R] = [16, 324]
const COLORS = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)', 'var(--ink-3)', 'var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']
const [TOP, MID, LOW] = [96, 156, 268]

/** Each bar of X is carried to the value the rule gives it. Bars that land together are stacked, never changed in height. */
export function Carry({ params }: { params: CarrySetup }) {
  const { x, from, to } = params
  const [rule, setRule] = useState<RuleName>('same')
  const y = carry(x, rule)
  const solved = params.goal?.rule === rule
  const slot = (R - L) / (to - from + 1)
  const X = (v: number) => L + (v - from + 0.5) * slot
  const wide = Math.min(34, slot * 0.76)
  const high = Math.max(...params.rules.flatMap((r) => carry(x, r).p), ...x.p)
  const H = (p: number) => (p / high) * (LOW - MID - 34)
  const small = (p: number) => (p / high) * (TOP - 24)
  const stack = new Map<number, number>()
  const every = to - from > 12 ? 2 : 1
  const marks = Array.from({ length: to - from + 1 }, (_, i) => from + i)
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} 290`} role="img" aria-label={`${RULES[rule].label}: ${y.at.map((v, i) => `${v} with chance ${tidy(y.p[i], 3)}`).join(', ')}`}>
        <text x={L} y={13} className="svg-text" fontSize={12} fontWeight={800}>
          X
        </text>
        <text x={L} y={MID + 2} className="svg-text halo" fontSize={12} fontWeight={800}>
          {RULES[rule].label}
        </text>
        {[TOP, LOW].map((b) => (
          <g key={b}>
            <path d={`M${L},${b}H${R}`} stroke="var(--ink-3)" strokeWidth={1.2} />
            {marks.filter((v) => (v - from) % every === 0).map((v) => (
              <text key={v} x={X(v)} y={b + 14} textAnchor="middle" className="svg-text" fontSize={10.5}>
                {String(v).replace('-', '−')}
              </text>
            ))}
          </g>
        ))}
        {x.at.map((v, i) => {
          const g = RULES[rule].f(v)
          const under = stack.get(g) ?? 0
          stack.set(g, under + H(x.p[i]))
          const color = COLORS[i % COLORS.length]
          return (
            <g key={v}>
              <rect x={X(v) - wide / 2} y={TOP - small(x.p[i])} width={wide} height={small(x.p[i])} rx={3} fill={color} fillOpacity={0.62} />
              <path d={`M${X(v)},${TOP + 18}C${X(v)},${MID - 14} ${X(g)},${MID - 14} ${X(g)},${LOW - H(y.p[y.at.indexOf(g)]) - 18}`} stroke={color} strokeWidth={1.4} strokeDasharray="4 4" fill="none" opacity={0.75} />
              <rect x={X(g) - wide / 2} y={LOW - under - H(x.p[i])} width={wide} height={Math.max(0, H(x.p[i]) - 1.5)} rx={3} fill={color} fillOpacity={0.62} style={{ transition: 'all 0.3s' }} />
            </g>
          )
        })}
        {y.at.map((v, i) => (
          <text key={v} x={X(v)} y={LOW - H(y.p[i]) - 5} textAnchor="middle" className="svg-text halo" fontSize={Math.min(11, slot * 0.62 + 2)} fontWeight={800} style={{ fill: 'var(--ink)' }}>
            {tidy(y.p[i])}
          </text>
        ))}
      </svg>
      <div className="row center" style={{ gap: 8, flexWrap: 'wrap' }}>
        {(['same', ...params.rules] as RuleName[]).map((r) => (
          <button key={r} type="button" className={`btn small${r === rule ? '' : ' ghost'}`} aria-pressed={r === rule} onClick={() => setRule(r)}>
            {RULES[r].label}
          </button>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>
            values of {RULES[rule].label}: <b>{y.at.map((v) => String(v).replace('-', '−')).join(', ')}</b>
          </span>
        </div>
      </div>
    </div>
  )
}
