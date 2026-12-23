import { useState } from 'react'
import { BOTTLES, guardianAt, ZONE } from '../engine/drill'
import type { Pic } from '../engine/sea'
import { Board, mapper } from './Board'
import { Bottle } from './Bottle'
import { Chips, plain } from './Chips'
import { Craft } from './Quays'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type GuardianParams = Omit<Pic, 'sliders'> & { sliders?: Slider[] }
const R = 50, m = mapper(R)
/** A clever planner goes for the nearest bottle. A simple guard only knows one thing: not into the circle. */
export function Guardian({ params: p }: { params: GuardianParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, film, out } = guardianAt(p, vals), [t, controls] = useFilm(s.T, 10, s.T), past = film.filter((q) => q.t <= t + 1e-6), now = past.at(-1)!
  // One stroke per piece, so that the colour changes where the guard takes over.
  const runs: (typeof film)[] = []; for (const q of past) { const l = runs.at(-1); if (l && l.at(-1)!.guard === q.guard) l.push(q); else runs.push(l ? [l.at(-1)!, { ...q }] : [q]) }
  return (
    <div className="plot">
      <Board r={R} snap={1} bare handles={[]} label={`${out.got} bottles, ${out.takes} times the guard took over`}>
        <circle cx={m.x(ZONE.x)} cy={m.y(ZONE.y)} r={ZONE.R * m.k} fill="var(--red)" fillOpacity={0.14} stroke="var(--red)" strokeWidth={2} strokeDasharray="6 4" /><text x={m.x(ZONE.x)} y={m.y(ZONE.y + ZONE.R) - 6} textAnchor="middle" className="svg-text halo" fontSize={11}>people swim here</text>
        {runs.map((l, i) => <path key={i} d={l.map((q, k) => `${k ? 'L' : 'M'}${m.x(q.x).toFixed(1)},${m.y(q.y).toFixed(1)}`).join('')} fill="none" stroke={l.at(-1)!.guard ? 'var(--violet)' : 'var(--plot-1)'} strokeWidth={l.at(-1)!.guard ? 4 : 2.2} />)}
        {BOTTLES.map((b, i) => <g key={i} opacity={past.some((q) => Math.hypot(q.x - b[0], q.y - b[1]) < 2.2) ? 0.2 : 1}><Bottle x={m.x(b[0])} y={m.y(b[1])} h={19} turn={i * 37} /></g>)}
        <Craft at={[now.x, now.y, now.h]} m={m} color={now.guard ? 'var(--violet)' : 'var(--ink)'} />
      </Board>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-1)' }} />the clever planner steers</span><span><i style={{ background: 'var(--violet)' }} />the guard steers</span></div>
      {controls}
      <Chips sliders={p.sliders} vals={vals} onVals={setVals} />
      <Readout p={plain(p)} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
