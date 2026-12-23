import { useState } from 'react'
import { refitAll, type RefitSetup } from '../engine/filters'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, withUnit } from './Sliders'

export type RefitParams = RefitSetup & { names: [string, string]; units: [string, string]; shift?: number }
const [ON, READ] = ['var(--plot-1)', 'var(--plot-3)']

/** A line through points that come one at a time. It keeps five numbers, and none of the points. */
export function Refit({ params }: { params: RefitParams }) {
  const { names, units, x, y, shift: most = 0 } = params
  const [n, setN] = useState(0)
  const [shift, setShift] = useState(0)
  const all = refitAll(params, n, shift)
  const now = all[n], before = all[n - 1]
  const at = (w: [number, number], v: number) => w[0] + w[1] * v
  const doubt = (v: number) => 2 * Math.sqrt(Math.max(0, now.P[0] + 2 * v * now.P[1] + v * v * now.P[2]))
  const grid = Array.from({ length: 41 }, (_, i) => x[0] + ((x[1] - x[0]) * i) / 40)
  const [nx, nz] = n ? [params.pts[n - 1][0], params.pts[n - 1][1] + shift] : [0, 0]
  return (
    <div className="plot">
      <Graph x={x} y={y} h={216} xLabel={`${names[0]}, ${units[0]}`} yLabel={`${names[1]}, ${units[1]}`} label={`After ${n} readings: height ${num(now.w[0], 2)}, slope ${num(now.w[1], 2)}`}>
        {(g) => (
          <g fill="none">
            <path d={`${g.path(grid.map((v): Pt => [v, at(now.w, v) + doubt(v)]))}${g.path(grid.map((v): Pt => [v, at(now.w, v) - doubt(v)]).reverse()).replace('M', 'L')}Z`} fill={ON} fillOpacity={0.14} />
            {before && <path d={g.path(x.map((v): Pt => [v, at(before.w, v)]))} stroke="var(--ink-3)" strokeWidth={1.6} strokeDasharray="5 4" />}
            <path d={g.path(x.map((v): Pt => [v, at(now.w, v)]))} stroke={ON} strokeWidth={2.6} />
            {params.pts.slice(0, n).map(([px, py], i) => <circle key={i} cx={g.x(px)} cy={g.y(i === n - 1 ? nz : py)} r={i === n - 1 ? 6 : 3.2} fill={i === n - 1 ? READ : 'var(--ink-3)'} />)}
          </g>
        )}
      </Graph>
      {n > 0 && most > 0 && <Sliders sliders={[{ param: 's', label: 'Move the newest reading', min: -most, max: most, step: 0.5, value: 0, unit: units[1] }]} values={{ s: shift }} onChange={(v) => setShift(v.s)} />}
      <div className="row center" style={{ gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
        <button type="button" className="btn small" disabled={n >= params.pts.length} onClick={() => { setN(n + 1); setShift(0) }}>Take the next reading</button>
        <button type="button" className="btn small ghost" disabled={!n} onClick={() => { setN(0); setShift(0) }}>Start again</button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={n >= params.goal.n} />
        {n > 0 && (
          <div>
            <span>at {withUnit(num(nx, 1), units[0])}: line said <b>{num(at(before.w, nx), 1)}</b>, reading <b>{num(nz, 1)}</b></span>
            <span>pulled <b>{num(100 * now.trust, 0)}%</b> of the way</span>
          </div>
        )}
        <div>
          <span>readings <b>{n}</b></span>
          <span>height at 0 <b>{num(now.w[0], 2)}</b></span>
          <span>slope <b>{num(now.w[1], 2)}</b> ± <b>{num(Math.sqrt(now.P[2]), 2)}</b></span>
        </div>
      </div>
    </div>
  )
}
