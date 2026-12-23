import { useState } from 'react'
import { starchAt, starchSolved, type StarchSetup } from '../engine/sugar'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type StarchParams = Omit<StarchSetup, 'sliders'> & { sliders: Slider[] }
const [W, H] = [340, 196]
/** Rings of glucose in a chain, with or without branches. Every round of cutting takes one ring off each free end. */
export function Starch({ params: p }: { params: StarchParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders)), { s, list, lanes, free, out } = starchAt(p, vals), deep = Math.max(...list.map((b) => b.depth))
  const dx = Math.min(24, (W - 28) / Math.max(1, deep)), dy = Math.min(26, (H - 28) / Math.max(1, lanes)), r = Math.min(9, Math.max(3.4, Math.min(dx, dy) * 0.42)), at = (i: number) => [14 + list[i].depth * dx, H / 2 + (list[i].lane - (lanes - 1) / 2) * dy]
  const tip = list.map((_, i) => !free(i) && !list.some((b, k) => b.up === i && !free(k)))
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${s.n} rings of glucose with ${out.ends} free ends; ${out.free} rings have come off`}>
        {list.map((b, i) => { if (b.up < 0 || free(i)) return null; const [x, y] = at(i), [a, c] = at(b.up); return <path key={i} d={`M${a},${c}L${x},${y}`} stroke={s.bond ? 'var(--ink)' : 'var(--ink-3)'} strokeWidth={s.bond ? 3.2 : 2} /> })}
        {list.map((_, i) => { const [x, y] = at(i), off = free(i); return <circle key={i} cx={x} cy={y} r={off ? r * 0.8 : r} fill={off ? 'none' : tip[i] ? 'var(--plot-2)' : 'var(--plot-1)'} stroke={off ? 'var(--plot-1)' : 'var(--surface)'} strokeWidth={off ? 1.6 : 1} strokeDasharray={off ? '2.5 2' : undefined} /> })}
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-1)', width: 10, height: 10, borderRadius: 5 }} />glucose</span><span><i style={{ background: 'var(--plot-2)', width: 10, height: 10, borderRadius: 5 }} />free end</span><span><i style={{ border: '1.6px dashed var(--plot-1)', width: 10, height: 10, borderRadius: 5, boxSizing: 'border-box' }} />has come off</span></div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} solved={p.goal ? starchSolved(p, vals) : undefined} />
    </div>
  )
}
