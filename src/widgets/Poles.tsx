import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { swing } from '../engine/motion'
import { play } from '../ui/sound'
import { num } from './Sliders'

export interface PolesParams {
  re?: number
  im?: number
  /** Solved when the pair lies in this box. */
  goal?: { text: string; re: [number, number]; im: [number, number] }
}

const W = 340
const H = 214
const RE: [number, number] = [-2, 1]
const IM = 6
const T = 10
const GH = 120
const px = (re: number) => 10 + ((re - RE[0]) / (RE[1] - RE[0])) * (W - 20)
const py = (im: number) => H / 2 - (im / IM) * (H / 2 - 14)

/** A pair of eigenvalues on the plane, and the motion they stand for. */
export function Poles({ params }: { params: PolesParams }) {
  const [[re, im], setAt] = useState<[number, number]>([params.re ?? -0.4, params.im ?? 3])
  const move = (a: number, b: number) => setAt([Math.round(Math.max(RE[0], Math.min(RE[1], Math.abs(a) < 0.03 ? 0 : a)) * 100) / 100, Math.round(Math.min(IM, Math.abs(b) < 0.25 ? 0 : Math.abs(b)) * 100) / 100])
  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (e.type === 'pointermove' && !(e.buttons & 1)) return
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    const box = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * W
    const y = ((e.clientY - box.top) / box.height) * H
    move(RE[0] + ((x - 10) / (W - 20)) * (RE[1] - RE[0]), ((H / 2 - y) / (H / 2 - 14)) * IM)
  }
  const key = (e: KeyboardEvent) => {
    const by = { ArrowRight: [0.05, 0], ArrowLeft: [-0.05, 0], ArrowUp: [0, 0.25], ArrowDown: [0, -0.25] }[e.key]
    if (!by) return
    e.preventDefault()
    move(re + by[0], Math.max(0, im + by[1]))
  }
  const top = re > 0 ? 4 : 1
  const gy = (v: number) => 18 + ((top - Math.max(-top, Math.min(top, v))) / (2 * top)) * (GH - 30)
  const curve = Array.from({ length: 401 }, (_, i) => (i / 400) * T)
  const what = re < 0 ? (im ? 'It swings and dies out.' : 'It dies out without swinging.') : re > 0 ? (im ? 'It swings wider and wider.' : 'It runs away.') : im ? 'It swings for ever.' : 'It stays where it is.'
  const goal = params.goal
  const solved = !!goal && re >= goal.re[0] && re <= goal.re[1] && im >= goal.im[0] && im <= goal.im[1]
  const won = useRef(false)
  useEffect(() => {
    if (solved && !won.current) {
      won.current = true
      play('correct')
    }
  }, [solved])
  const mark = (b: number) => <path d={`M${px(re) - 6},${py(b) - 6}l12,12m0,-12l-12,12`} stroke="var(--plot-1)" strokeWidth={3.4} strokeLinecap="round" />
  return (
    <div className="plot poles">
      <svg viewBox={`0 0 ${W} ${H}`} role="slider" tabIndex={0} aria-label="Eigenvalue pair. Arrow keys move it." aria-valuenow={re} aria-valuetext={`Real part ${num(re)}, imaginary part ${num(im)}. ${what}`} onPointerDown={drag} onPointerMove={drag} onKeyDown={key} style={{ touchAction: 'none', cursor: 'grab' }}>
        <rect x={10} y={8} width={px(0) - 10} height={H - 16} fill="var(--plot-2)" fillOpacity={0.12} />
        <rect x={px(0)} y={8} width={W - 10 - px(0)} height={H - 16} fill="var(--plot-1)" fillOpacity={0.12} />
        <line x1={10} x2={W - 10} y1={H / 2} y2={H / 2} stroke="var(--edge)" />
        <line x1={px(0)} x2={px(0)} y1={8} y2={H - 8} stroke="var(--ink-3)" strokeWidth={1.5} />
        {[-2, -1, 1].map((v) => (
          <text key={v} x={px(v) + (v < -1 ? 4 : v > 0 ? -4 : 0)} y={H / 2 + 13} textAnchor={v < -1 ? 'start' : v > 0 ? 'end' : 'middle'} className="svg-text" fontSize={10}>
            {num(v, 0)}
          </text>
        ))}
        {[-4, -2, 2, 4].map((v) => (
          <text key={v} x={px(0) + 4} y={py(v) + 3.5} className="svg-text" fontSize={10}>
            {num(v, 0)}
          </text>
        ))}
        <text x={16} y={22} className="svg-text" fontSize={12} fontWeight={700}>
          dies out
        </text>
        <text x={W - 16} y={22} textAnchor="end" className="svg-text" fontSize={12} fontWeight={700}>
          grows
        </text>
        {goal && !solved && (
          <text x={16} y={H - 16} className="svg-text" fontSize={11}>
            drag the crosses
          </text>
        )}
        {mark(im)}
        {im > 0 && mark(-im)}
      </svg>
      <svg viewBox={`0 0 ${W} ${GH}`} aria-hidden="true">
        <text x={2} y={11} className="svg-text" fontSize={11}>
          The motion
        </text>
        <line x1={10} x2={W - 10} y1={gy(0)} y2={gy(0)} stroke="var(--edge)" />
        <path d={curve.map((t, i) => `${i ? 'L' : 'M'}${(10 + (t / T) * (W - 20)).toFixed(1)},${gy(swing(re, im, t)).toFixed(1)}`).join('')} fill="none" stroke="var(--plot-1)" strokeWidth={2.2} strokeLinejoin="round" />
        <text x={W - 10} y={GH - 1} textAnchor="end" className="svg-text" fontSize={10}>
          {T} s
        </text>
      </svg>
      <div className="plot-read" aria-live="polite">
        <div>
          <span className="hull-verdict">{goal ? (solved ? `That’s it. ${what}` : goal.text) : what}</span>
        </div>
        <div>
          <span>
            <b>{num(re)}</b> real part
          </span>
          <span>
            <b>{im ? `±${num(im)}` : '0'}</b> imaginary part
          </span>
        </div>
        <div>
          {re !== 0 && (
            <span>
              {re < 0 ? 'halves' : 'doubles'} every <b>{num(Math.LN2 / Math.abs(re), 1)} s</b>
            </span>
          )}
          {im > 0 && (
            <span>
              one swing in <b>{num((2 * Math.PI) / im, 1)} s</b>
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
