import { useState } from 'react'
import { BENT, bentAt, bentSolved, heap, type BentSetup } from '../engine/bends'
import { ticks, type Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { trace } from './Graph'
import { num, Sliders, startValues, withUnit, type Slider } from './Sliders'

export type BentParams = Omit<BentSetup, 'sliders'> & { sliders?: Slider[]; x: [number, number]; y: [number, number]; names: [string, string]; units?: [string, string]; show?: ('ruler' | 'points')[]; digits?: number; /** Also say how much lies within the ruler’s two spreads. */ inside?: boolean }
const [L, R, TOP, MID, LOW] = [84, 334, 12, 196, 262]
const [ON, TWO, ASK] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']

/** A bell goes in at the bottom, over the curve and out to the left. Straight rule and asked points try to say what comes out. */
export function Bent({ params }: { params: BentParams }) {
  const { x, y, names, units = ['', ''], show = ['ruler'], digits = 2 } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const s: Record<string, number> = { ...params.set, ...set }
  const b = bentAt(params, set), rule = BENT[params.rule].f as (x: number, s: Record<string, number>) => number
  const X = (v: number) => L + ((v - x[0]) / (x[1] - x[0])) * (R - L)
  const Y = (v: number) => MID - ((v - y[0]) / (y[1] - y[0])) * (MID - TOP)
  const line = (p: Pt[]) => p.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('')
  const bell = (m: number, sd: number) => (v: number) => Math.exp(-((v - m) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI))
  const piles = heap(b.out, y[0], y[1]), high = 1.12 * Math.max(...piles.map((p) => p[1]))
  const out = (d: number) => L - 8 - Math.min(1, d / high) * (L - 14)
  const inn = trace(bell(s.m, s.s), x[0], x[1]), tall = Math.max(...inn.map((p) => p[1]))
  const sideways = (m: number, sd: number) => line(trace(bell(m, Math.max(sd, (y[1] - y[0]) / 400)), y[0], y[1], 240).map(([v, d]): Pt => [out(d), Y(v)]))
  const cut = 'bent-cut-' + names.join('').replace(/[^a-z]/gi, '')
  const say = (v: { m: number; s: number }) => `${num(v.m, digits)} ± ${withUnit(num(v.s, digits), units[1])}`
  return (
    <div className="plot">
      <svg viewBox="0 0 340 284" role="img" aria-label={`Really comes out: ${say(b.true)}`}>
        <clipPath id={cut}><rect x={0} y={TOP - 4} width={R + 4} height={MID - TOP + 8} /></clipPath>
        <path d={`M${L},${TOP - 4}V${MID}H${R}M${L - 8},${TOP - 4}V${MID}M${L},${LOW}H${R}`} stroke="var(--ink-3)" strokeWidth={1.2} fill="none" />
        {ticks(y[0], y[1], 5).map((v) => <g key={v}><path d={`M${L},${Y(v)}H${R}`} stroke="var(--line)" /><text x={R} y={Y(v) - 3} textAnchor="end" className="svg-text halo" fontSize={10}>{String(v).replace('-', '−')}</text></g>)}
        {ticks(x[0], x[1], 6).map((v) => <text key={v} x={X(v)} y={LOW + 13} textAnchor="middle" className="svg-text" fontSize={10}>{String(v).replace('-', '−')}</text>)}
        <path d={`${line(inn.map(([v, d]): Pt => [X(v), LOW - (d / tall) * 50]))}L${R},${LOW}L${L},${LOW}Z`} fill="var(--ink-3)" fillOpacity={0.3} />
        <path d={`M${X(s.m)},${LOW}V${Y(rule(s.m, s))}H${L}`} stroke="var(--ink-3)" strokeWidth={1.2} strokeDasharray="3 4" fill="none" />
        <g clipPath={`url(#${cut})`}>
          <path d={`${line(piles.map(([v, d]): Pt => [out(d), Y(v)]))}L${L - 8},${TOP - 4}L${L - 8},${MID}Z`} fill={ON} fillOpacity={0.45} />
          <path d={line(trace((v) => rule(v, s), x[0], x[1], 240).map(([a, v]): Pt => [X(a), Math.max(-300, Math.min(600, Y(v)))]))} stroke="var(--ink)" strokeWidth={2.4} fill="none" />
          {show.includes('ruler') && (
            <g stroke={TWO} fill="none">
              <path d={line([x[0], x[1]].map((v): Pt => [X(v), Y(b.ruler.m + b.ruler.slope * (v - s.m))]))} strokeWidth={1.8} strokeDasharray="6 4" />
              <path d={sideways(b.ruler.m, b.ruler.s)} strokeWidth={2} />
            </g>
          )}
          {show.includes('points') && (
            <g>
              <path d={sideways(b.points.m, b.points.s)} stroke={ASK} strokeWidth={2} fill="none" />
              {b.points.xs.map((v, i) => <rect key={i} x={X(v) - 4.5} y={Y(b.points.ys[i]) - 4.5} width={9} height={9} fill={ASK} stroke="var(--surface)" strokeWidth={1.5} />)}
            </g>
          )}
          <path d={`M4,${Y(b.true.m)}H${L - 8}`} stroke={ON} strokeWidth={2.4} />
          {show.includes('ruler') && <path d={`M4,${Y(b.ruler.m)}H${L - 8}`} stroke={TWO} strokeWidth={2} strokeDasharray="5 3" />}
        </g>
        <text x={R} y={LOW - 5} textAnchor="end" className="svg-text halo" fontSize={11}>{names[0]}</text>
        <text x={L + 5} y={TOP + 7} className="svg-text halo" fontSize={11}>{names[1]}</text>
      </svg>
      <div className="plot-legend">
        <span><i style={{ background: ON }} />really comes out</span>
        {show.includes('ruler') && <span><i style={{ background: TWO }} />straight line (tangent)</span>}
        {show.includes('points') && <span><i style={{ background: ASK }} />three asked points</span>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={bentSolved(params, set)} />
        <div>
          <span>really <b>{say(b.true)}</b></span>
          {show.includes('ruler') && <span>straight line <b>{say(b.ruler)}</b></span>}
          {show.includes('points') && <span>three points <b>{say(b.points)}</b></span>}
          {params.inside && <span>within the line’s two spreads <b>{num(b.inside, 0)}%</b> (should be 95%)</span>}
        </div>
      </div>
    </div>
  )
}
