import { useMemo, useState } from 'react'
import { fleet, fleetSolved, type FleetSetup } from '../engine/kalman'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, withUnit, type Slider } from './Sliders'

export type FleetParams = Omit<FleetSetup, 'sliders'> & { sliders: Slider[]; top: number; high: number; unit: string; time: string }

/** The same trip many times, each with its own noise. Above: every error, and the band the filter claims. Below: the average squared error in spreads. */
export function Fleet({ params }: { params: FleetParams }) {
  const { top, high, unit, time, dt, n } = params
  const [set, setSet] = useState(() => startValues(params.sliders))
  const [seed, setSeed] = useState(params.seed)
  // The lesson's settings never change while it's on screen.
  const t = useMemo(() => fleet(params, set, seed), [set, seed])
  const pts = (l: number[]) => l.map((v, k): Pt => [(k + 1) * dt, v])
  const X: [number, number] = [0, n * dt]
  return (
    <div className="plot">
      <Graph x={X} y={[-top, top]} h={180} xLabel={time} yLabel={`error, ${unit}`} label={`${params.runs} trips, typical error ${num(t.error, 2)} ${unit}`}>
        {(g) => (
          <g fill="none">
            <path d={`${g.path(pts(t.sd.map((s) => 2 * s)))}${g.path(pts(t.sd.map((s) => -2 * s)).reverse()).replace('M', 'L')}Z`} fill="var(--plot-1)" fillOpacity={0.2} />
            {t.off.map((l, i) => <path key={i} d={g.path(pts(l))} stroke="var(--ink-3)" strokeWidth={0.9} strokeOpacity={0.55} />)}
            <path d={g.path(pts(t.sd.map((s) => 2 * s)))} stroke="var(--plot-1)" strokeWidth={2.2} />
            <path d={g.path(pts(t.sd.map((s) => -2 * s)))} stroke="var(--plot-1)" strokeWidth={2.2} />
          </g>
        )}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink-3)' }} />errors of {params.runs} trips</span>
        <span><i style={{ background: 'var(--plot-1)' }} />two spreads, as the filter claims</span>
      </div>
      <Graph x={X} y={[0, high]} h={130} yLabel="squared error in spreads, average" label={`On average ${num(t.average, 2)}, it should be 2`}>
        {(g) => (
          <g fill="none">
            <rect x={g.x(0)} y={g.y(t.band[1])} width={g.x(X[1]) - g.x(0)} height={g.y(t.band[0]) - g.y(t.band[1])} fill="var(--plot-2)" fillOpacity={0.22} />
            <path d={g.path(pts(t.nees))} stroke="var(--plot-2)" strokeWidth={2.2} />
          </g>
        )}
      </Graph>
      <Sliders sliders={params.sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={fleetSolved(params, set, seed)} />
        <div>
          <span>average <b>{num(t.average, 2)}</b></span>
          <span>in the band <b>{num(t.inside, 0)}%</b></span>
          <span>typical error <b>{withUnit(num(t.error, 2), unit)}</b></span>
        </div>
      </div>
      <button type="button" className="btn small ghost" onClick={() => setSeed(seed + 1)}>Other noise</button>
    </div>
  )
}
