import { useState } from 'react'
import { CANOE, drillAt, DRILL_T, ENDS, HOME, ROCKS, ROUND, SHALLOW } from '../engine/drill'
import type { Pic } from '../engine/sea'
import { Board, mapper } from './Board'
import { Chips, plain } from './Chips'
import { Craft } from './Quays'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type DrillParams = Omit<Pic, 'sliders'> & { sliders?: Slider[] }
const R = 60, m = mapper(R)
/** A boat on her round. Something breaks. What should she do? */
export function Drill({ params: p }: { params: DrillParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, film, end, out } = drillAt(p, vals), T = film.at(-1)!.t, [t, controls] = useFilm(T, 14, DRILL_T, 's'), past = film.filter((q) => q.t <= t + 1e-6), now = past.at(-1)!, over = t >= T - 0.01, path = (l: typeof film) => l.map((q, i) => `${i ? 'L' : 'M'}${m.x(q.x).toFixed(1)},${m.y(q.y).toFixed(1)}`).join('')
  return (
    <div className="plot">
      <Board r={R} snap={1} bare handles={[]} label={ENDS[end]}>
        <rect x={m.x(-R)} y={m.y(R)} width={(ROCKS + R) * m.k} height={(R - SHALLOW) * m.k} fill="var(--plot-2)" fillOpacity={0.26} />
        <rect x={m.x(-R)} y={m.y(SHALLOW)} width={(ROCKS + R) * m.k} height={(R + SHALLOW) * m.k} fill="var(--plot-2)" fillOpacity={0.1} />
        <path d={`M${m.x(ROCKS)},${m.y(R)}${Array.from({ length: 12 }, (_, i) => `l${i % 2 ? 6 : -6},${(2 * R * m.k) / 12}`).join('')}H${m.x(R)}V${m.y(R)}z`} fill="var(--ink-3)" fillOpacity={0.55} />
        <text x={m.x(-R) + 6} y={m.y(R) + 14} className="svg-text" fontSize={11}>deep: the anchor drags</text><text x={m.x(-R) + 6} y={m.y(SHALLOW) + 14} className="svg-text" fontSize={11}>shallow</text>
        <path d={ROUND.map((q, i) => `${i ? 'L' : 'M'}${m.x(q[0])},${m.y(q[1])}`).join('')} fill="none" stroke="var(--ink)" strokeDasharray="5 5" strokeWidth={1.4} />
        <rect x={m.x(HOME[0]) - 9} y={m.y(HOME[1]) - 5} width={18} height={12} rx={3} fill="var(--gold)" stroke="var(--ink)" />
        <ellipse cx={m.x(CANOE[0])} cy={m.y(CANOE[1])} rx={10} ry={3.6} fill="var(--plot-3)" stroke="var(--ink)" />
        <path d={path(past.filter((q) => q.t <= s.when || !s.fault))} fill="none" stroke="var(--plot-2)" strokeWidth={2.6} />
        {!!s.fault && t > s.when && <><path d={path(past.filter((q) => q.t >= s.when - 0.5))} fill="none" stroke="var(--plot-1)" strokeWidth={2.6} />{(() => { const q = film.find((f) => f.t >= s.when)!; return q && <circle cx={m.x(q.x)} cy={m.y(q.y)} r={5} fill="var(--red)" stroke="var(--surface)" strokeWidth={1.6} /> })()}</>}
        {s.fault === 1 && t > s.when && <circle cx={m.x(now.ex)} cy={m.y(now.ey)} r={7} fill="none" stroke="var(--violet)" strokeWidth={2} strokeDasharray="3 3" />}
        <Craft at={[now.x, now.y, now.h]} m={m} />
        <path d={`M${m.x(-6)},${m.y(-52)}h34m-7,-5l8,5l-8,5`} fill="none" stroke="var(--blue-text)" strokeWidth={2.2} /><text x={m.x(-6)} y={m.y(-52) + 16} className="svg-text" fontSize={11}>current</text>
      </Board>
      <div className="plot-legend"><span><b>{over ? ENDS[end] : `Now: ${now.state}`}</b></span><span><i style={{ background: 'var(--plot-3)' }} />canoe</span><span><i style={{ background: 'var(--gold)' }} />home</span>{s.fault === 1 && <span><i style={{ background: 'var(--violet)' }} />where she thinks she is</span>}</div>
      {controls}
      <Chips sliders={p.sliders} vals={vals} onVals={setVals} />
      <Readout p={plain(p)} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
