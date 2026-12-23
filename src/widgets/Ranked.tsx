import { useState } from 'react'
import { rankedAt, type RankedSetup } from '../engine/see'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type RankedParams = Omit<RankedSetup, 'sliders'> & { sliders?: Slider[] }
const L = 34, B = 178, W = 296, H = 160

/** All detections, best score first, and the staircase of precision and recall they make. */
export function Ranked({ params: p }: { params: RankedParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, curve, best, points, out } = rankedAt(p, vals), x = (r: number) => L + W * r, y = (v: number) => B - H * v, n = curve.length, c = 332 / n
  return (
    <div className="plot">
      <svg viewBox="0 0 340 52" role="img" aria-label="The detections, best first">
        {curve.map((d, i) => { const on = d.score >= s.bar - 1e-9; return <g key={i} opacity={on ? 1 : 0.35}><rect x={4 + i * c + 1.5} y={3} width={c - 3} height={26} rx={4} fill={d.hit ? 'var(--green)' : 'var(--red)'} fillOpacity={0.85} /><text x={4 + (i + 0.5) * c} y={21} textAnchor="middle" fontSize={13} fontWeight={800} style={{ fill: 'var(--surface)' }}>{d.hit ? '✓' : '✗'}</text><text x={4 + (i + 0.5) * c} y={43} textAnchor="middle" className="svg-text" fontSize={n > 11 ? 9 : 11}>{d.score.toFixed(2).slice(1)}</text></g> })}
      </svg>
      <svg viewBox="0 0 340 210" role="img" aria-label={`Average precision ${Math.round(out.ap)} percent`}>
        {[0, 0.5, 1].map((v) => <g key={v}><path d={`M${x(0)},${y(v)}H${x(1)}M${x(v)},${y(0)}V${y(1)}`} stroke="var(--edge)" /><text x={L - 5} y={y(v) + 4} textAnchor="end" className="svg-text" fontSize={10}>{100 * v}%</text><text x={x(v)} y={B + 14} textAnchor={v === 1 ? 'end' : 'middle'} className="svg-text" fontSize={10}>{100 * v}%</text></g>)}
        <path d={`M${x(0)},${y(best(0))}${Array.from({ length: 100 }, (_, i) => `H${x((i + 1) / 100)}V${y(best((i + 1) / 100))}`).join('')}V${y(0)}H${x(0)}Z`} fill="var(--plot-2)" fillOpacity={0.16} />
        {points.map((v, i) => <circle key={i} cx={x(i / 10)} cy={y(v)} r={3.6} fill="var(--plot-2)" />)}
        <path d={`M${curve.map((d) => `${x(d.r)},${y(d.p)}`).join('L')}`} fill="none" stroke="var(--plot-1)" strokeWidth={2.2} />
        {curve.map((d, i) => <circle key={i} cx={x(d.r)} cy={y(d.p)} r={3} fill="var(--plot-1)" />)}
        {out.shown > 0 && <circle cx={x(out.recall / 100)} cy={y(out.precision / 100)} r={7} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={2} />}
        <text x={x(1)} y={B + 28} textAnchor="end" className="svg-text" fontSize={11}>recall →</text><text x={L + 4} y={12} className="svg-text halo" fontSize={11}>precision ↑</text>
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-1)' }} />after each detection</span><span><i style={{ background: 'var(--plot-2)' }} />best from here on, at eleven places</span></div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
