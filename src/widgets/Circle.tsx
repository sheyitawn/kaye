import { useMemo, useState } from 'react'
import { circleAt, FERRY, type CircleSetup } from '../engine/hullforces'
import type { Pt } from '../engine/plotModels'
import { Board, mapper } from './Board'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type CircleParams = Omit<CircleSetup, 'sliders'> & { sliders?: Slider[]; /** Marks how far ahead and how far to the side she gets. */ marks?: boolean }

/** A ferry puts her rudder over: the way of her middle, the way of her stern, and the point she turns about. */
export function Circle({ params }: { params: CircleParams }) {
  const [vals, setVals] = useState(() => startValues(params.sliders ?? [])), near = params.view === 'start', key = JSON.stringify(vals), run = useMemo(() => circleAt(params, JSON.parse(key)), [params, key])
  const r = near ? 24 : 72, at: Pt = near ? [6, 14] : [56, 30], [t, controls] = useFilm(run.film.at(-1)!.t, near ? 1.5 : 8, 1e9), m = mapper(r)
  const past = run.film.filter((q) => q.t <= t + 1e-6), now = past.at(-1)!, X = (e: number) => m.x(e - at[0]), Y = (n: number) => m.y(n - at[1])
  const line = (l: Pt[]) => l.map((q, i) => `${i ? 'L' : 'M'}${X(q[0]).toFixed(1)},${Y(q[1]).toFixed(1)}`).join('')
  const L = FERRY.L * m.k, hull = `M0,${-L / 2}C${0.16 * L},${-0.25 * L} ${0.15 * L},${0.2 * L} ${0.12 * L},${L / 2}H${-0.12 * L}C${-0.15 * L},${0.2 * L} ${-0.16 * L},${-0.25 * L} 0,${-L / 2}Z`
  const ship = (q: typeof now, faint?: boolean) => <path key={q.t} d={hull} transform={`translate(${X(q.at[0]).toFixed(1)} ${Y(q.at[1]).toFixed(1)}) rotate(${((q.h * 180) / Math.PI).toFixed(1)})`} fill={faint ? 'none' : 'var(--plot-1)'} fillOpacity={0.3} stroke="var(--plot-1)" strokeOpacity={faint ? 0.35 : 1} strokeWidth={1.6} />
  const every = near ? 4 : 10, ghosts = past.filter((q, i) => i > 0 && Math.floor(q.t / every) !== Math.floor(past[i - 1].t / every)), o = run.out
  const pivot: Pt = [now.at[0] + now.pivot * FERRY.L * Math.sin(now.h), now.at[1] + now.pivot * FERRY.L * Math.cos(now.h)], bar = near ? 10 : 20
  return (
    <div className="plot">
      <Board r={r} snap={1} bare handles={[]} label={`The ferry after ${num(now.t, 0)} seconds, turned by ${num((now.h * 180) / Math.PI, 0)} degrees`}>
        <path d={line([[0, -100], [0, 200]])} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="6 5" />
        {ghosts.map((q) => ship(q, true))}
        <path d={line(past.map((q) => q.at))} fill="none" stroke="var(--plot-1)" strokeWidth={2.2} />
        {near && <path d={line(past.map((q) => q.stern))} fill="none" stroke="var(--plot-3)" strokeWidth={2.2} />}
        {ship(now)}
        {now.t > 6 && <circle cx={X(pivot[0])} cy={Y(pivot[1])} r={5} fill="var(--plot-2)" stroke="var(--surface)" strokeWidth={1.5} />}
        {params.marks && Number.isFinite(o.advance) && (
          <g stroke="var(--ink-2)" strokeWidth={1.4} className="svg-text" fontSize={12}>
            <path d={`M${X(o.transfer)},${Y(0)}V${Y(o.advance)}M${X(0)},${Y(o.advance)}H${X(o.transfer)}`} fill="none" />
            {Number.isFinite(o.tactical) && <path d={`M${X(0)},${Y(-6)}H${X(o.tactical)}`} />}
            <text x={X(o.transfer) + 5} y={Y(o.advance * 0.35)} stroke="none" className="svg-text halo">{num(o.advance, 0)} m</text>
            <text x={X(o.transfer / 2)} y={Y(o.advance) - 6} textAnchor="middle" stroke="none" className="svg-text halo">{num(o.transfer, 0)} m</text>
            {Number.isFinite(o.tactical) && <text x={X(o.tactical / 2)} y={Y(-6) + 15} textAnchor="middle" stroke="none" className="svg-text halo">{num(o.tactical, 0)} m</text>}
          </g>
        )}
        <path d={`M${m.x(0.94 * r) - bar * m.k},${m.y(-0.93 * r)}h${bar * m.k}`} stroke="var(--ink-3)" strokeWidth={3} />
        <text x={m.x(0.94 * r)} y={m.y(-0.93 * r) - 6} textAnchor="end" className="svg-text halo" fontSize={11}>{bar} m</text>
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />way of her middle</span>
        {near && <span><i style={{ background: 'var(--plot-3)' }} />way of her stern</span>}
        <span><i style={{ background: 'var(--plot-2)', width: 9, height: 9, borderRadius: 9 }} />the point she turns about</span>
      </div>
      {controls}
      <Readout p={params} out={{ ...o, drift: now.drift, speed: now.speed, pivot: now.pivot * FERRY.L }} vals={vals} onVals={setVals} />
    </div>
  )
}
