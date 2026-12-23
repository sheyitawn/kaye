import { useId, useState } from 'react'
import { stakeAt, stakeSolved, type StakeSetup } from '../engine/longrun'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { num, Sliders } from './Sliders'

export type StakeParams = StakeSetup & { /** What a round is: "month". */ round: [string, string]; what: string }
const [ON, DOT, THIRD] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']
const [W, H, L, R, T, B, RUNS] = [340, 220, 46, 332, 18, 196, 12]
/** 0.001 to 1000 times the start, each line ten times the one before. */
const [LOW, HIGH] = [-4, 4]
const said = (e: number) => (e >= 0 ? `×${10 ** e}` : `÷${10 ** -e}`)
/** 1.6 × 10⁹ would frighten: words instead. */
const times = (v: number) => (v >= 1e6 ? `${num(v / 1e6, 0)} million` : v >= 100 ? num(v, 0) : v >= 0.1 ? num(v, 2) : num(v, Math.min(8, 1 - Math.floor(Math.log10(v)))))

/** Every round you stake a share of what you have. Twelve people do the same, on a scale where each line is ten times the last. */
export function Stake({ params }: { params: StakeParams }) {
  const clip = useId()
  const [f, setF] = useState(params.f.value)
  const [paths, setPaths] = useState<number[][]>([])
  const [played, setPlayed] = useState(0)
  const s = stakeAt(params, f)
  const x = (k: number) => L + (k / params.rounds) * (R - L)
  const y = (v: number) => T + ((HIGH - Math.log10(Math.max(v, 1e-300))) / (HIGH - LOW)) * (B - T)
  const play = () => {
    setPaths(Array.from({ length: RUNS }, () => { let v = 1; return [1, ...Array.from({ length: params.rounds }, () => (v *= Math.random() < 0.5 ? 1 + f * params.up : 1 - f * params.down))] }))
    setPlayed(played + 1)
  }
  const line = (per: number) => Array.from({ length: params.rounds + 1 }, (_, k): Pt => [x(k), y(per ** k)]).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('')
  const ends = paths.map((p) => p[p.length - 1]).sort((a, b) => a - b)
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${params.what} of ${RUNS} people over ${params.rounds} ${params.round[1]}`}>
        {Array.from({ length: (HIGH - LOW) / 2 + 1 }, (_, i) => LOW + 2 * i).map((e) => (
          <g key={e}>
            <path d={`M${L},${y(10 ** e)}H${R}`} stroke={e ? 'var(--line)' : 'var(--ink-3)'} strokeWidth={e ? 1 : 1.4} />
            <text x={L - 5} y={y(10 ** e) + 3.5} textAnchor="end" className="svg-text" fontSize={10}>
              {e ? said(e) : 'start'}
            </text>
          </g>
        ))}
        <text x={2} y={10} className="svg-text" fontSize={11}>
          {params.what}
        </text>
        <text x={R} y={H - 6} textAnchor="end" className="svg-text" fontSize={11}>
          {params.rounds} {params.round[1]}
        </text>
        <clipPath id={clip}>
          <rect x={L} y={T - 1} width={R - L + 2} height={B - T + 2} />
        </clipPath>
        <g fill="none" strokeLinejoin="round" clipPath={`url(#${clip})`}>
          {paths.map((p, i) => (
            <path key={i} d={p.map((v, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)},${y(v).toFixed(1)}`).join('')} stroke={ON} strokeWidth={1.3} strokeOpacity={0.55} />
          ))}
          <path d={line(s.average)} stroke={DOT} strokeWidth={2.4} strokeDasharray="7 5" />
          <path d={line(s.typical)} stroke={THIRD} strokeWidth={2.8} />
        </g>
      </svg>
      <Sliders sliders={[{ param: 'f', label: 'Share you stake every time', ...params.f }]} values={{ f }} onChange={(v) => { setF(v.f); setPaths([]) }} />
      <div className="row center" style={{ gap: 8 }}>
        <button type="button" className="btn small" onClick={play}>
          {RUNS} people play {params.rounds} {params.round[1]}
        </button>
      </div>
      <div className="plot-legend">
        {[[ON, 'one person'], [DOT, 'average of all'], [THIRD, 'typical person']].map(([c, name]) => (
          <span key={name}>
            <i style={{ background: c }} />
            {name}
          </span>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={stakeSolved(params, f, played)} />
        <div>
          <span>
            per {params.round[0]}: average <b style={{ color: DOT }}>×{num(s.average, 3)}</b>
          </span>
          <span>
            typical <b style={{ color: THIRD }}>×{num(s.typical, 3)}</b>
          </span>
        </div>
        {ends.length > 0 && (
          <div>
            <span>
              worst <b>×{times(ends[0])}</b>
            </span>
            <span>
              middle <b>×{times((ends[RUNS / 2 - 1] * ends[RUNS / 2]) ** 0.5)}</b>
            </span>
            <span>
              best <b>×{times(ends[RUNS - 1])}</b>
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
