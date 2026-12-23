import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { dialAt, dialSolved, rose, type DialSetup } from '../engine/heading'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type DialParams = Omit<DialSetup, 'sliders'> & { sliders?: Slider[]; what?: string }
const [S, C, R] = [300, 150, 116]
const RAD = Math.PI / 180

/** Readings on a compass card. The middle of the numbers, and the middle of the directions. */
export function Dial({ params }: { params: DialParams }) {
  const [at, setAt] = useState(params.start)
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const svg = useRef<SVGSVGElement>(null)
  const d = dialAt(params, at, set)
  const spot = (deg: number, r = R): [number, number] => [C + r * Math.sin(deg * RAD), C - r * Math.cos(deg * RAD)]
  const put = (i: number, deg: number) => setAt(at.map((v, k) => (k === i ? rose(Math.round(deg / params.snap) * params.snap) : v)))
  const drag = (i: number) => (e: PointerEvent<SVGGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!(e.buttons & 1)) return
    const box = svg.current!.getBoundingClientRect()
    put(i, Math.atan2(((e.clientX - box.left) / box.width) * S - C, C - ((e.clientY - box.top) / box.height) * S) / RAD)
  }
  const key = (i: number) => (e: KeyboardEvent) => {
    const by = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!by) return
    e.preventDefault()
    put(i, at[i] + by * params.snap)
  }
  const tip = spot(d.mean, R * d.length), plain = spot(d.plain)
  return (
    <div className="plot">
      <svg ref={svg} viewBox={`0 0 ${S} ${S}`} role="group" aria-label={`Middle of the directions: ${num(d.mean, 0)} degrees`} style={{ maxWidth: 300, margin: '0 auto', display: 'block' }}>
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--ink-3)" strokeWidth={1.4} />
        {Array.from({ length: 36 }, (_, i) => { const [a, b] = [spot(i * 10, R - (i % 3 ? 5 : 9)), spot(i * 10)]; return <path key={i} d={`M${a}L${b}`} stroke="var(--ink-3)" strokeWidth={i % 3 ? 1 : 1.8} /> })}
        {Array.from({ length: 12 }, (_, i) => { const q = spot(i * 30, R + 18); return <text key={i} x={q[0]} y={q[1] + 4} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={i % 3 ? 500 : 800}>{i * 30}°</text> })}
        {at.map((v, i) => { const q = spot(v); return <path key={i} d={`M${C},${C}L${q}`} stroke="var(--ink-3)" strokeWidth={1.2} strokeDasharray="4 4" /> })}
        <path d={`M${C},${C}L${plain}`} stroke="var(--plot-2)" strokeWidth={2.4} strokeDasharray="7 5" />
        {!Number.isNaN(d.mean) && <><path d={`M${C},${C}L${tip}`} stroke="var(--plot-1)" strokeWidth={5} strokeLinecap="round" /><circle cx={tip[0]} cy={tip[1]} r={6} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={2} /></>}
        {at.map((v, i) => {
          const q = spot(v)
          return (
            <g key={i} tabIndex={0} role="slider" aria-label={`Reading ${i + 1}. Arrow keys turn it.`} aria-valuenow={v} aria-valuemin={0} aria-valuemax={360} className="board-handle" onPointerDown={drag(i)} onPointerMove={drag(i)} onKeyDown={key(i)}>
              <circle cx={q[0]} cy={q[1]} r={20} fill="transparent" />
              <circle cx={q[0]} cy={q[1]} r={8 * Math.sqrt(Math.max(0.3, Math.min(2, d.w[i])))} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} />
            </g>
          )
        })}
      </svg>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink)', borderRadius: 9, width: 8, height: 8 }} />{params.what ?? 'readings'}</span>
        <span><i style={{ background: 'var(--plot-2)' }} />middle of the numbers</span>
        <span><i style={{ background: 'var(--plot-1)' }} />middle of the arrows</span>
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={dialSolved(params, at, set)} />
        <div>
          <span>readings <b>{at.map((v) => `${num(v, 0)}°`).join(', ')}</b></span>
          <span>numbers <b>{num(d.plain, 1)}°</b></span>
          <span>arrows <b>{Number.isNaN(d.mean) ? 'none' : `${num(d.mean, 1)}°`}</b></span>
          <span>length <b>{num(d.length, 2)}</b></span>
        </div>
      </div>
    </div>
  )
}
