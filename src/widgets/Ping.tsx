import { useState } from 'react'
import { pingAt, pingSolved, type PingSetup } from '../engine/evidence'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type PingParams = Omit<PingSetup, 'sliders'> & { sliders?: Slider[]; unit?: string }
const W = 340
const [MID, TALL] = [92, 74]

/** A sonar looks along a row of cells. Each echo speaks for the cell it came from and against all cells before it. */
export function Ping({ params }: { params: PingParams }) {
  const { cells } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const s = pingAt(params, set)
  const pitch = (W - 46) / cells
  const X = (i: number) => 38 + pitch * (i + 0.5)
  const top = Math.max(3, ...s.l.map(Math.abs))
  const best = s.p.indexOf(Math.max(...s.p))
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} 214`} role="group" aria-label={s.p.map((p, i) => `cell ${i + 1}: ${num(100 * p, 0)} percent`).join(', ')}>
        <text x={30} y={16} textAnchor="end" className="svg-text" fontSize={10}>there</text>
        <text x={30} y={MID + TALL} textAnchor="end" className="svg-text" fontSize={10}>clear</text>
        <path d={`M34,${MID}H${W - 6}`} stroke="var(--ink-3)" strokeWidth={1.4} />
        {s.l.map((l, i) => {
          const h = (Math.abs(l) / top) * TALL
          return (
            <g key={i}>
              <rect x={X(i) - pitch * 0.36} y={l > 0 ? MID - h : MID} width={pitch * 0.72} height={h} rx={2} fill={l > 0 ? 'var(--plot-1)' : 'var(--plot-2)'} fillOpacity={0.85} />
              <rect x={X(i) - pitch * 0.42} y={180} width={pitch * 0.84} height={18} rx={3} fill="var(--ink)" fillOpacity={Math.max(0.05, s.p[i])} stroke="var(--line)" strokeWidth={1} />
              <text x={X(i)} y={211} textAnchor="middle" className="svg-text" fontSize={10}>{i + 1}</text>
            </g>
          )
        })}
        <path d="M6,182L20,189L6,196Z" fill="var(--plot-3)" />
        {s.last !== undefined && <path d={`M22,189H${s.last ? X(s.last - 1) : W - 6}`} stroke="var(--plot-3)" strokeWidth={2.4} strokeDasharray="4 3" />}
        {!!s.last && <circle cx={X(s.last - 1)} cy={189} r={5} fill="var(--plot-3)" stroke="var(--surface)" strokeWidth={1.5} />}
      </svg>
      <p className="small center muted" style={{ margin: '0 0 4px' }}>{s.last === undefined ? 'No ping yet.' : s.last ? `Ping ${s.n}: echo from cell ${s.last}.` : `Ping ${s.n}: no echo at all.`}</p>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={pingSolved(params, set)} />
        <div>
          <span>most likely {params.what ?? 'something'}: {s.n ? <><b>cell {best + 1}</b> with <b>{num(100 * s.p[best], 1)}%</b></> : <b>none yet</b>}</span>
          {params.goal && params.goal.cell !== best + 1 && <span>cell {params.goal.cell}: <b>{num(100 * s.p[params.goal.cell - 1], 1)}%</b></span>}
          <span>log odds <b>{num(s.l[(params.goal?.cell ?? best + 1) - 1], 2)}</b></span>
        </div>
      </div>
    </div>
  )
}
