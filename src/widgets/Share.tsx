import { useState } from 'react'
import { effect, everything, shareAt, type ShareSetup } from '../engine/hullforces'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type ShareParams = Omit<ShareSetup, 'sliders'> & { sliders?: Slider[] }
const tip = (x1: number, y1: number, x2: number, y2: number, color: string, wide = 4) => {
  const long = Math.hypot(x2 - x1, y2 - y1)
  if (long < 2) return null
  const [ux, uy] = [(x2 - x1) / long, (y2 - y1) / long], h = Math.min(9, long * 0.6)
  return <g><path d={`M${x1},${y1}L${x2 - ux * h * 0.8},${y2 - uy * h * 0.8}`} stroke={color} strokeWidth={wide} strokeLinecap="round" /><path d={`M${x2},${y2}l${-ux * h - uy * h * 0.55},${-uy * h + ux * h * 0.55}l${2 * uy * h * 0.55},${-2 * ux * h * 0.55}Z`} fill={color} /></g>
}

/** A boat from above with her motors: who pushes how hard to give the wished force and turning moment. */
export function Share({ params }: { params: ShareParams }) {
  const [vals, setVals] = useState(() => startValues(params.sliders ?? [])), q = shareAt(params, vals), { motors, plane } = params, wide = plane ? 78 : 170, k = plane ? 62 : 74, H = plane ? 220 : 236, top = Math.max(...motors.map((m) => Math.max(m.max, -m.min)))
  const X = (y: number) => wide + y * k, Y = (x: number) => H / 2 - x * k, size = 46 / top
  const box = plane && { x: (N: number) => 246 + (N / plane.N) * 82, y: (F: number) => H / 2 - (F / plane.X) * 92 }
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${H}`} role="group" aria-label={motors.map((m, i) => `${m.name} ${num(q.given[i], 0)} newtons`).join(', ')}>
        <path d={`M${X(0)},${Y(1.1)}C${X(0.5)},${Y(0.7)} ${X(0.52)},${Y(-0.6)} ${X(0.46)},${Y(-0.95)}H${X(-0.46)}C${X(-0.52)},${Y(-0.6)} ${X(-0.5)},${Y(0.7)} ${X(0)},${Y(1.1)}Z`} fill="var(--ink-3)" fillOpacity={0.12} stroke="var(--ink-3)" strokeWidth={1.8} />
        <circle cx={X(0)} cy={Y(0)} r={3.5} fill="var(--ink)" />
        {motors.map((m, i) => {
          const [c, s] = effect(m), [x, y] = [X(m.at[1]), Y(m.at[0])], f = q.given[i], full = f > 0 ? f >= m.max - 1e-6 : f <= m.min + 1e-6
          return (
            <g key={m.name}>
              <circle cx={x} cy={y} r={5.5} fill="var(--surface)" stroke="var(--plot-1)" strokeWidth={2} />
              {tip(x, y, x + f * size * s, y - f * size * c, full && Math.abs(f) > 0.5 ? 'var(--plot-3)' : 'var(--plot-1)')}
              <text x={x + (m.at[1] < 0 ? -9 : 9)} y={y + (c < 0 || f < 0 ? -9 : 17)} textAnchor={m.at[1] < 0 ? 'end' : 'start'} className="svg-text halo" fontSize={12} fontWeight={800}>{num(f, 0)}</text>
            </g>
          )
        })}
        {plane && box && (
          <g>
            <path d={`M${box.x(-plane.N)},${H / 2}H${box.x(plane.N)}M${box.x(0)},${box.y(plane.X)}V${box.y(-plane.X)}`} stroke="var(--line)" strokeWidth={1.4} />
            <path d={everything(motors).map(([F, N], i) => `${i ? 'L' : 'M'}${box.x(N)},${box.y(F)}`).join('') + 'Z'} fill="var(--plot-1)" fillOpacity={0.14} stroke="var(--plot-1)" strokeWidth={1.8} />
            <path d={`M${box.x(q.s.N)},${box.y(q.s.X)}L${box.x(q.got[2])},${box.y(q.got[0])}`} stroke="var(--ink-3)" strokeWidth={1.6} strokeDasharray="3 3" />
            <circle cx={box.x(q.got[2])} cy={box.y(q.got[0])} r={6} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={1.6} />
            <circle cx={box.x(q.s.N)} cy={box.y(q.s.X)} r={6} fill="none" stroke="var(--ink)" strokeWidth={2.2} />
            <text x={box.x(plane.N)} y={H / 2 + 17} textAnchor="end" className="svg-text halo" fontSize={11}>turning</text>
            <text x={box.x(0) + 5} y={box.y(plane.X) + 6} className="svg-text halo" fontSize={11}>ahead</text>
          </g>
        )}
      </svg>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />thrust, N{plane ? ', and all they can do together' : ''}</span>
        {q.given.some((f, i) => (f >= motors[i].max - 1e-6 || f <= motors[i].min + 1e-6) && Math.abs(f) > 0.5) && <span><i style={{ background: 'var(--plot-3)' }} />at its limit</span>}
        {plane && <span>ring: the wish. dot: what she gets</span>}
      </div>
      <Readout p={params} out={q.out} vals={vals} onVals={setVals} />
    </div>
  )
}
