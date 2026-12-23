import { useState } from 'react'
import { qosAt, QOS_WHY } from '../engine/trust'
import type { Pic } from '../engine/sea'
import { Chips, plain } from './Chips'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type QosParams = Omit<Pic, 'sliders'> & { sliders?: Slider[] }
/** Messages from one program to another: which arrive, which are lost, and do the two ends match at all? */
export function Qos({ params: p }: { params: QosParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, why, got, lost, out } = qosAt(p, vals), x = (i: number) => 12 + (i * 316) / (s.n + 3), a = 40, b = 112
  return (
    <div className="plot">
      <svg viewBox="0 0 340 142" role="img" aria-label={QOS_WHY[why]}>
        <text x={2} y={12} className="svg-text" fontSize={11}>sent</text><text x={2} y={138} className="svg-text" fontSize={11}>received</text>
        <path d={`M4,${a}H336`} stroke="var(--edge)" /><path d={`M${x(s.late) - 5},${b}H336`} stroke="var(--edge)" />
        {s.late > 0 && <><path d={`M${x(s.late) - 6},24V${b + 12}`} stroke="var(--ink-3)" strokeDasharray="4 3" /><text x={x(s.late) - 2} y={24} className="svg-text" fontSize={10.5}>the receiver starts here</text></>}
        {got.map((g) => <path key={`l${g.i}`} d={`M${x(g.i)},${a}L${x(g.at) + (g.old ? (g.i - s.late + s.depth) * 2.5 - 4 : 0)},${b}`} stroke={g.old ? 'var(--violet)' : 'var(--plot-2)'} strokeWidth={1.3} strokeOpacity={0.7} />)}
        {Array.from({ length: s.n }, (_, i) => <circle key={i} cx={x(i)} cy={a} r={4.4} fill={why || (i >= s.late && lost[i] && !(s.pr && s.sr)) ? 'var(--surface)' : 'var(--plot-1)'} stroke="var(--plot-1)" strokeWidth={1.8} />)}
        {got.map((g) => <circle key={g.i} cx={x(g.at) + (g.old ? (g.i - s.late + s.depth) * 2.5 - 4 : 0)} cy={b} r={3.8} fill={g.old ? 'var(--violet)' : 'var(--plot-2)'} stroke="var(--surface)" />)}
        {why > 0 && <path d="M156,64l28,28m0,-28l-28,28" stroke="var(--red)" strokeWidth={5} strokeLinecap="round" />}
      </svg>
      <div className="plot-legend">{why ? <span><b>Not connected.</b>&nbsp;{QOS_WHY[why]}</span> : <><span><i style={{ background: 'var(--plot-2)' }} />arrives</span>{!(s.pr && s.sr) && <span>hollow: lost</span>}{out.old > 0 && <span><i style={{ background: 'var(--violet)' }} />kept for latecomers</span>}</>}</div>
      <Chips sliders={p.sliders} vals={vals} onVals={setVals} />
      <Readout p={plain(p)} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
