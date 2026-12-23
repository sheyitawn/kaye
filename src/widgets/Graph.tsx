import { useId, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { ticks, type Pt } from '../engine/plotModels'
import type { Vec } from '../engine/plane'
import { num } from './Sliders'

const W = 340
const FLAT = { l: 34, r: 10, t: 20, b: 22 }
/** Same scale on both axes, for maps: a circle stays a circle. */
const SQUARE = { l: 58, r: 46, t: 20, b: 36 }
export const SQUARE_H = W - SQUARE.l - SQUARE.r + SQUARE.t + SQUARE.b

export interface Frame {
  x: (v: number) => number
  y: (v: number) => number
  /** Points as a path, in picture units. */
  path: (pts: Pt[]) => string
}

/** A piece of the plane with its own scale on each axis, and at most one point that slides along x. `whole`: only whole numbers along the bottom. `square`: as wide as high. */
export function Graph({ x, y, square, h = square ? SQUARE_H : 230, whole, xLabel, yLabel, label, handle, children }: { x: [number, number]; y: [number, number]; square?: boolean; h?: number; whole?: boolean; xLabel?: string; yLabel?: string; label: string; handle?: { name: string; at: Vec; color: string; snap: number; move: (x: number) => void }; children: (f: Frame) => ReactNode }) {
  const svg = useRef<SVGSVGElement>(null)
  const clip = useId()
  const PAD = square ? SQUARE : FLAT
  const X = (v: number) => PAD.l + ((v - x[0]) / (x[1] - x[0])) * (W - PAD.l - PAD.r)
  const Y = (v: number) => PAD.t + ((y[1] - v) / (y[1] - y[0])) * (h - PAD.t - PAD.b)
  const far = 4 * h
  const path = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Math.max(-far, Math.min(far, Y(p[1]))).toFixed(1)}`).join('')
  const set = (v: number) => handle!.move(Math.max(x[0], Math.min(x[1], Math.round(v / handle!.snap) * handle!.snap)) + 0)
  const drag = (e: PointerEvent<SVGGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!(e.buttons & 1)) return
    const box = svg.current!.getBoundingClientRect()
    set(x[0] + ((((e.clientX - box.left) / box.width) * W - PAD.l) / (W - PAD.l - PAD.r)) * (x[1] - x[0]))
  }
  const key = (e: KeyboardEvent) => {
    const by = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!by) return
    e.preventDefault()
    set(handle!.at[0] + by * handle!.snap)
  }
  const base = Math.max(y[0], Math.min(y[1], 0))
  return (
    <svg ref={svg} viewBox={`0 0 ${W} ${h}`} role="group" aria-label={label}>
      <clipPath id={clip}>
        <rect x={PAD.l - 7} y={PAD.t - 6} width={W - PAD.l - PAD.r + 14} height={h - PAD.t - PAD.b + 12} />
      </clipPath>
      {ticks(y[0], y[1], h > 180 ? 5 : 3).map((v) => (
        <g key={v}>
          <line x1={PAD.l} x2={W - PAD.r} y1={Y(v)} y2={Y(v)} stroke="var(--line)" strokeWidth={1} />
          <text x={PAD.l - 6} y={Y(v) + 3.5} textAnchor="end" className="svg-text" fontSize={10}>
            {String(v).replace('-', '−')}
          </text>
        </g>
      ))}
      <path d={`M${PAD.l},${Y(base)}H${W - PAD.r}${x[0] < 0 && x[1] > 0 ? `M${X(0)},${PAD.t}V${h - PAD.b}` : ''}`} stroke="var(--ink-3)" strokeWidth={1.2} />
      {ticks(x[0], x[1], 6).filter((v) => !whole || Number.isInteger(v)).map((v) => (
        <text key={v} x={X(v)} y={h - PAD.b + 14} textAnchor={v === x[1] && !square ? 'end' : 'middle'} className="svg-text" fontSize={10}>
          {String(v).replace('-', '−')}
        </text>
      ))}
      {yLabel && (
        <text x={PAD.l - 32} y={11} className="svg-text" fontSize={11}>
          {yLabel}
        </text>
      )}
      {xLabel && (
        <text x={W - PAD.r} y={square ? h - 4 : h - PAD.b - 5} textAnchor="end" className="svg-text halo" fontSize={11}>
          {xLabel}
        </text>
      )}
      <g clipPath={`url(#${clip})`}>{children({ x: X, y: Y, path })}</g>
      {handle && (
        <g tabIndex={0} role="slider" aria-label={`${handle.name}. Arrow keys move it.`} aria-valuenow={handle.at[0]} aria-valuetext={num(handle.at[0])} className="board-handle" onPointerDown={drag} onPointerMove={drag} onKeyDown={key}>
          <circle cx={X(handle.at[0])} cy={Math.max(PAD.t - 6, Math.min(h - PAD.b + 6, Y(handle.at[1])))} r={26} fill="transparent" />
          <circle cx={X(handle.at[0])} cy={Math.max(PAD.t - 6, Math.min(h - PAD.b + 6, Y(handle.at[1])))} r={8} fill={handle.color} stroke="var(--surface)" strokeWidth={2} />
        </g>
      )}
    </svg>
  )
}

/** Points of a function, close enough for a smooth curve. */
export const trace = (f: (x: number) => number, from: number, to: number, n = 160): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const x = from + ((to - from) * i) / n; return [x, f(x)] }).filter((p) => Number.isFinite(p[1]))
/** A number without needless zeros. */
export const tidy = (v: number, digits = 2) => num(v, Math.abs(v - Math.round(v)) < 1e-6 ? 0 : digits)
