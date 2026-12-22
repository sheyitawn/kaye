import { useEffect, useRef, useState } from 'react'
import { chainMat, chainSolved, chainStart, crowd, rest, type ChainSetup } from '../engine/stay'
import { num, Sliders, startValues, type Slider } from './Sliders'
import { useWon } from './useWon'

export type ChainParams = Omit<ChainSetup, 'sliders'> & {
  sliders?: Slider[]
  names: string[]
  /** What moves: "buses". */
  what: string
  /** What one step is: "day". */
  step: string
  n?: number
  /** Draw all the steps from the start. */
  drawn?: boolean
}

const W = 340
const H = 210
const PAD = { l: 34, r: 74, t: 12, b: 26 }
const COLORS = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']

/** A crowd that moves between places by the same rule every day, and where it comes to rest. */
export function Chain({ params }: { params: ChainParams }) {
  const sliders = params.sliders ?? []
  const n = params.n ?? 12
  const [set, setSet] = useState(() => startValues(sliders))
  const [k, setK] = useState(params.drawn ? n : 0)
  const [run, setRun] = useState(false)
  const timer = useRef<ReturnType<typeof setInterval>>(undefined)
  useEffect(() => {
    if (!run) return
    timer.current = setInterval(() => setK((x) => Math.min(n, x + 1)), 260)
    return () => clearInterval(timer.current)
  }, [run, n])
  useEffect(() => {
    if (k >= n) setRun(false)
  }, [k, n])
  const p = chainMat(params, set)
  const start = chainStart(params, set)
  const total = start.reduce((s, x) => s + x, 0)
  const all = Array.from({ length: n + 1 }, (_, i) => crowd(p, start, i))
  const end = rest(p, start)
  const solved = chainSolved(params, set)
  useWon(solved)
  const x = (i: number) => PAD.l + (i / n) * (W - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + (1 - v / total) * (H - PAD.t - PAD.b)
  // Names at the right end, pushed apart when two lines end close together.
  const spots = all[k].map((v, i) => ({ i, y: y(v) })).sort((a, b) => a.y - b.y)
  spots.forEach((s, i) => i && (s.y = Math.max(s.y, spots[i - 1].y + 14)))
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${params.what} in ${params.names.join(', ')}, step by step`}>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <path d={`M${PAD.l},${y(f * total)}H${W - PAD.r}`} stroke="var(--edge)" />
            <text x={PAD.l - 5} y={y(f * total) + 4} textAnchor="end" className="svg-text" fontSize={10}>
              {num(f * total, 0)}
            </text>
          </g>
        ))}
        <text x={(PAD.l + W - PAD.r) / 2} y={H - 6} textAnchor="middle" className="svg-text" fontSize={11}>
          {params.step} {k}
        </text>
        {solved || !params.goal
          ? null
          : params.goal.ends.map((v, i) => <path key={i} d={`M${PAD.l},${y(v)}H${W - PAD.r}`} stroke={COLORS[i]} strokeDasharray="4 5" strokeWidth={1.6} />)}
        {params.names.map((_, i) => (
          <g key={i}>
            <path d={`M${all.slice(0, k + 1).map((u, j) => `${x(j).toFixed(1)},${y(u[i]).toFixed(1)}`).join('L')}`} fill="none" stroke={COLORS[i]} strokeWidth={2.4} />
            {all.slice(0, k + 1).map((u, j) => (
              <circle key={j} cx={x(j)} cy={y(u[i])} r={j === k ? 5 : 2.8} fill={COLORS[i]} stroke="var(--surface)" strokeWidth={j === k ? 1.5 : 0} />
            ))}
          </g>
        ))}
        {spots.map((s) => (
          <text key={s.i} x={x(k) + 9} y={s.y + 4} className="svg-text" fontSize={12} fontWeight={800} style={{ fill: COLORS[s.i] }}>
            {params.names[s.i]}
          </text>
        ))}
      </svg>
      <div className="row center">
        <button type="button" className="btn small" onClick={() => setK(0)} disabled={!k}>
          Back to the start
        </button>
        <button type="button" className="btn small" onClick={() => setK(Math.min(n, k + 1))} disabled={k >= n}>
          One {params.step}
        </button>
        <button type="button" className="btn small" onClick={() => setRun(true)} disabled={k >= n || run}>
          Run
        </button>
      </div>
      {!!sliders.length && <Sliders sliders={sliders} values={set} onChange={setSet} />}
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        <div>
          {params.names.map((name, i) => (
            <span key={name}>
              {name} <b style={{ color: COLORS[i] }}>{num(all[k][i], Math.abs(all[k][i] - Math.round(all[k][i])) < 0.05 ? 0 : 1)}</b>
            </span>
          ))}
        </div>
        <div>
          <span>{end ? `in the long run ${end.map((v) => num(v, Math.abs(v - Math.round(v)) < 0.05 ? 0 : 1)).join(' and ')}` : 'it never comes to rest'}</span>
        </div>
      </div>
    </div>
  )
}
