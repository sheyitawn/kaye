import { useState } from 'react'
import { patternAt, patternSolved, type PatternSetup } from '../engine/turns'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type PatternParams = Omit<PatternSetup, 'sliders'> & { sliders?: Slider[] }
const W = 300
const power = (v: number) => { const k = Math.floor(Math.log10(v)); const sup = [...String(k)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join(''); return `${num(v / 10 ** k, 1)} · 10${sup}` }

/** The table that has to be solved in mapping. Coloured where two unknowns are tied to each other, empty elsewhere. */
export function Pattern({ params }: { params: PatternParams }) {
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const q = patternAt(params, set), k = W / Math.max(1, q.n)
  const from = q.cells.map((_, i) => (i < q.poses ? i * q.each[0] : q.poses * q.each[0] + (i - q.poses) * q.each[1])), size = q.cells.map((_, i) => (i < q.poses ? q.each[0] : q.each[1]))
  const edge = q.poses * q.each[0] * k
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W + 40} ${W + 24}`} role="img" aria-label={`${num(q.full, 1)} percent of the table is filled`}>
        <g transform="translate(34,18)">
          <rect width={W} height={W} fill="none" stroke="var(--ink-3)" strokeWidth={1.3} />
          {q.cells.length ? q.cells.map((row, i) => row.map((v, j) => v > 0 && <rect key={`${i}-${j}`} x={from[j] * k + 0.3} y={from[i] * k + 0.3} width={Math.max(0.8, size[j] * k - 0.6)} height={Math.max(0.8, size[i] * k - 0.6)} fill={i < q.poses && j < q.poses ? 'var(--plot-1)' : i >= q.poses && j >= q.poses ? 'var(--plot-2)' : 'var(--plot-3)'} fillOpacity={0.85} />)) : <text x={W / 2} y={W / 2} textAnchor="middle" className="svg-text" fontSize={12}>too large to draw: {q.n.toLocaleString('en')} rows</text>}
          <path d={`M${edge},0V${W}M0,${edge}H${W}`} stroke="var(--ink-3)" strokeWidth={1} strokeDasharray="4 4" />
          <text x={2} y={-6} className="svg-text" fontSize={11}>poses</text>
          <text x={W} y={-6} textAnchor="end" className="svg-text" fontSize={11}>landmarks</text>
        </g>
      </svg>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)', width: 8, height: 8 }} />pose with pose</span>
        <span><i style={{ background: 'var(--plot-3)', width: 8, height: 8 }} />landmark seen from a pose</span>
        <span><i style={{ background: 'var(--plot-2)', width: 8, height: 8 }} />landmark with itself</span>
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={patternSolved(params, set)} />
        <div>
          <span>unknowns <b>{q.n.toLocaleString('en')}</b></span>
          <span>filled <b>{num(q.full, q.full < 10 ? 1 : 0)}%</b></span>
          <span>steps, head-on <b>{power(q.whole)}</b></span>
          <span>landmarks first <b>{power(q.clever)}</b></span>
          <span><b>{q.times < 100 ? num(q.times, 1) : Math.round(q.times).toLocaleString('en')}</b> times less</span>
        </div>
      </div>
    </div>
  )
}
