import { useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Pole } from '../engine/steer'
import { crossesAt, crossesSolved, FLAT, type CrossesSetup } from '../engine/steerPics'
import { ticks } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num } from './Sliders'

export type CrossesParams = CrossesSetup & { /** Which numbers to show. */ read: ('gains' | 'rise' | 'over' | 'settle' | 'most' | 'end')[]; /** Names of the gains, in order. */ names?: string[] }
const [W, H] = [340, 190]
const COLORS = ['var(--plot-1)', 'var(--plot-2)']

/** The plane of poles with crosses you can drag. The gains follow, and below is what the machine does with them. */
export function Crosses({ params }: { params: CrossesParams }) {
  const { re, im, wish, T, limit, units, read, snap = 0.1 } = params
  const [at, setAt] = useState<Pole[]>(params.start)
  const [held, setHeld] = useState(0)
  const a = useMemo(() => crossesAt(params, at), [params, at])
  const X = (v: number) => 14 + ((v - re[0]) / (re[1] - re[0])) * (W - 28), Y = (v: number) => H / 2 - (v / im) * (H / 2 - 12)
  const round = (v: number) => Math.round(v / snap) * snap + 0
  const alone = params.start.map((p) => !p[1])
  const move = (i: number, a: number, b: number) => setAt(at.map((p, k) => (k === i ? [Math.min(-snap, Math.max(re[0], round(a))), alone[i] ? 0 : Math.min(im, Math.max(FLAT, round(Math.abs(b))))] : p)))
  const drag = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * W, py = ((e.clientY - box.top) / box.height) * H
    let i = held
    if (e.type === 'pointerdown') {
      e.currentTarget.setPointerCapture(e.pointerId)
      // Take the cross that is nearest to the finger.
      const far = at.map(([a, b]) => Math.min(Math.hypot(X(a) - px, Y(b) - py), Math.hypot(X(a) - px, Y(-b) - py)))
      i = far.indexOf(Math.min(...far))
      setHeld(i)
    } else if (!(e.buttons & 1)) return
    move(i, re[0] + ((px - 14) / (W - 28)) * (re[1] - re[0]), ((H / 2 - py) / (H / 2 - 12)) * im)
  }
  const key = (i: number) => (e: KeyboardEvent) => {
    const by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
    if (!by) return
    e.preventDefault()
    move(i, at[i][0] + by[0] * snap, at[i][1] + by[1] * snap)
  }
  const [low, high] = [Math.min(0, ...a.y.map((q) => q[1])), Math.max(wish * 1.15, ...a.y.map((q) => q[1]))]
  const most = Math.max(limit ?? 0, a.most) * 1.08
  const names = params.names ?? ['k₁', 'k₂', 'k₃', 'k₄']
  const val = (v: number, d = 1, unit = ' s') => (Number.isFinite(v) ? num(v, d) + unit : '–')
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="The plane of poles" className="poles-plane" style={{ touchAction: 'none' }} onPointerDown={drag} onPointerMove={drag}>
        <rect x={6} y={6} width={X(0) - 6} height={H - 12} rx={6} fill="var(--plot-2)" fillOpacity={0.1} />
        <path d={`M6,${Y(0)}H${W - 6}M${X(0)},6V${H - 6}`} stroke="var(--ink-3)" strokeWidth={1.2} />
        {ticks(re[0], re[1], 5).filter((v) => v < 0).map((v) => <g key={v}><path d={`M${X(v)},${Y(0) - 3}v6`} stroke="var(--ink-3)" /><text x={X(v)} y={Y(0) + 15} textAnchor="middle" className="svg-text" fontSize={10}>{num(v, Number.isInteger(v) ? 0 : 1)}</text></g>)}
        {ticks(-im, im, 5).filter((v) => v).map((v) => <text key={v} x={X(0) + 6} y={Y(v) + 3.5} className="svg-text" fontSize={10}>{num(v, Number.isInteger(v) ? 0 : 1)}</text>)}
        {at.map(([a, b], i) => (
          <g key={i} tabIndex={0} role="slider" aria-label={`${alone[i] ? 'Pole' : 'Pair of poles'} ${i + 1}. Arrow keys move it.`} aria-valuenow={a} aria-valuetext={`${num(a, 1)}${b > FLAT ? ` ± ${num(b, 1)}j` : ''}`} onKeyDown={key(i)} className="board-handle">
            {(b > FLAT ? [b, -b] : [0]).map((s) => <path key={s} d={`M${X(a) - 6},${Y(s) - 6}l12,12m0,-12l-12,12`} stroke={COLORS[i]} strokeWidth={3.4} strokeLinecap="round" />)}
          </g>
        ))}
      </svg>
      <Graph x={[0, T]} y={[low, high]} h={136} xLabel="s" yLabel={units[0]} label="The answer to a new wish">
        {(g) => (<g fill="none"><path d={g.path([[0, wish], [T, wish]])} stroke="var(--ink-3)" strokeDasharray="5 4" /><path d={g.path(a.y)} stroke={COLORS[0]} strokeWidth={2.4} /></g>)}
      </Graph>
      <Graph x={[0, T]} y={[Math.min(0, ...a.u.map((q) => q[1])) * 1.08, most]} h={112} xLabel="s" yLabel={units[1]} label="The order">
        {(g) => (<g fill="none">{limit && <path d={g.path([[0, limit], [T, limit]])} stroke="var(--plot-3)" strokeWidth={1.6} strokeDasharray="5 4" />}<path d={g.path(a.u)} stroke={COLORS[1]} strokeWidth={2.2} /></g>)}
      </Graph>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={crossesSolved(params, at)} />
        {read.includes('gains') && <div>{[...a.K, ...(params.integral ? [a.ki] : [])].map((k, i) => <span key={i}>{i < a.K.length ? names[i] : 'kᵢ'} <b>{num(k, Math.abs(k) < 10 ? 1 : 0)}</b></span>)}</div>}
        <div>
          {read.includes('rise') && <span>rise <b>{val(a.rise)}</b></span>}
          {read.includes('over') && <span>overshoot <b>{val(a.over, 0, '%')}</b></span>}
          {read.includes('settle') && <span>calm after <b>{val(a.settle)}</b></span>}
          {read.includes('most') && <span>largest order <b>{num(a.most, 0)}</b></span>}
          {read.includes('end') && <span>ends at <b>{num(a.end, 2)}</b></span>}
        </div>
      </div>
    </div>
  )
}
