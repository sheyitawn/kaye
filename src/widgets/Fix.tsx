import { useMemo, useState } from 'react'
import { fixAt, fixSolved, symOf, type FixSetup } from '../engine/bends'
import { axesOf } from '../engine/evidence'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type FixParams = Omit<FixSetup, 'sliders'> & { sliders?: Slider[]; r: number; names?: string[]; /** Leave the filter out: only what the readings allow. */ bare?: boolean }
const [ON, TWO] = ['var(--plot-1)', 'var(--plot-2)']

/** A guess, a landmark or two, and a bent reading. The shading is what’s really possible, the ellipse what the filter says. */
export function Fix({ params }: { params: FixParams }) {
  const { r, marks, truth, names = [], bare } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const f = useMemo(() => fixAt(params, set, r), [params, set, r])
  const s: Record<string, number> = { sr: 1, sb: 5, wide: 1, ...params.set, ...set }
  const m = mapper(r), top = Math.max(...f.w)
  const before = axesOf(symOf(params.prior, s.wide)), shown = marks.slice(0, s.mark ?? marks.length)
  const oval = (at: number[], e: { long: number; short: number; turn: number }, color: string, dash?: string) => <ellipse cx={m.x(at[0])} cy={m.y(at[1])} rx={2 * e.long * m.k} ry={Math.max(1, 2 * e.short * m.k)} transform={`rotate(${-e.turn} ${m.x(at[0])} ${m.y(at[1])})`} fill="none" stroke={color} strokeWidth={dash ? 1.6 : 2.6} strokeDasharray={dash} />
  return (
    <div className="plot">
      <Board r={r} snap={1} handles={[]} label={`${num(f.inside, 0)} percent of what is possible lies in the ellipse`}>
        {f.w.map((w, i) => w > 0.012 * top && <rect key={i} x={m.x(f.spots[i][0] - f.cell / 2) - 0.2} y={m.y(f.spots[i][1] + f.cell / 2) - 0.2} width={f.cell * m.k + 0.4} height={f.cell * m.k + 0.4} fill={ON} fillOpacity={0.75 * Math.sqrt(w / top)} />)}
        {shown.map((k, i) => {
          const [de, dn] = [truth[0] - k.at[0], truth[1] - k.at[1]], d = Math.hypot(de, dn)
          return (
            <g key={i} stroke="var(--ink-3)" fill="none" strokeWidth={1.3} strokeDasharray="4 4">
              {k.kind !== 'bearing' && <circle cx={m.x(k.at[0])} cy={m.y(k.at[1])} r={d * m.k} />}
              {k.kind !== 'range' && <path d={`M${m.x(k.at[0])},${m.y(k.at[1])}L${m.x(k.at[0] + (de / d) * 3 * r)},${m.y(k.at[1] + (dn / d) * 3 * r)}`} />}
            </g>
          )
        })}
        {oval(params.prior.at, before, 'var(--ink-2)', '5 4')}
        {!bare && oval(f.x, f.axes, TWO)}
        {!bare && s.way === 1 && f.steps.map((q, i) => <circle key={i} cx={m.x(q[0])} cy={m.y(q[1])} r={2.6} fill={TWO} />)}
        {!bare && <circle cx={m.x(f.x[0])} cy={m.y(f.x[1])} r={5} fill={TWO} stroke="var(--surface)" strokeWidth={1.8} />}
        {shown.map((k, i) => (
          <g key={i}>
            <rect x={m.x(k.at[0]) - 6} y={m.y(k.at[1]) - 6} width={12} height={12} rx={2} fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.6} />
            <text x={m.x(k.at[0]) + 10} y={m.y(k.at[1]) - 8} className="svg-text halo" fontSize={12} fontWeight={800}>{names[i] ?? 'ABCD'[i]}</text>
          </g>
        ))}
        <path d={`M${m.x(truth[0])},${m.y(truth[1]) - 8}l5,14l-5,-3l-5,3Z`} fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.4} />
        <text x={330} y={16} textAnchor="end" className="svg-text halo" fontSize={11}>north ↑ metres</text>
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: ON }} />really possible</span>
        <span><i style={{ background: 'var(--ink-2)' }} />belief before (dashed)</span>
        {!bare && <span><i style={{ background: TWO }} />filter after, two spreads</span>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      {!bare && (
        <div className="plot-read" aria-live="polite">
          <Goal goal={params.goal} solved={fixSolved(params, set, r)} />
          <div>
            <span>inside the ellipse <b>{num(f.inside, 0)}%</b> (should be 86%)</span>
            <span>centre is off by <b>{num(f.off, 2)} m</b></span>
            <span>long spread <b>{num(f.axes.long, 2)} m</b>, really <b>{num(f.real.axes.long, 2)} m</b></span>
          </div>
        </div>
      )}
    </div>
  )
}
