import { useState } from 'react'
import { needsAt, needsSolved, type NeedsSetup } from '../engine/food'
import { ticks } from '../engine/plotModels'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type NeedsParams = Omit<NeedsSetup, 'sliders'> & { sliders?: Slider[] }
const LOW = 146
/** Every dot is a person with a need of their own. All get the same amount: whom is it enough for? */
export function Needs({ params: p }: { params: NeedsParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, need, rda, out } = needsAt(p, vals), { min, max, unit, label } = p.x, X = (v: number) => 12 + (316 * (Math.max(min, Math.min(max, v)) - min)) / (max - min), cell = 11
  const stack = new Map<number, number>(), dots = need.map((v) => { const c = Math.round(X(v) / cell), h = stack.get(c) ?? 0; stack.set(c, h + 1); return { v, x: c * cell, y: LOW - 7 - h * cell } })
  const marks = (p.marks ?? ['mean', 'rda']).map((m) => (m === 'mean' ? { v: s.mean, t: 'average need', y: 14 } : m === 'rda' ? { v: rda, t: 'recommended', y: 28 } : { v: s.ul, t: 'upper limit', y: 14 })).filter((m) => m.v <= max)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 186" role="img" aria-label={`${num(s.eat, 1)} ${unit} is enough for ${out.enough} of ${need.length}`}>
        {s.ul <= max && <rect x={X(s.ul)} y={34} width={328 - X(s.ul)} height={LOW - 34} fill="var(--red)" opacity={0.14} />}
        {marks.map((m) => { const x = X(m.v), end = x > 250; return <g key={m.t}><path d={`M${x},${m.y + 4}V${LOW}`} stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="4 4" /><text x={end ? 328 : x} y={m.y} textAnchor={end ? 'end' : 'middle'} className="svg-text halo" fontSize={11}>{m.t} {num(m.v, m.v < 20 && m.v % 1 ? 1 : 0)}</text></g> })}
        {dots.map((d, i) => { const ok = d.v <= s.eat; return <circle key={i} cx={d.x} cy={d.y} r={4.6} fill={ok ? 'var(--plot-2)' : 'var(--surface)'} stroke={ok ? 'var(--plot-2)' : 'var(--plot-1)'} strokeWidth={2} /> })}
        <path d={`M${X(s.eat)},40V${LOW + 5}`} stroke="var(--ink)" strokeWidth={2.4} />
        <path d={`M12,${LOW}H328`} stroke="var(--edge)" />
        {ticks(min, max, 5).map((v) => <text key={v} x={X(v)} y={LOW + 18} textAnchor="middle" className="svg-text" fontSize={11}>{v}</text>)}
        <text x={328} y={LOW + 34} textAnchor="end" className="svg-text" fontSize={11}>{label}, {unit}</text>
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-2)', width: 9, height: 9, borderRadius: 9 }} />enough for them</span><span><i style={{ border: '2px solid var(--plot-1)', width: 9, height: 9, borderRadius: 9, boxSizing: 'border-box' }} />not enough</span></div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} solved={p.goal ? needsSolved(p, vals) : undefined} />
    </div>
  )
}
