import { useState } from 'react'
import { unfoldAt, unfoldSolved, type UnfoldSetup } from '../engine/gut'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type UnfoldParams = Omit<UnfoldSetup, 'sliders'> & { sliders: Slider[] }
/** Courts and a door as squares of the same area. Courts: 78 by 36 feet; half of 13.4 by 6.1 m. */
const KNOWN = [['tennis court', 260.9], ['half a badminton court', 40.9], ['door', 2]] as const
/** The gut, slit open and pressed flat: one square, next to things you know. */
export function Unfold({ params: p }: { params: UnfoldParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders)), { out } = unfoldAt(p, vals), most = Math.max(262, out.area), K = 214 / Math.sqrt(most), side = Math.sqrt(out.area) * K, B = 226
  return (
    <div className="plot">
      <svg viewBox="0 0 340 232" role="img" aria-label={`Flat it covers ${num(out.area, 1)} square metres`}>
        <rect x={8} y={B - side} width={side} height={side} rx={2} fill="var(--plot-1)" opacity={0.85} style={{ transition: 'all 0.3s' }} />
        {KNOWN.map(([name, area]) => { const a = Math.sqrt(area) * K; return <g key={name}><rect x={8} y={B - a} width={a} height={a} rx={2} fill="none" stroke="var(--ink-2)" strokeWidth={1.6} strokeDasharray="5 4" /><path d={`M${8 + a},${B - a + 5}H232`} stroke="var(--ink-3)" strokeWidth={a > 200 ? 0 : 0.8} /><text x={236} y={B - a + 9} className="svg-text" fontSize={10.5} fontWeight={700}>{name.length > 14 ? 'half a bad-' : name}</text>{name.length > 14 && <text x={236} y={B - a + 21} className="svg-text" fontSize={10.5} fontWeight={700}>minton court</text>}<text x={236} y={B - a + (name.length > 14 ? 33 : 21)} className="svg-text" fontSize={10}>{num(area, 0)} m²</text></g> })}
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-1)', width: 10, height: 10 }} />the gut, pressed flat</span></div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} solved={p.goal ? unfoldSolved(p, vals) : undefined} />
    </div>
  )
}
