import { useState } from 'react'
import { axesOf, mouldAt, mouldSolved, type MouldSetup, type Sym } from '../engine/evidence'
import { calm } from '../engine/pairs'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type MouldParams = Omit<MouldSetup, 'sliders'> & { sliders?: Slider[]; unit?: string; /** Shows the matrix that does it. */ matrix?: boolean; /** A boat in the middle, turned with the cloud. */ boat?: boolean }
const [ROUND, EXTRA] = [calm(240), calm(480).slice(240)]

/** A round cloud goes through a matrix and comes out stretched, turned, linked. Below it, the covariance it now has. */
export function Mould({ params }: { params: MouldParams }) {
  const { r, names, unit = '' } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const s = mouldAt(params, set)
  const m = mapper(r)
  const q = Math.sqrt(s.q)
  const pts = ROUND.map(([u, v], i) => [s.m[0] * u + s.m[1] * v + q * EXTRA[i][0], s.m[2] * u + s.m[3] * v + q * EXTRA[i][1]])
  const oval = (c: Sym, color: string, dash?: string) => { const e = axesOf(c); return <ellipse cx={m.x(0)} cy={m.y(0)} rx={2 * e.long * m.k} ry={Math.max(1, 2 * e.short * m.k)} transform={`rotate(${-e.turn} ${m.x(0)} ${m.y(0)})`} fill="none" stroke={color} strokeWidth={2.4} strokeDasharray={dash} /> }
  const cell = (v: number) => num(v, 2)
  const turn = typeof params.turn === 'string' ? set[params.turn] : (params.turn ?? 0)
  return (
    <div className="plot">
      <Board r={r} snap={1} handles={[]} label={`Variance ${num(s.cov[0], 2)} across and ${num(s.cov[2], 2)} up, covariance ${num(s.cov[1], 2)}`}>
        {pts.map((p, i) => <circle key={i} cx={m.x(p[0])} cy={m.y(p[1])} r={2.4} fill="var(--plot-1)" fillOpacity={0.5} />)}
        {params.want && oval(params.want, 'var(--plot-3)', '6 4')}
        {oval(s.cov, 'var(--plot-2)')}
        {params.boat && <path transform={`rotate(${-turn} ${m.x(0)} ${m.y(0)}) translate(${m.x(0)},${m.y(0)})`} d="M18,0L6,8H-14V-8H6Z" fill="var(--ink)" fillOpacity={0.75} stroke="var(--surface)" strokeWidth={1.5} />}
        <text x={334} y={m.y(0) - 7} textAnchor="end" className="svg-text halo" fontSize={11}>{names[0]}</text>
        <text x={m.x(0) + 7} y={15} className="svg-text halo" fontSize={11}>{names[1]}</text>
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-2)' }} />two spreads</span>
        {params.want && <span><i style={{ background: 'var(--plot-3)' }} />wanted</span>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={mouldSolved(params, set)} />
        {params.matrix && <div><span>matrix rows <b>{cell(s.m[0])}, {cell(s.m[1])}</b> and <b>{cell(s.m[2])}, {cell(s.m[3])}</b></span></div>}
        <div>
          <span>variances <b>{cell(s.cov[0])}</b> and <b>{cell(s.cov[2])}</b></span>
          <span>covariance <b>{cell(s.cov[1])}</b></span>
          <span>half axes <b>{cell(s.long)}</b> and <b>{cell(s.short)}{unit && ` ${unit}`}</b></span>
        </div>
      </div>
    </div>
  )
}
