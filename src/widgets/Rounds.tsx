import { useState } from 'react'
import { press, roundsSolved, type Press, type RoundsSetup } from '../engine/evidence'
import { Goal } from './Goal'
import { num } from './Sliders'

export type RoundsParams = RoundsSetup & { digits?: number }
const W = 340
const COLORS = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)', 'var(--ink-3)', 'var(--ink)']

/** A belief over a few named states. One row of buttons moves the world, the other reports a reading. */
export function Rounds({ params }: { params: RoundsParams }) {
  const { states, acts = [], sees = [], digits = 1 } = params
  const [done, setDone] = useState<Press[]>([])
  const path = done.reduce((all, b) => [...all, press(params, all.at(-1)!, b)], [params.prior])
  const bel = path.at(-1)!
  const name = (b: Press) => ('act' in b ? acts[b.act].name : sees[b.see].name)
  const [H, L, R, T, B] = [178, 34, 328, 14, 30]
  const n = Math.max(5, done.length)
  const x = (i: number) => L + 14 + (i / n) * (R - L - 28)
  const y = (p: number) => T + (1 - p) * (H - T - B)
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={states.map((s, i) => `${s}: ${num(100 * bel[i], digits)} percent`).join(', ')}>
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <path d={`M${L},${y(v)}H${R}`} stroke="var(--line)" strokeWidth={1} />
            <text x={L - 5} y={y(v) + 3.5} textAnchor="end" className="svg-text" fontSize={10}>{100 * v}%</text>
          </g>
        ))}
        {done.map((b, i) => 'act' in b && <rect key={i} x={x(i)} y={T} width={x(i + 1) - x(i)} height={H - T - B} fill="var(--ink-3)" fillOpacity={0.12} />)}
        {states.map((s, k) => (
          <g key={s}>
            <path d={path.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p[k])}`).join('')} fill="none" stroke={COLORS[k]} strokeWidth={2.4} strokeLinejoin="round" />
            {path.map((p, i) => <circle key={i} cx={x(i)} cy={y(p[k])} r={i === done.length ? 5.5 : 3.5} fill={COLORS[k]} stroke="var(--surface)" strokeWidth={1.5} />)}
          </g>
        ))}
        {done.slice(-8).map((b, j) => {
          const i = done.length - Math.min(8, done.length) + j
          return <text key={i} x={(x(i) + x(i + 1)) / 2} y={H - 14} textAnchor="middle" className="svg-text" fontSize={10}>{'act' in b ? 'move' : 'look'}</text>
        })}
      </svg>
      <div className="plot-legend">
        {states.map((s, k) => (
          <span key={s}>
            <i style={{ background: COLORS[k] }} />
            {s} <b>{num(100 * bel[k], digits)}%</b>
          </span>
        ))}
      </div>
      {[acts.map((a, act) => ({ a, b: { act } as Press })), sees.map((a, see) => ({ a, b: { see } as Press }))].map((row, r) => row.length > 0 && (
        <div key={r} className="row center" style={{ gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
          {row.map(({ a, b }) => <button key={a.name} type="button" className="btn small" onClick={() => setDone([...done, b])}>{a.name}</button>)}
        </div>
      ))}
      <div className="row center">
        <button type="button" className="btn small ghost" disabled={!done.length} onClick={() => setDone([])}>Start again</button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={roundsSolved(params, done, bel)} />
        <div>
          <span>{done.length ? <>last: <b>{name(done.at(-1)!)}</b></> : 'Nothing has happened yet.'}</span>
          <span>presses <b>{done.length}</b></span>
        </div>
      </div>
    </div>
  )
}
