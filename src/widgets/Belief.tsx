import { useState } from 'react'
import { beliefs, beliefSolved, type BeliefSetup } from '../engine/chance'
import { Goal } from './Goal'
import { num } from './Sliders'

const W = 340
const H = 196
const PAD = { l: 48, r: 12, t: 10, b: 22 }
const LINE = 'var(--plot-1)'
const logit = (p: number) => Math.log10(p / (1 - p))
const times = (v: number) => (v >= 100 ? num(v, 0) : v >= 10 ? num(v, 1).replace(/\.0$/, '') : num(v, 2).replace(/\.?0+$/, ''))

/** One belief, pushed up or down by one piece of evidence after the other. */
export function Belief({ params }: { params: BeliefSetup }) {
  const [heard, setHeard] = useState<number[]>([])
  const [log, setLog] = useState(!!params.log)
  const path = beliefs(params, heard)
  const now = path.at(-1)!
  const solved = beliefSolved(params, heard)
  const n = Math.max(6, heard.length)
  const reach = 4
  const x = (i: number) => PAD.l + (i / n) * (W - PAD.l - PAD.r)
  const y = (p: number) => PAD.t + (log ? (reach - Math.max(-reach, Math.min(reach, logit(p)))) / (2 * reach) : 1 - p) * (H - PAD.t - PAD.b)
  const marks: [string, number][] = log ? [['1000 : 1', 1000 / 1001], ['30 : 1', 30 / 31], ['1 : 1', 0.5], ['1 : 30', 1 / 31], ['1 : 1000', 1 / 1001]] : [['100%', 1], ['50%', 0.5], ['0%', 0]]
  const odds = now / (1 - now)
  return (
    <div className="plot">
      <div className="segmented" role="group" aria-label="How to draw it">
        <button type="button" aria-pressed={!log} onClick={() => setLog(false)}>
          In percent
        </button>
        <button type="button" aria-pressed={log} onClick={() => setLog(true)}>
          As odds
        </button>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`The belief after each piece of evidence, now ${num(100 * now, 1)} percent`}>
        {marks.map(([label, p]) => (
          <g key={label}>
            <path d={`M${PAD.l},${y(p)}H${W - PAD.r}`} stroke="var(--line)" />
            <text x={PAD.l - 5} y={y(p) + 3.5} textAnchor="end" className="svg-text" fontSize={10}>
              {label}
            </text>
          </g>
        ))}
        <path d={path.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p).toFixed(1)}`).join('')} stroke={LINE} strokeWidth={2.4} fill="none" />
        {path.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p)} r={i === path.length - 1 ? 6.5 : 4} fill={LINE} />
        ))}
        <text x={W - PAD.r} y={H - 6} textAnchor="end" className="svg-text" fontSize={10}>
          pieces of evidence
        </text>
      </svg>
      <div className="row center" style={{ flexWrap: 'wrap', gap: 8 }}>
        {params.signals.map((s, i) => (
          <button key={s.name} type="button" className="btn small" onClick={() => heard.length < 24 && setHeard([...heard, i])}>
            {s.name}
          </button>
        ))}
        <button type="button" className="btn small ghost" disabled={!heard.length} onClick={() => setHeard([])}>
          Start again
        </button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>
            {params.what}: <b style={{ color: LINE }}>{num(100 * now, now > 0.995 || now < 0.005 ? 2 : 1)}%</b>
          </span>
          <span>
            odds <b>{odds >= 1 ? `${times(odds)} : 1` : `1 : ${times(1 / odds)}`}</b>
          </span>
        </div>
      </div>
    </div>
  )
}
