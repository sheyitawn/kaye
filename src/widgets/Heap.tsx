import { useState } from 'react'
import { heapAt, type HeapSetup } from '../engine/food'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type HeapParams = Omit<HeapSetup, 'sliders'> & { sliders: Slider[] }
const K = 11, CX = 170, FLOOR = 104
/** A heap on a plate, seen from the side. Wider and higher, and the grams run away. */
export function Heap({ params: p }: { params: HeapParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders)), { s, out } = heapAt(p, vals), r = (s.w / 2) * K, h = s.h * K, R = (r * r + h * h) / (2 * h), half = out.ml / 118.5, full = Math.floor(half + 0.05), rest = half - full
  return (
    <div className="plot">
      <svg viewBox="0 0 340 176" role="img" aria-label={`A heap ${s.w} cm across and ${s.h} cm high`}>
        <path d={`M${CX - r},${FLOOR}A${R},${R} 0 ${h > r ? 1 : 0} 1 ${CX + r},${FLOOR}Z`} fill="var(--gold)" stroke="var(--ink-3)" strokeWidth={1.2} />
        <path d={`M${CX - 13 * K},${FLOOR - 9}Q${CX - 11 * K},${FLOOR + 3} ${CX - 8 * K},${FLOOR + 3}H${CX + 8 * K}Q${CX + 11 * K},${FLOOR + 3} ${CX + 13 * K},${FLOOR - 9}`} fill="none" stroke="var(--ink-2)" strokeWidth={3.5} strokeLinecap="round" />
        <text x={CX} y={FLOOR + 19} textAnchor="middle" className="svg-text" fontSize={11}>a plate of 26 cm</text>
        <text x={12} y={162} className="svg-text" fontSize={11}>cupped hands:</text>
        {Array.from({ length: Math.min(9, full + (rest > 0.1 ? 1 : 0)) }, (_, i) => { const x = 104 + i * 26, part = i < full ? 1 : rest; return <g key={i}><path d={`M${x - 10},150A10,13 0 0 0 ${x + 10},150Z`} fill="var(--surface-2)" stroke="var(--ink-3)" strokeWidth={1.4} /><path d={`M${x - 10},150A10,${8 * part} 0 0 1 ${x + 10},150Z`} fill="var(--gold)" stroke="var(--ink-3)" strokeWidth={1} /></g> })}
        {half > 9 && <text x={332} y={162} textAnchor="end" className="svg-text" fontSize={11}>…</text>}
      </svg>
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
