import { useState } from 'react'
import { axesOf, gateAt, gateSolved, type GateSetup } from '../engine/evidence'
import type { Vec } from '../engine/plane'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type GateParams = Omit<GateSetup, 'sliders'> & { sliders?: Slider[]; names: [string, string]; unit: string }

/** What you expect, as an ellipse, and one reading to drag. Near in metres isn't near in spreads. */
export function Gate({ params }: { params: GateParams }) {
  const { r, snap, names, unit } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [at, setAt] = useState<Vec>(params.start)
  const s = gateAt(params, at, set)
  const m = mapper(r)
  const e = axesOf(params.cov)
  const oval = (k: number, wide: number, dash?: string) => <ellipse cx={m.x(0)} cy={m.y(0)} rx={k * e.long * m.k} ry={k * e.short * m.k} transform={`rotate(${-e.turn} ${m.x(0)} ${m.y(0)})`} fill={dash ? 'none' : 'var(--plot-1)'} fillOpacity={0.12} stroke="var(--plot-1)" strokeWidth={wide} strokeDasharray={dash} />
  return (
    <div className="plot">
      <Board r={r} snap={snap} label={`The reading is ${num(s.spreads, 2)} spreads away`} handles={[{ name: 'the reading', at, color: s.pass ? 'var(--plot-1)' : 'var(--plot-3)', move: setAt }]}>
        {oval(1, 1.4, '4 4')}
        {oval(s.k, 2.6)}
        <path d={`M${m.x(0)},${m.y(0)}L${m.x(at[0])},${m.y(at[1])}`} stroke="var(--ink-3)" strokeWidth={1.8} strokeDasharray="3 3" />
        <circle cx={m.x(0)} cy={m.y(0)} r={4.5} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={1.5} />
        <text x={334} y={m.y(0) - 7} textAnchor="end" className="svg-text halo" fontSize={11}>{names[0]}</text>
        <text x={m.x(0) + 7} y={15} className="svg-text halo" fontSize={11}>{names[1]}</text>
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />the gate; dashed: one spread</span>
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={gateSolved(params, at, set)} />
        <div>
          <span>distance <b>{num(s.far, 1)} {unit}</b></span>
          <span>in spreads <b>{num(s.spreads, 2)}</b></span>
          <span>gate at <b>{num(s.k, 2)}</b></span>
          <span>{s.pass ? 'let in' : 'kept out'}</span>
        </div>
      </div>
    </div>
  )
}
