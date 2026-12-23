import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { bitsAt, bitsSolved, type BitsSetup } from '../engine/evidence'
import { Goal } from './Goal'
import { num } from './Sliders'

export type BitsParams = BitsSetup & { /** What a wrong belief is measured with. */ both?: boolean }
const W = 340
const [T, B, H] = [20, 30, 214]

/** Bars you pull up and down: a belief, and how much doubt there is in it. With a truth beside it, what believing wrongly costs. */
export function Bits({ params }: { params: BitsParams }) {
  const { names, top = 16 } = params
  const svg = useRef<SVGSVGElement>(null)
  const [bars, setBars] = useState(params.start)
  const s = bitsAt(params, bars)
  const pitch = (W - 12) / names.length
  const X = (i: number) => 6 + pitch * (i + 0.5)
  const Y = (p: number) => T + (1 - p) * (H - T - B)
  const put = (i: number, v: number) => { const next = bars.map((b, k) => (k === i ? Math.max(0, Math.min(top, Math.round(v))) : b)); if (next.some((b) => b > 0)) setBars(next) }
  const drag = (i: number) => (e: PointerEvent<SVGGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!(e.buttons & 1)) return
    const box = svg.current!.getBoundingClientRect()
    const share = 1 - (((e.clientY - box.top) / box.height) * H - T) / (H - T - B)
    // The others stay as they are, so the bar has to grow until its share is what the finger asks for.
    const rest = bars.reduce((a, b, k) => (k === i ? a : a + b), 0)
    put(i, share >= 0.995 ? top : share <= 0 ? 0 : (rest * share) / (1 - share))
  }
  const key = (i: number) => (e: KeyboardEvent) => {
    const by = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -1 : 0
    if (!by) return
    e.preventDefault()
    put(i, bars[i] + by)
  }
  const bit = (v: number) => (Number.isFinite(v) ? num(v, 2) : 'no end')
  return (
    <div className="plot">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`${num(s.bits, 2)} bits of doubt`}>
        {[0, 0.5, 1].map((v) => <path key={v} d={`M6,${Y(v)}H${W - 6}`} stroke={v ? 'var(--line)' : 'var(--ink-3)'} strokeWidth={v ? 1 : 1.4} />)}
        {names.map((n, i) => (
          <g key={n} tabIndex={0} role="slider" aria-label={n} aria-valuemin={0} aria-valuemax={top} aria-valuenow={bars[i]} aria-valuetext={`${num(100 * s.q[i], 0)} percent`} className="board-handle" onPointerDown={drag(i)} onPointerMove={drag(i)} onKeyDown={key(i)}>
            <rect x={X(i) - pitch / 2} y={Math.max(0, Y(s.q[i]) - 22)} width={pitch} height={44} fill="transparent" />
            <rect x={X(i) - pitch * 0.32} y={Y(s.q[i])} width={pitch * 0.64} height={Y(0) - Y(s.q[i])} rx={3} fill="var(--plot-1)" fillOpacity={0.85} />
            {s.truth && <path d={`M${X(i) - pitch * 0.42},${Y(s.truth[i])}H${X(i) + pitch * 0.42}`} stroke="var(--plot-3)" strokeWidth={3.4} strokeLinecap="round" />}
            <text x={X(i)} y={Y(s.q[i]) - 9} textAnchor="middle" className="svg-text halo" fontSize={11} fontWeight={700}>{num(100 * s.q[i], 0)}%</text>
            <text x={X(i)} y={H - 12} textAnchor="middle" className="svg-text" fontSize={names.length > 5 ? 10 : 11}>{n}</text>
            <circle cx={X(i)} cy={Y(s.q[i])} r={7} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={2} />
          </g>
        ))}
      </svg>
      {s.truth && (
        <div className="plot-legend">
          <span><i style={{ background: 'var(--plot-3)' }} />the truth</span>
          <span><i style={{ background: 'var(--plot-1)' }} />what you believe</span>
        </div>
      )}
      <div className="row center">
        <button type="button" className="btn small ghost" onClick={() => setBars(params.start)}>Start again</button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={bitsSolved(params, bars)} />
        <div>
          {!s.truth && <span>doubt <b>{num(s.bits, 2)} bits</b></span>}
          {s.truth && <span>price of the wrong belief <b>{bit(s.extra)} bits</b></span>}
          {s.truth && params.both && <span>the other way round <b>{bit(s.back)} bits</b></span>}
        </div>
      </div>
    </div>
  )
}
