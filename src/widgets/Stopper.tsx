import { useState } from 'react'
import { stopperAt } from '../engine/trust'
import type { Pic } from '../engine/sea'
import { Chips, plain } from './Chips'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type StopperParams = Omit<Pic, 'sliders'> & { sliders?: Slider[] }
const Box = ({ x, y, w = 74, name, bad }: { x: number; y: number; w?: number; name: string; bad?: boolean }) => <g><rect x={x - w / 2} y={y - 15} width={w} height={30} rx={8} fill={bad ? 'var(--soft-red)' : 'var(--surface)'} stroke={bad ? 'var(--red)' : 'var(--ink-3)'} strokeWidth={1.8} /><text x={x} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={800} style={{ fill: 'var(--ink)' }}>{name}</text>{bad && <path d={`M${x - w / 2 + 5},${y - 10}l${w - 10},20`} stroke="var(--red)" strokeWidth={2} />}</g>
/** From the battery to the motors, and the way the stop takes. Does it get through? */
export function Stopper({ params: p }: { params: StopperParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, open, out } = stopperAt(p, vals), live = !open, hold = s.how === 2, says = !s.gone && (hold ? !s.press : !!s.press), wire = says && !s.cut
  return (
    <div className="plot">
      <svg viewBox="0 0 340 176" role="img" aria-label={out.run ? 'The motors run' : 'The motors stand still'}>
        <path d="M76,140H150" stroke="var(--plot-1)" strokeWidth={4} /><path d="M196,140H258" stroke={live ? 'var(--plot-1)' : 'var(--edge)'} strokeWidth={4} />
        {s.how === 0 ? <path d="M150,140H196" stroke="var(--plot-1)" strokeWidth={4} /> : <g><circle cx={150} cy={140} r={4} fill="var(--ink)" /><circle cx={196} cy={140} r={4} fill="var(--ink)" /><path d={live ? 'M150,140H194' : 'M150,140L190,118'} stroke="var(--ink)" strokeWidth={4} strokeLinecap="round" /><text x={173} y={162} textAnchor="middle" className="svg-text" fontSize={11}>relay</text></g>}
        <path d="M84,28H146" stroke={says ? 'var(--violet)' : 'var(--edge)'} strokeWidth={2.4} strokeDasharray="3 4" />{!!s.gone && <path d="M106,19l18,18m0,-18l-18,18" stroke="var(--red)" strokeWidth={3} />}
        {s.how === 0 ? <><path d="M220,28H295V62" fill="none" stroke={says ? 'var(--violet)' : 'var(--edge)'} strokeWidth={2.4} /><path d="M295,92V124" stroke="var(--plot-2)" strokeWidth={2.4} /></> : <><path d="M173,43V116" stroke={wire ? 'var(--violet)' : 'var(--edge)'} strokeWidth={2.4} />{!!s.cut && <path d="M165,72l16,16m0,-16l-16,16" stroke="var(--red)" strokeWidth={3} />}<path d="M295,92V124" stroke="var(--plot-2)" strokeWidth={2.4} /></>}
        <Box x={46} y={28} name={s.press ? 'STOP pressed' : 'on shore'} w={86} /><Box x={183} y={28} name="radio on board" w={92} />
        <Box x={42} y={140} name="battery" w={66} /><Box x={295} y={77} name="computer" bad={!!s.hang} /><Box x={295} y={140} name={out.run ? 'motors run' : 'motors off'} w={76} />
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-1)' }} />power for the motors</span><span><i style={{ background: 'var(--violet)' }} />{hold ? '“go on” signal' : 'stop signal'}</span></div>
      <Chips sliders={p.sliders} vals={vals} onVals={setVals} />
      <Readout p={plain(p)} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
