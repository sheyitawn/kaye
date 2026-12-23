import { useState } from 'react'
import { coverShare, coverSolved, team, type CoverSetup } from '../engine/longrun'
import { Goal } from './Goal'
import { num, Sliders, withUnit } from './Sliders'

export type CoverParams = CoverSetup & { range: [number, number] }
const [ON, DOT, MISS] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']
const [W, L, R, SHOWN] = [340, 12, 328, 20]

/** Twenty teams measure the same thing and each gives a range. How many ranges hold the truth? */
export function Cover({ params }: { params: CoverParams }) {
  const { factor, range, truth } = params
  const [c, setC] = useState(factor.value)
  const [teams, setTeams] = useState<{ mean: number; half: number }[]>([])
  const x = (v: number) => L + ((v - range[0]) / (range[1] - range[0])) * (R - L)
  const hit = (t: { mean: number; half: number }) => Math.abs(t.mean - truth) <= c * t.half
  const hits = teams.filter(hit).length
  const last = teams.slice(-SHOWN)
  const ask = (n: number) => setTeams([...teams, ...Array.from({ length: n }, () => team(params, Math.random))].slice(-20000))
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} 222`} role="img" aria-label={`${teams.length} teams, ${hits} ranges hold the truth`}>
        <path d={`M${x(truth)},16V206`} stroke={DOT} strokeWidth={2.2} strokeDasharray="6 4" />
        <text x={x(truth)} y={11} textAnchor="middle" className="svg-text" fontSize={11}>
          the truth, {withUnit(num(truth, 0), params.unit)}
        </text>
        {last.map((t, i) => {
          const y = 22 + i * 9.2
          const [a, b] = [Math.max(L, x(t.mean - c * t.half)), Math.min(R, x(t.mean + c * t.half))]
          const color = hit(t) ? ON : MISS
          return (
            <g key={i} stroke={color} strokeLinecap="round">
              <path d={`M${a},${y}H${b}`} strokeWidth={hit(t) ? 2.6 : 4} />
              <circle cx={Math.max(L, Math.min(R, x(t.mean)))} cy={y} r={2.6} fill={color} />
            </g>
          )
        })}
        {[range[0], range[1]].map((v, i) => (
          <text key={v} x={i ? R : L} y={219} textAnchor={i ? 'end' : 'start'} className="svg-text" fontSize={10}>
            {num(v, 0)}
          </text>
        ))}
        <text x={W / 2} y={219} textAnchor="middle" className="svg-text" fontSize={11}>
          {params.what} ({params.unit})
        </text>
      </svg>
      <Sliders sliders={[{ param: 'c', label: `Width: average ± ? · ${params.known ? 'σ' : 'S'}/√${params.n}`, ...factor }]} values={{ c }} onChange={(v) => setC(v.c)} />
      <div className="row center" style={{ gap: 8, flexWrap: 'wrap' }}>
        {[20, 1000].map((n) => (
          <button key={n} type="button" className="btn small" onClick={() => ask(n)}>
            {n} teams
          </button>
        ))}
        <button type="button" className="btn small ghost" onClick={() => setTeams([])} disabled={!teams.length}>
          Start again
        </button>
      </div>
      <div className="plot-legend">
        {[[ON, 'holds the truth'], [MISS, 'misses it']].map(([color, name]) => (
          <span key={name}>
            <i style={{ background: color }} />
            {name}
          </span>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={coverSolved(params, c, teams.length)} />
        <div>
          <span>
            teams <b>{teams.length}</b>
          </span>
          {teams.length > 0 && (
            <span>
              hold the truth <b style={{ color: ON }}>{num((100 * hits) / teams.length, 1)}%</b>
            </span>
          )}
          <span>
            in the long run <b>{num(100 * coverShare(params, c), 1)}%</b>
          </span>
        </div>
      </div>
    </div>
  )
}
