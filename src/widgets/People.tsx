import { useState } from 'react'
import { peopleAt, peopleSolved, type PeopleSetup } from '../engine/studies'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type PeopleParams = Omit<PeopleSetup, 'sliders'> & { sliders: Slider[] }
/** A thousand people as dots: who gets it anyway, and who on top of that, or who is spared. */
export function People({ params: p }: { params: PeopleParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders)), { s, of, now, diff, out } = peopleAt(p, vals), across = of > 200 ? 40 : 20, C = 324 / across, rows = Math.ceil(of / across), low = Math.round(Math.min(s.base, now)), high = Math.round(Math.max(s.base, now)), seen = [low > 0, diff > 0 && high > low, diff < 0 && high > low], n = p.names
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${rows * C + 8}`} role="img" aria-label={`Of ${of} people ${num(s.base, 0)} without it, ${num(now, 0)} with it`}>
        {Array.from({ length: of }, (_, i) => { const kind = i < low ? 0 : i < high ? (diff > 0 ? 1 : 2) : 3; return <circle key={i} cx={8 + ((i % across) + 0.5) * C} cy={4 + (Math.floor(i / across) + 0.5) * C} r={C * 0.36} fill={kind === 0 ? 'var(--ink-3)' : kind === 1 ? 'var(--plot-1)' : kind === 2 ? 'var(--surface)' : 'var(--surface-2)'} stroke={kind === 2 ? 'var(--plot-2)' : 'none'} strokeWidth={1.8} /> })}
      </svg>
      <div className="plot-legend">
        {seen[0] && <span><i style={{ background: 'var(--ink-3)', width: 9, height: 9, borderRadius: 9 }} />{n.ill}</span>}
        {seen[1] && <span><i style={{ background: 'var(--plot-1)', width: 9, height: 9, borderRadius: 9 }} />{n.more}</span>}
        {seen[2] && <span><i style={{ border: '2px solid var(--plot-2)', width: 9, height: 9, borderRadius: 9, boxSizing: 'border-box' }} />{n.less}</span>}
      </div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} solved={p.goal ? peopleSolved(p, vals) : undefined} />
    </div>
  )
}
