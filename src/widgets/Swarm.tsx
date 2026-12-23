import { useState } from 'react'
import { swarmAt, swarmRound, swarmSolved, swarmStart, swarmStep, type SwarmSetup } from '../engine/swarm'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type SwarmParams = Omit<SwarmSetup, 'sliders'> & { sliders?: Slider[]; read?: ('off' | 'eff' | 'kinds' | 'wide')[] }
const WORD = { move: 'Move', weigh: 'Weigh', copy: 'Copy', round: 'One round' }

/** Hundreds of guesses on a chart. Move them all, weigh them by a reading, copy the good ones. */
export function Swarm({ params }: { params: SwarmParams }) {
  const { r, marks, buttons, kind, read = ['off', 'eff', 'kinds'] } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [q, setQ] = useState(() => swarmStart(params, startValues(params.sliders ?? [])))
  const m = mapper(r), s = swarmAt(q), n = q.pts.length
  const all: Record<string, number> = { ...params.set, ...set }, shown = marks.slice(0, all.marks ?? marks.length)
  const again = (v: Record<string, number>) => { setSet(v); setQ(swarmStart(params, v)) }
  const say = { off: ['average is off by', `${num(s.off, 1)} m`], eff: ['guesses that count', `${num(s.eff, 0)} of ${n}`], kinds: ['different ancestors', String(s.kinds)], wide: ['spread of the swarm', `${num(s.wide, 1)} m`] } as const
  return (
    <div className="plot">
      <Board r={r} snap={1} handles={[]} label={`${n} guesses; their average is off by ${num(s.off, 1)} metres`}>
        {q.weighed && kind === 'range' && shown.map((k, i) => <circle key={i} cx={m.x(k[0])} cy={m.y(k[1])} r={Math.hypot(k[0] - q.at[0], k[1] - q.at[1]) * m.k} fill="none" stroke="var(--ink-3)" strokeWidth={1.3} strokeDasharray="4 4" />)}
        {q.weighed && kind === 'bearing' && shown.map((k, i) => { const [a, b] = [q.at[0] - k[0], q.at[1] - k[1]], d = Math.hypot(a, b); return <path key={i} d={`M${m.x(k[0])},${m.y(k[1])}L${m.x(k[0] + (a / d) * 3 * r)},${m.y(k[1] + (b / d) * 3 * r)}`} stroke="var(--ink-3)" strokeWidth={1.3} strokeDasharray="4 4" /> })}
        {q.pts.map((p, i) => { const size = Math.min(7, 2.1 * Math.sqrt(q.w[i] * n)); return size > 0.25 && Math.abs(p[0]) <= r && Math.abs(p[1]) <= r ? <circle key={i} cx={m.x(p[0])} cy={m.y(p[1])} r={size} fill="var(--plot-1)" fillOpacity={0.5} /> : null })}
        {shown.map((k, i) => (
          <g key={i}>
            <rect x={m.x(k[0]) - 6} y={m.y(k[1]) - 6} width={12} height={12} rx={2} fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.6} />
            <text x={m.x(k[0]) + 10} y={m.y(k[1]) - 8} className="svg-text halo" fontSize={12} fontWeight={800}>{'ABCD'[i]}</text>
          </g>
        ))}
        <circle cx={m.x(s.m[0])} cy={m.y(s.m[1])} r={6} fill="none" stroke="var(--plot-3)" strokeWidth={3} />
        <path d={`M${m.x(q.at[0])},${m.y(q.at[1]) - 9}l6,16l-6,-4l-6,4Z`} fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.4} />
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)', borderRadius: 9, width: 8, height: 8 }} />guesses, larger if they weigh more</span>
        <span><i style={{ background: 'var(--plot-3)' }} />their average</span>
        <span><i style={{ background: 'var(--ink)' }} />the boat</span>
      </div>
      <div className="row center" style={{ gap: 8, flexWrap: 'wrap' }}>
        {buttons.map((b) => <button key={b} type="button" className="btn small" onClick={() => setQ(b === 'round' ? swarmRound(params, set, q) : swarmStep(params, set, q, b))}>{WORD[b]}</button>)}
        <button type="button" className="btn small ghost" onClick={() => setQ(swarmStart(params, set))}>From the start</button>
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={again} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={swarmSolved(params, set, q)} />
        <div>
          {buttons.includes('round') ? <span>rounds <b>{q.moves}</b></span> : <span>pressed <b>{q.presses}</b></span>}
          {read.map((k) => <span key={k}>{say[k][0]} <b>{say[k][1]}</b></span>)}
        </div>
      </div>
    </div>
  )
}
