import { useState } from 'react'
import { phi } from '../engine/curves'
import { cycleSolved, cycleStart, cycleStep, type CycleSetup } from '../engine/filters'
import { Goal } from './Goal'
import { Graph, trace } from './Graph'
import { num, withUnit } from './Sliders'

export type CycleParams = CycleSetup & { from: number; to: number; unit: string; roll: string; read: string; digits?: number }
const [ON, READ] = ['var(--plot-1)', 'var(--plot-3)']

/** The whole filter in one bell: rolling moves and widens it, a reading pulls and narrows it. You press the buttons. */
export function Cycle({ params }: { params: CycleParams }) {
  const { from, to, unit, digits = 2 } = params
  const [s, setS] = useState(() => cycleStart(params))
  const [top, setTop] = useState(0)
  const bell = (m: number, v: number) => (x: number) => phi((x - m) / Math.sqrt(v)) / Math.sqrt(v)
  const now = bell(s.x, s.P)
  const { last } = s
  const high = Math.max(top, 1.15 * now(s.x), 1.15 * phi(0) / Math.sqrt(params.R))
  const go = (kind: 'roll' | 'read') => { setTop(high); setS(cycleStep(params, s, kind)) }
  const n = (v: number) => num(v, digits)
  const out = s.x > to || s.x < from
  return (
    <div className="plot">
      <Graph x={[from, to]} y={[0, high]} h={200} xLabel={unit} label={`The belief: ${num(s.x, 2)} ${unit}, variance ${num(s.P, 2)}`}>
        {(g) => (
          <g fill="none">
            {last && <path d={g.path(trace(bell(last.x, last.P), from, to, 240))} stroke="var(--ink-3)" strokeWidth={1.6} strokeDasharray="5 4" />}
            {last?.z !== undefined && <path d={g.path(trace(bell(last.z, params.R), from, to, 240))} stroke={READ} strokeWidth={2} />}
            <path d={`${g.path(trace(now, from, to, 240))}Z`} fill={ON} fillOpacity={0.16} />
            <path d={g.path(trace(now, from, to, 240))} stroke={ON} strokeWidth={2.8} />
            <path d={`M${g.x(s.truth)},${g.y(0) + 1}l5,9h-10Z`} fill="var(--ink)" />
          </g>
        )}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: ON }} />belief</span>
        {last && <span><i style={{ background: 'var(--ink-3)' }} />before</span>}
        {last?.z !== undefined && <span><i style={{ background: READ }} />reading</span>}
        <span>▲ truth</span>
      </div>
      <div className="row center" style={{ gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
        <button type="button" className="btn small" disabled={out} onClick={() => go('roll')}>{params.roll}</button>
        <button type="button" className="btn small" onClick={() => go('read')}>{params.read}</button>
        <button type="button" className="btn small ghost" disabled={!last} onClick={() => { setS(cycleStart(params)); setTop(0) }}>Start again</button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={cycleSolved(params, s)} />
        {last?.kind === 'roll' && (
          <div>
            <span>place {n(last.x)} + {n(params.u)} = <b>{n(s.x)}</b></span>
            <span>variance {n(last.P)} + {n(params.Q)} = <b>{n(s.P)}</b></span>
          </div>
        )}
        {last?.kind === 'read' && (
          <>
            <div>
              <span>reading <b>{n(last.z!)}</b></span>
              <span>gain {n(last.P)} / ({n(last.P)} + {n(params.R)}) = <b>{num(last.K!, 2)}</b></span>
            </div>
            <div>
              <span>place {n(last.x)} + {num(last.K!, 2)} × ({n(last.z!)} − {n(last.x)}) = <b>{n(s.x)}</b></span>
            </div>
          </>
        )}
        <div>
          <span>belief <b>{withUnit(n(s.x), unit)}</b></span>
          <span>variance <b>{n(s.P)}</b></span>
          <span>spread <b>{withUnit(n(Math.sqrt(s.P)), unit)}</b></span>
        </div>
      </div>
    </div>
  )
}
