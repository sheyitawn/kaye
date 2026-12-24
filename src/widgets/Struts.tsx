import { useState } from 'react'
import { STRUTS, strutsAt, strutsSolved, type StrutsSetup } from '../engine/small'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type StrutsParams = Omit<StrutsSetup, 'sliders'> & { sliders: Slider[] }
/** The inside of a bone: a net of struts that is dug out and filled up every year. A strut that's cut through doesn't come back. */
export function Struts({ params: p }: { params: StrutsParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders)), s = strutsAt({ ...p.set, ...vals }), solved = strutsSolved(p, vals)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 190" role="img" aria-label={`A net of ${STRUTS.length} struts. ${s.out.gone} are cut through. ${num(s.out.mass, 0)} percent of the bone is left.`}>
        <rect x={5} y={3} width={330} height={184} rx={26} fill="var(--soft-gold)" stroke="var(--edge)" strokeWidth={Math.max(3, (9 * s.out.mass) / 100)} />
        {STRUTS.map((b, i) => s.now[i] ? <path key={i} d={`M${b.a[0]},${b.a[1]}L${b.b[0]},${b.b[1]}`} stroke="var(--ink-2)" strokeWidth={s.now[i]} strokeLinecap="round" style={{ transition: 'stroke-width 0.3s' }} /> : <path key={i} d={`M${b.a[0]},${b.a[1]}L${b.b[0]},${b.b[1]}`} stroke="var(--red)" strokeWidth={1.4} strokeDasharray="2 6" />)}
      </svg>
      <Readout p={p} out={s.out} vals={vals} onVals={setVals} solved={solved} />
      {solved && p.done && <div className="plot-read"><div><span>{p.done}</span></div></div>}
    </div>
  )
}
