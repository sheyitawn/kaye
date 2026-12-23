import { useState } from 'react'
import { gatesCarry, gatesDrive, gatesLook, gatesNear, gatesSolved, gatesStart, type GatesSetup } from '../engine/where'
import { Goal } from './Goal'
import { num } from './Sliders'

export type GatesParams = GatesSetup & { /** The boat isn't drawn. */ blind?: boolean }

/** A quay with gates that look alike, and how much belief lies in front of every metre of it. */
export function Gates({ params }: { params: GatesParams }) {
  const [s, setS] = useState(() => gatesStart(params)), { n, gates, step, cell } = params, c = 324 / n, X = (i: number) => 8 + i * c
  const top = Math.max(0.12, ...s.bel), H = 112, near = gatesNear(s)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 186" role="img" aria-label={`Belief along the quay; ${num(near, 0)} percent lies around the boat`}>
        <path d={`M8,${H + 6}H332`} stroke="var(--ink-3)" strokeWidth={1.2} />
        {s.bel.map((b, i) => <rect key={i} x={X(i) + 0.5} y={H + 6 - (b / top) * (H - 12)} width={c - 1} height={(b / top) * (H - 12)} rx={1.5} fill="var(--plot-1)" />)}
        <rect x={8} y={124} width={324} height={18} fill="var(--ink-3)" fillOpacity={0.6} />
        {gates.map((g) => <rect key={g} x={X(g) + 0.5} y={123} width={c - 1} height={20} fill="var(--plot-2)" />)}
        {!params.blind && <path d="M-10,-5H5L12,0L5,5H-10Z" fill="var(--ink)" transform={`translate(${X(s.at) + c / 2} 160)`} />}
        <text x={8} y={182} className="svg-text" fontSize={10}>0 m</text>
        <text x={332} y={182} textAnchor="end" className="svg-text" fontSize={10}>{n * cell} m</text>
        <text x={8} y={11} className="svg-text" fontSize={11}>belief, highest bar {num(100 * Math.max(...s.bel), 0)}%</text>
      </svg>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />belief</span>
        <span><i style={{ background: 'var(--plot-2)' }} />gate in the wall</span>
        {!params.blind && <span><i style={{ background: 'var(--ink)' }} />the boat</span>}
      </div>
      <div className="row center" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn small" onClick={() => setS(gatesLook(params, s))}>Look</button>
        <button type="button" className="btn small" onClick={() => setS(gatesDrive(params, s))}>Drive {step * cell} m</button>
        {params.back && <button type="button" className="btn small" onClick={() => setS(gatesDrive(params, s, -1))}>Go back {step * cell} m</button>}
        {params.carry !== undefined && <button type="button" className="btn small" disabled={s.carried} onClick={() => setS(gatesCarry(params, s))}>Carry her off</button>}
        <button type="button" className="btn small ghost" onClick={() => setS(gatesStart(params))}>From the start</button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={gatesSolved(params, s)} />
        <div>
          <span>pressed <b>{s.n}</b></span>
          <span>camera <b>{s.edge ? 'end of the quay' : s.said === undefined ? '–' : s.said ? '“gate”' : '“wall”'}</b></span>
          {!params.blind && <span>belief around the boat <b>{num(near, 0)}%</b></span>}
        </div>
      </div>
    </div>
  )
}
