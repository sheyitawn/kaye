import { useState } from 'react'
import { SCENE, TALL, tintAt, WIDE, type TintSetup } from '../engine/machinePics'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type TintParams = Omit<TintSetup, 'sliders'> & { sliders?: Slider[] }
const rgb = (c: number[]) => `rgb(${c.map((v) => Math.round(v)).join(',')})`

/** The same picture twice: as it is, and with every dot in the average colour of its group. */
export function Tint({ params: p }: { params: TintParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), q = tintAt(p, vals), k = 10, h = TALL * k, order = q.mids.map((m, i) => ({ m, n: q.of.filter((v) => v === i).length })).sort((a, b) => b.n - a.n)
  const draw = (y: number, color: (i: number) => string) => SCENE.map((_, i) => <rect key={`${y} ${i}`} x={(i % WIDE) * k} y={y + Math.floor(i / WIDE) * k} width={k + 0.3} height={k + 0.3} fill={color(i)} />)
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${2 * h + 14}`} role="img" aria-label={`A lagoon scene, and the same in ${q.mids.length} colours`}>
        {draw(0, (i) => rgb(SCENE[i].c))}
        {draw(h + 10, (i) => rgb(q.mids[q.of[i]]))}
      </svg>
      <div className="plot-legend">{order.map(({ m, n }, i) => <span key={i}><i style={{ background: rgb(m) }} />{Math.round((100 * n) / SCENE.length)}%</span>)}</div>
      <Readout p={p} out={q.out} vals={vals} onVals={setVals} />
    </div>
  )
}
