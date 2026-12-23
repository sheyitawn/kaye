import { useMemo, useState } from 'react'
import { islandsAt, type IslandsSetup } from '../engine/machinePics'
import { Readout } from './Readout'
import { COLORS, Square, X, Y } from './Square'
import { startValues, type Slider } from './Sliders'

export type IslandsParams = Omit<IslandsSetup, 'sliders'> & { sliders?: Slider[] }

/** Points with enough neighbours form islands. Tap one to see its circle. */
export function Islands({ params: p }: { params: IslandsParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), [on, setOn] = useState(0), key = JSON.stringify(vals), q = useMemo(() => islandsAt(p, JSON.parse(key)), [p, key]), me = q.pts[on], r = X(q.s.eps) - X(0), near = q.pts.filter((a) => Math.hypot(a[0] - me[0], a[1] - me[1]) <= q.s.eps + 1e-9).length
  return (
    <div className="plot">
      <Square label={`${q.out.groups} groups, ${q.out.odd} that belong to none`}>
        {q.pts.map((a, i) => q.core[i] && <circle key={`c${i}`} cx={X(a[0])} cy={Y(a[1])} r={r} fill={COLORS[q.of[i] % 8]} fillOpacity={0.07} />)}
        <circle cx={X(me[0])} cy={Y(me[1])} r={r} fill="none" stroke="var(--ink)" strokeWidth={1.8} strokeDasharray="4 3" />
        {q.pts.map((a, i) => { const look = { style: { cursor: 'pointer' }, onClick: () => setOn(i) }; return q.of[i] < 0 ? <path key={i} d={`M${X(a[0]) - 4},${Y(a[1]) - 4}l8,8m0,-8l-8,8`} stroke="var(--ink)" strokeWidth={2} {...look} /> : <circle key={i} cx={X(a[0])} cy={Y(a[1])} r={4.4} fill={q.core[i] ? COLORS[q.of[i] % 8] : 'var(--surface)'} stroke={q.core[i] ? 'var(--surface)' : COLORS[q.of[i] % 8]} strokeWidth={q.core[i] ? 1 : 2} {...look} /> })}
      </Square>
      <div className="plot-legend"><span>filled: enough neighbours</span><span>hollow: at the edge</span><span>× belongs to none</span></div>
      <div className="plot-read"><div><span>In the dashed circle: <b>{near}</b>, counting itself. {near >= q.s.min ? 'Enough.' : 'Not enough.'} Tap another.</span></div></div>
      <Readout p={p} out={q.out} vals={vals} onVals={setVals} />
    </div>
  )
}
