import { useState } from 'react'
import { boatAt, BOATS, boatSolved, type BoatSetup } from '../engine/fat'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type BoatParams = Omit<BoatSetup, 'sliders'> & { sliders: Slider[] }
const LO = 0.95, HI = 1.063
/** A boat from the liver that hands over its fat: it shrinks, gets denser and changes its name, while its cholesterol stays aboard. */
export function Boat({ params: p }: { params: BoatParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders)), { parts, name, out } = boatAt(p, vals), R = (out.wide / 36) * 70, fat = Math.round(parts.fat / 1.6), chol = 12, n = fat + chol
  const spots = Array.from({ length: n }, (_, i) => { const r = (R - 13) * Math.sqrt((i + 0.5) / n), a = i * 2.39996; return [96 + r * Math.cos(a), 84 + r * Math.sin(a)] }), isChol = (i: number) => Math.floor(((i + 1) * chol) / n) > Math.floor((i * chol) / n), y = (d: number) => 16 + (132 * (d - LO)) / (HI - LO)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 170" role="img" aria-label={`${name || 'a boat'}: ${num(out.wide, 0)} nanometres wide, ${num(out.fat, 0)}% fat, ${num(out.chol, 0)}% cholesterol`}>
        <circle cx={96} cy={84} r={R} fill="var(--surface-2)" stroke="var(--plot-1)" strokeWidth={5} />
        <path d={`M${96 + R * Math.cos(-0.9)},${84 + R * Math.sin(-0.9)}A${R},${R} 0 0 1 ${96 + R * Math.cos(0.5)},${84 + R * Math.sin(0.5)}`} fill="none" stroke="var(--plot-3)" strokeWidth={9} strokeLinecap="round" />
        {spots.map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={isChol(i) ? 4.6 : 4} fill={isChol(i) ? 'var(--red)' : 'var(--gold)'} />)}
        {BOATS.map(([id, lo, hi]) => { const on = id === name; return <g key={id}><rect x={222} y={y(lo) + 1} width={20} height={y(hi) - y(lo) - 2} rx={4} fill={on ? 'var(--plot-2)' : 'var(--line)'} /><text x={250} y={(y(lo) + y(hi)) / 2 + 4.5} className="svg-text" fontSize={13} fontWeight={on ? 800 : 500}>{id}</text></g> })}
        <path d={`M210,${y(out.density)}l9,0m-4,-4l4,4l-4,4`} fill="none" stroke="var(--ink)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        <text x={336} y={26} textAnchor="end" className="svg-text" fontSize={10.5}>light</text><text x={336} y={148} textAnchor="end" className="svg-text" fontSize={10.5}>dense</text>
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--gold)', width: 9, height: 9, borderRadius: 5 }} />triglyceride</span><span><i style={{ background: 'var(--red)', width: 9, height: 9, borderRadius: 5 }} />cholesterol</span><span><i style={{ background: 'var(--plot-3)' }} />its protein</span></div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} solved={p.goal ? boatSolved(p, vals) : undefined} />
    </div>
  )
}
