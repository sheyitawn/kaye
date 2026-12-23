import { useState } from 'react'
import { banditAt, banditSolved, type BanditSetup } from '../engine/machinePics'
import { Goal } from './Goal'
import { num } from './Sliders'
import { play } from '../ui/sound'

/** A few places, a few trips, and no idea which place is best. */
export function Bandit({ params: p }: { params: BanditSetup }) {
  const [visits, setVisits] = useState<number[]>([]), s = banditAt(p, visits), over = s.left === 0, best = Math.max(...p.places.map((x) => x.p)), last = visits.length ? s.log.at(-1)! : null
  const go = (i: number) => { const ok = banditAt(p, [...visits, i]).log.at(-1)!; setVisits([...visits, i]); play(ok ? 'correct' : 'tap', { level: 0.5 }) }
  return (
    <div className="plot">
      <div className="plot-read"><Goal goal={p.goal} solved={banditSolved(p, visits)} /></div>
      {p.places.map((x, i) => <button key={x.name} type="button" className="btn ghost" data-sound="none" disabled={over} onClick={() => go(i)} style={{ width: '100%', justifyContent: 'space-between', display: 'flex', gap: 8 }}>
        <span>{x.name}</span>
        <span className="small"><b>{s.hits[i]}</b> of {s.tries[i]} trips{s.tries[i] ? `, ${num((100 * s.hits[i]) / s.tries[i], 0)}%` : ''}{over ? ` · really ${num(100 * x.p, 0)}%` : ''}</span>
      </button>)}
      <svg viewBox="0 0 340 26" role="img" aria-label={`${visits.length} trips made, ${s.finds} with a find`}>{Array.from({ length: p.trips }, (_, i) => { const w = 340 / p.trips; return <rect key={i} x={i * w + 1} y={4} width={w - 2} height={18} rx={3} fill={i >= visits.length ? 'var(--surface-3)' : s.log[i] ? 'var(--gold)' : 'var(--ink-3)'} /> })}</svg>
      <div className="plot-read" aria-live="polite">
        <div><span>trips left <b>{s.left}</b></span><span>finds <b>{s.finds}</b></span>{last !== null && !over && <span>{last ? 'A full net.' : 'Nothing this time.'}</span>}</div>
        {over && <div><span>Always the best place: about <b>{num(best * p.trips, 0)}</b> finds on average. Places at random: about <b>{num((p.trips * p.places.reduce((a, x) => a + x.p, 0)) / p.places.length, 0)}</b>.</span></div>}
      </div>
      {over && <button type="button" className="btn small primary" onClick={() => setVisits([])}>Once more</button>}
    </div>
  )
}
