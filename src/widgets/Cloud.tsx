import { useMemo, useState } from 'react'
import { calm, cloudAt, cloudSolved, farOut, linked, type CloudSetup } from '../engine/pairs'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type CloudParams = Omit<CloudSetup, 'sliders'> & {
  sliders?: Slider[]
  /** What is measured across and up: ["error east", "error north"]. */
  names: [string, string]
  unit?: string
  dots?: number
  /** ellipse: the line of equal chance. axes: its two half axes. known: what the first number says about the second. */
  show?: ('ellipse' | 'axes' | 'known')[]
}
const [ON, DOT, THIRD] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']

/** Pairs of errors as a cloud. Sliders stretch and link them; the ellipse goes along. */
export function Cloud({ params }: { params: CloudParams }) {
  const { r, names, show = ['ellipse'], read = [] } = params
  const sliders = params.sliders ?? []
  const [set, setSet] = useState(() => startValues(sliders))
  const c = cloudAt(params, set)
  const base = useMemo(() => calm(params.dots ?? 200), [params.dots])
  const pts = linked(base, c)
  const m = mapper(r)
  const ellipse = show.includes('ellipse')
  const known = show.includes('known')
  const end = (long: number, turn: number) => [Math.cos(c.tilt + turn) * long * c.k, Math.sin(c.tilt + turn) * long * c.k]
  const [p, q] = [end(c.long, 0), end(c.short, Math.PI / 2)]
  const unit = params.unit ? ` ${params.unit}` : ''
  const inside = pts.filter((d) => farOut(d, c) <= c.k).length
  return (
    <div className="plot">
      <Board r={r} snap={1} handles={[]} label={`${pts.length} pairs of ${names[0]} and ${names[1]}, correlation ${num(c.rho, 2)}`}>
        {pts.map((d, i) => <circle key={i} cx={m.x(d[0])} cy={m.y(d[1])} r={2.6} fill={ON} fillOpacity={ellipse && farOut(d, c) > c.k ? 0.3 : 0.62} />)}
        {ellipse && <ellipse cx={m.x(0)} cy={m.y(0)} rx={c.long * c.k * m.k} ry={Math.max(0.5, c.short * c.k * m.k)} transform={`rotate(${(-c.tilt * 180) / Math.PI} ${m.x(0)} ${m.y(0)})`} fill="none" stroke={DOT} strokeWidth={2.6} />}
        {show.includes('axes') && [p, q].map((v, i) => <path key={i} d={`M${m.x(0)},${m.y(0)}L${m.x(v[0])},${m.y(v[1])}`} stroke={i ? THIRD : DOT} strokeWidth={3} strokeLinecap="round" />)}
        {known && (
          <g>
            <path d={`M${m.x(c.x)},${m.y(-r)}V${m.y(r)}`} stroke="var(--ink-3)" strokeWidth={1.6} strokeDasharray="5 4" />
            <path d={`M${m.x(c.x)},${m.y(c.mean - c.left)}V${m.y(c.mean + c.left)}`} stroke={THIRD} strokeWidth={7} strokeLinecap="round" />
            <circle cx={m.x(c.x)} cy={m.y(c.mean)} r={6} fill="var(--surface)" stroke={THIRD} strokeWidth={3} />
          </g>
        )}
        <text x={333} y={m.y(0) - 7} textAnchor="end" className="svg-text halo" fontSize={11}>
          {names[0]}
        </text>
        <text x={m.x(0) + 7} y={17} className="svg-text halo" fontSize={11}>
          {names[1]}
        </text>
      </Board>
      <Sliders sliders={sliders} values={set} onChange={setSet} />
      {(params.goal || read.length > 0) && (
        <div className="plot-read" aria-live="polite">
          <Goal goal={params.goal} solved={cloudSolved(params, set)} />
          {read.length > 0 && (
            <div>
              {read.includes('cov') && <span>covariance <b>{num(c.cov, 2)}</b></span>}
              {read.includes('rho') && <span>correlation <b>{num(c.rho, 2)}</b></span>}
              {read.includes('axes') && <span>half axes <b style={{ color: DOT }}>{num(c.k * c.long, 2)}</b> and <b style={{ color: THIRD }}>{num(c.k * c.short, 2)}</b></span>}
              {read.includes('area') && <span>area <b>{num(c.area, 1)}</b></span>}
              {read.includes('inside') && <span>chance inside <b>{num(c.inside, 3)}</b></span>}
              {read.includes('inside') && <span>of these {pts.length} dots <b>{inside}</b></span>}
              {read.includes('sum') && <span>spread of the sum <b>{num(c.sum, 2)}{unit}</b></span>}
              {read.includes('difference') && <span>spread of the difference <b>{num(c.difference, 2)}{unit}</b></span>}
              {read.includes('given') && <span>best guess <b style={{ color: THIRD }}>{num(c.mean, 2)}{unit}</b></span>}
              {read.includes('given') && <span>spread left <b style={{ color: THIRD }}>{num(c.left, 2)}{unit}</b></span>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
