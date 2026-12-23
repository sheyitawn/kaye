import { useState } from 'react'
import { axesOf, bananaAt, bananaSolved, type BananaSetup } from '../engine/evidence'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type BananaParams = Omit<BananaSetup, 'sliders'> & { sliders?: Slider[]; /** Half the width of the picture, in metres. */ r: number; thing?: string }
const S = 340

/** A distance and a bearing become a place. The dots show where it really can be; the ellipse is what the straight-line rule says. */
export function Banana({ params }: { params: BananaParams }) {
  const { r } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const s = bananaAt(params, set)
  const k = S / 2 / r
  // The robot sits at the bottom if it fits, else the picture follows the thing.
  const mid: [number, number] = [s.at[0], s.at[1]]
  const X = (x: number) => S / 2 + (x - mid[0]) * k
  const Y = (y: number) => S / 2 - (y - mid[1]) * k
  const e = axesOf(s.cov)
  const bar = [100, 50, 20, 10, 5, 2, 1, 0.5].find((b) => b * k <= 110) ?? 0.2
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label={`${num(100 * s.inside, 0)} percent of the dots lie inside the ellipse`}>
        <rect x={1} y={1} width={S - 2} height={S - 2} rx={10} fill="none" stroke="var(--line)" strokeWidth={1.4} />
        <path d={`M${X(0)},${Y(0)}L${X(s.at[0])},${Y(s.at[1])}`} stroke="var(--ink-3)" strokeWidth={1.4} strokeDasharray="4 4" />
        {s.pts.map((p, i) => <circle key={i} cx={X(p[0])} cy={Y(p[1])} r={2.2} fill="var(--plot-1)" fillOpacity={0.55} />)}
        <ellipse cx={X(s.at[0])} cy={Y(s.at[1])} rx={2 * e.long * k} ry={Math.max(1, 2 * e.short * k)} transform={`rotate(${-e.turn} ${X(s.at[0])} ${Y(s.at[1])})`} fill="none" stroke="var(--plot-2)" strokeWidth={2.6} />
        <circle cx={X(s.at[0])} cy={Y(s.at[1])} r={5} fill="var(--plot-2)" stroke="var(--surface)" strokeWidth={1.8} />
        <circle cx={X(s.mean[0])} cy={Y(s.mean[1])} r={5} fill="var(--plot-3)" stroke="var(--surface)" strokeWidth={1.8} />
        {Y(0) < S - 8 && Y(0) > 0 && (
          <g transform={`translate(${X(0)},${Y(0)})`}>
            <path d="M0,-11L7,8L0,4L-7,8Z" fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.5} />
          </g>
        )}
        <path d={`M14,${S - 14}h${bar * k}`} stroke="var(--ink-3)" strokeWidth={3} />
        <text x={14} y={S - 21} className="svg-text halo" fontSize={11}>{bar} m</text>
      </svg>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />where it can be, and the true average (pink)</span>
        <span><i style={{ background: 'var(--plot-2)' }} />straight-line rule, two spreads</span>
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={bananaSolved(params, set)} />
        <div>
          <span>inside the ellipse <b>{num(100 * s.inside, 0)}%</b> (should be 86%)</span>
          <span>spread sideways <b>{num(s.across, s.across < 10 ? 2 : 1)} m</b></span>
          <span>true average is <b>{num(s.short, 2)} m</b> nearer</span>
        </div>
      </div>
    </div>
  )
}
