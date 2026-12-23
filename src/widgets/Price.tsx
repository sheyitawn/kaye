import { useState } from 'react'
import { priceAt, type PriceSetup } from '../engine/machinePics'
import { Board, mapper } from './Board'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'
import type { P2 } from '../engine/machine'

export type PriceParams = Omit<PriceSetup, 'sliders'> & { sliders?: Slider[] }
const R = 5

/** Two numbers, a misfit that wants them here, and a price that wants them small. */
export function Price({ params: p }: { params: PriceParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, at, path, out } = priceAt(p, vals), m = mapper(R), [a, c, b] = p.H, pt = (q: P2) => `${m.x(q[0]).toFixed(1)},${m.y(q[1]).toFixed(1)}`
  // All pairs with the same misfit lie on an ellipse around the best fit.
  const ring = (misfit: number) => Array.from({ length: 73 }, (_, i): P2 => { const t = (i * Math.PI) / 36, [u, v] = [Math.cos(t), Math.sin(t)], k = Math.sqrt((2 * misfit) / (a * u * u + 2 * c * u * v + b * v * v)); return [p.best[0] + k * u, p.best[1] + k * v] })
  const size = s.mix * out.size + ((1 - s.mix) * (at[0] ** 2 + at[1] ** 2)) / 2, same = Array.from({ length: 73 }, (_, i): P2 => { const t = (i * Math.PI) / 36, [u, v] = [Math.cos(t), Math.sin(t)], A = (1 - s.mix) / 2, B = s.mix * (Math.abs(u) + Math.abs(v)), k = A > 1e-9 ? (-B + Math.sqrt(B * B + 4 * A * size)) / (2 * A) : size / B; return [k * u, k * v] })
  return (
    <div className="plot">
      <Board r={R} snap={1} handles={[]} label={`Price ${num(s.price, 1)}: ${p.names[0]} ${num(at[0], 2)}, ${p.names[1]} ${num(at[1], 2)}`}>
        {[0.4, 1.6, 3.6, 6.4].map((v) => <path key={v} d={`M${ring(v).map(pt).join('L')}`} fill="none" stroke="var(--plot-2)" strokeWidth={1} strokeOpacity={0.45} />)}
        {out.misfit > 0.01 && <path d={`M${ring(out.misfit).map(pt).join('L')}`} fill="none" stroke="var(--plot-2)" strokeWidth={2.4} />}
        {size > 0.01 && <path d={`M${same.map(pt).join('L')}Z`} fill="var(--plot-1)" fillOpacity={0.13} stroke="var(--plot-1)" strokeWidth={2} />}
        <path d={`M${path.map(pt).join('L')}`} fill="none" stroke="var(--ink-3)" strokeWidth={2} strokeDasharray="4 4" />
        <circle cx={m.x(p.best[0])} cy={m.y(p.best[1])} r={5} fill="var(--plot-2)" stroke="var(--surface)" strokeWidth={1.6} />
        <circle cx={m.x(at[0])} cy={m.y(at[1])} r={8} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={2} />
      </Board>
      <div className="plot-legend"><span>→ {p.names[0]}, ↑ {p.names[1]}</span><span><i style={{ background: 'var(--plot-2)' }} />best fit, and equal misfit around it</span><span><i style={{ background: 'var(--plot-1)' }} />chosen, and equal price</span></div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
