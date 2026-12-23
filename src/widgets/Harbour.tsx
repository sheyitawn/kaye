import { useState } from 'react'
import { clouds, harbourCarry, harbourNear, harbourRound, harbourSet, harbourSolved, harbourStart, type HarbourSetup } from '../engine/where'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { Craft, Guesses, Quays } from './Quays'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type HarbourParams = Omit<HarbourSetup, 'sliders'> & { sliders?: Slider[]; read?: ('near' | 'fresh' | 'clouds' | 'mood')[] }

/** Hundreds of guesses about where the boat is and where she heads, thinned out by one sweep after another. */
export function Harbour({ params }: { params: HarbourParams }) {
  const { read = ['near'] } = params, [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [q, setQ] = useState(() => harbourStart(params, startValues(params.sliders ?? []))), m = mapper(30), near = harbourNear(q)
  const again = (v: Record<string, number>) => { setSet(v); setQ(harbourStart(params, v)) }
  const go = (n: number) => { let s = q; for (let i = 0; i < n; i++) s = harbourRound(params, set, s); setQ(s) }
  const say = {
    near: ['guesses near the boat', `${num(near, 0)}%`], fresh: ['thrown in anew', `${num(q.fresh, 0)}%`], clouds: ['clouds', String(clouds(q.pts))],
    mood: ['sweeps fit: lately / usually', q.rounds ? `${num(q.fast, 2)} / ${num(q.slow, 2)}` : '–'],
  } as const
  return (
    <div className="plot">
      <Board r={30} snap={1} bare handles={[]} label={`${harbourSet(params, set).n} guesses in a harbour; ${num(near, 0)} percent are near the boat`}>
        <Quays map={params.map} m={m} />
        {q.rays.map((r, i) => <path key={i} d={`M${m.x(q.at[0])},${m.y(q.at[1])}l${r.z * m.k * Math.sin(q.at[2] + r.a)},${-r.z * m.k * Math.cos(q.at[2] + r.a)}`} stroke="var(--ink-3)" strokeWidth={0.9} strokeOpacity={0.6} strokeDasharray="3 3" />)}
        <Guesses pts={q.pts} m={m} r={30} opacity={0.55} tail={5} />
        <Craft at={q.at} m={m} size={1.2} />
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)', borderRadius: 9, width: 8, height: 8 }} />guesses</span>
        <span><i style={{ background: 'var(--ink)' }} />the boat and her beams</span>
      </div>
      <div className="row center" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn small" onClick={() => go(1)}>One round</button>
        <button type="button" className="btn small" onClick={() => go(5)}>Five rounds</button>
        {params.carry && <button type="button" className="btn small" disabled={q.carried} onClick={() => setQ(harbourCarry(params, q))}>Carry her off</button>}
        <button type="button" className="btn small ghost" onClick={() => setQ(harbourStart(params, set))}>From the start</button>
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={again} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={harbourSolved(params, set, q)} />
        <div>
          <span>{q.carried ? 'rounds since' : 'rounds'} <b>{q.carried ? q.since : q.rounds}</b></span>
          {read.map((k) => <span key={k}>{say[k][0]} <b>{say[k][1]}</b></span>)}
        </div>
      </div>
    </div>
  )
}
