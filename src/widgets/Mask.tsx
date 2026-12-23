import { useMemo, useState } from 'react'
import { MASK_H, MASK_W, maskAt, TRUE_MASK, type MaskSetup } from '../engine/seeMore'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type MaskParams = Omit<MaskSetup, 'sliders'> & { sliders?: Slider[] }
const INK = ['var(--plot-2)', 'var(--ink-3)', 'var(--plot-1)'], C = 10.6

/** Every dot gets a name. How fine the net can still see decides how ragged the shapes are. */
export function Mask({ params: p }: { params: MaskParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { said, block, out } = useMemo(() => maskAt(p, vals), [p, vals])
  const edge = TRUE_MASK.flatMap((r, i) => r.map((v, j) => (v === 2 ? [[i, j - 1, `M${j * C},${i * C}v${C}`], [i, j + 1, `M${(j + 1) * C},${i * C}v${C}`], [i - 1, j, `M${j * C},${i * C}h${C}`], [i + 1, j, `M${j * C},${(i + 1) * C}h${C}`]].filter(([a, b]) => TRUE_MASK[a as number]?.[b as number] !== 2).map((q) => q[2]).join('') : ''))).join('')
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${MASK_W * C} ${MASK_H * C}`} role="img" aria-label={`${Math.round(out.right)} percent of the dots are named right`}>
        {said.map((r, i) => r.map((v, j) => <rect key={`${i} ${j}`} x={j * C} y={i * C} width={C + 0.3} height={C + 0.3} fill={INK[v]} fillOpacity={v === 2 ? 0.75 : 0.3} />))}
        {block > 1 && Array.from({ length: Math.ceil(MASK_W / block) - 1 }, (_, i) => <path key={i} d={`M${(i + 1) * block * C},0V${MASK_H * C}`} stroke="var(--surface)" strokeWidth={0.8} strokeOpacity={0.7} />)}
        {block > 1 && Array.from({ length: Math.ceil(MASK_H / block) - 1 }, (_, i) => <path key={i} d={`M0,${(i + 1) * block * C}H${MASK_W * C}`} stroke="var(--surface)" strokeWidth={0.8} strokeOpacity={0.7} />)}
        <path d={edge} stroke="var(--ink)" strokeWidth={2} fill="none" />
      </svg>
      <div className="plot-legend">{['water', 'shore', 'bottle'].map((n, i) => <span key={n}><i style={{ background: INK[i] }} />{n}</span>)}<span>outline: the real bottles</span></div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
