import { useMemo, useState } from 'react'
import { hatchAt, hatchSolved, type HatchSetup } from '../engine/drawmap'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type HatchParams = Omit<HatchSetup, 'sliders'> & { sliders?: Slider[] }

/** A sonar with a wide cone goes past a wall with a gap, and a map is made of what it says. */
export function Hatch({ params }: { params: HatchParams }) {
  const [set, setSet] = useState(() => startValues(params.sliders ?? [])), q = useMemo(() => hatchAt(params, set), [params, set])
  const k = 324 / (q.w * params.cell), X = (v: number) => 8 + v * k, c = params.cell * k, high = q.h * c, Y = (v: number) => 10 + high - v * k, last = q.pings.at(-1)
  const H = Y(-params.below) + 16, half = ((q.s.wide / 2) * Math.PI) / 180, z = last && Number.isFinite(last.z) ? last.z : (q.h * params.cell + params.below) / Math.cos(half)
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${H}`} role="img" aria-label={`${num(q.open, 0)} percent of the gap shows as open`}>
        {q.shown.map((p, i) => <rect key={i} x={X((i % q.w) * params.cell)} y={10 + Math.floor(i / q.w) * c} width={c - 0.6} height={c - 0.6} fill="var(--ink)" fillOpacity={0.05 + 0.75 * p} />)}
        {q.real.map((r, i) => (r ? <rect key={i} x={X((i % q.w) * params.cell)} y={10 + Math.floor(i / q.w) * c} width={c - 0.6} height={c - 0.6} fill="none" stroke="var(--plot-2)" strokeWidth={1.6} /> : null))}
        {q.pings.map((g, i) => <circle key={i} cx={X(g.x)} cy={Y(-params.below)} r={2.4} fill="var(--plot-1)" />)}
        {last && <path d={`M${X(last.x)},${Y(-params.below)}l${-z * k * Math.sin(half)},${-z * k * Math.cos(half)}A${z * k},${z * k} 0 0 1 ${X(last.x) + z * k * Math.sin(half)},${Y(-params.below) - z * k * Math.cos(half)}Z`} fill="var(--plot-1)" fillOpacity={0.16} stroke="var(--plot-1)" strokeWidth={1.4} />}
      </svg>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink)', width: 8, height: 8 }} />wall on the map</span>
        <span><i style={{ background: 'var(--plot-2)' }} />the real wall</span>
        <span><i style={{ background: 'var(--plot-1)' }} />last ping and its cone</span>
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={hatchSolved(params, set)} />
        <div>
          <span>gap shown as open <b>{num(q.open, 0)}%</b></span>
          <span>wall shown as wall <b>{num(q.firm, 0)}%</b></span>
        </div>
      </div>
    </div>
  )
}
