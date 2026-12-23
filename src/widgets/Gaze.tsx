import { useState } from 'react'
import { gazeAt, JETTY, WAYS } from '../engine/drill'
import type { Pic } from '../engine/sea'
import { Chips, plain } from './Chips'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type GazeParams = Omit<Pic, 'sliders'> & { sliders?: Slider[] }
const C = 110, at = (a: number, r: number) => [170 + r * Math.sin(a), C - r * Math.cos(a)], wedge = (i: number, r0: number, r1: number, n = 1) => { const a = ((i - 0.5) * 2 * Math.PI) / WAYS, b = a + (n * 2 * Math.PI) / WAYS, p = (q: number, r: number) => at(q, r).map((v) => v.toFixed(1)).join(','); return `M${p(a, r0)}L${p(a, r1)}A${r1},${r1} 0 0 1 ${p(b, r1)}L${p(b, r0)}A${r0},${r0} 0 0 0 ${p(a, r0)}z` }
/** A camera that sees three of twenty-four directions. Dark sectors: she knows little there. */
export function Gaze({ params: p }: { params: GazeParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, film, out } = gazeAt(p, vals), [t, controls] = useFilm(s.T, 3, 20), now = film[Math.min(film.length - 1, Math.floor(t + 1e-6))], [fx, fy] = at((now.ferry * 2 * Math.PI) / WAYS, 98)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 222" role="img" aria-label={`The camera looks towards direction ${now.at}`}>
        {now.doubt.map((d, i) => <path key={i} d={wedge(i, 34, 82)} fill="var(--violet)" fillOpacity={0.06 + 0.84 * d} stroke="var(--surface)" strokeWidth={1.4} />)}
        <path d={wedge(now.at - 1, 14, 88, 3)} fill="var(--gold)" fillOpacity={0.35} stroke="var(--gold)" strokeWidth={2.4} />
        <path d={wedge(JETTY[0], 90, 100, 3)} fill="var(--ink-3)" /><text x={at((JETTY[1] * 2 * Math.PI) / WAYS, 104)[0] - 4} y={at((JETTY[1] * 2 * Math.PI) / WAYS, 104)[1] + 10} textAnchor="end" className="svg-text" fontSize={11}>jetty</text>
        <ellipse cx={fx} cy={fy} rx={11} ry={6} fill="var(--plot-1)" stroke="var(--ink)" />
        <path d={`M170,${C - 13}l8,20l-8,-5l-8,5z`} fill="var(--ink)" />
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--violet)', height: 10 }} />doubt</span><span><i style={{ background: 'var(--gold)' }} />camera</span><span><i style={{ background: 'var(--plot-1)' }} />ferry</span></div>
      {controls}
      <Chips sliders={p.sliders} vals={vals} onVals={setVals} />
      <Readout p={plain(p)} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
