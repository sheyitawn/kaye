import { useState } from 'react'
import { RISK_NAMES, riskAt } from '../engine/trust'
import type { Pic } from '../engine/sea'
import { Chips, plain } from './Chips'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type RiskParams = Omit<Pic, 'sliders'> & { sliders?: Slider[] }
const INK = ['var(--surface-3)', 'var(--gold)', 'var(--red)'], TEXT = ['var(--ink-2)', '#2e2a29', '#fff'], C = 47, R = 27, L = 100, T = 34
/** How bad, and how well caught: the table says what is left of the risk. */
export function Risk({ params: p }: { params: RiskParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, table, out } = riskAt(p, vals)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 202" role="img" aria-label={`Risk ${RISK_NAMES.level[out.risk]}`}>
        <text x={L + (5 * C) / 2} y={11} textAnchor="middle" className="svg-text" fontSize={11}>how bad it can get →</text>
        {RISK_NAMES.bad.map((n, i) => <text key={n} x={L + (i + 0.5) * C} y={27} textAnchor="middle" fontSize={8.2} fontWeight={s.bad === i ? 900 : 600} style={{ fill: 'var(--ink)' }}>{n}</text>)}
        {table.map((r, i) => <g key={i}><text x={L - 6} y={T + (i + 0.5) * R + 4} textAnchor="end" fontSize={11} fontWeight={s.how === i ? 900 : 600} style={{ fill: 'var(--ink)' }}>{RISK_NAMES.how[i]}</text>{r.map((v, j) => <g key={j}><rect x={L + j * C + 1} y={T + i * R + 1} width={C - 2} height={R - 2} rx={5} fill={INK[v]} /><text x={L + (j + 0.5) * C} y={T + (i + 0.5) * R + 4} textAnchor="middle" fontSize={11} fontWeight={800} style={{ fill: TEXT[v] }}>{RISK_NAMES.level[v]}</text></g>)}</g>)}
        <rect x={L + s.bad * C - 1} y={T + s.how * R - 1} width={C + 2} height={R + 2} rx={7} fill="none" stroke="var(--ink)" strokeWidth={3.4} />
      </svg>
      <div className="plot-legend"><span>rows: how well the safeguards catch it. Danger there {RISK_NAMES.often[s.often]}.</span></div>
      <Chips sliders={p.sliders} vals={vals} onVals={setVals} />
      <Readout p={plain(p)} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
