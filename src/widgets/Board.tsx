import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { useRef } from 'react'
import type { Vec } from '../engine/plane'
import { num } from './Sliders'

export const SIZE = 340
const EDGE = 8

/** Board units to picture units and back, for a board that shows −r to r both ways. */
export const mapper = (r: number) => {
  const k = (SIZE / 2 - EDGE) / r
  return { k, x: (v: number) => SIZE / 2 + v * k, y: (v: number) => SIZE / 2 - v * k }
}

export interface Handle {
  name: string
  at: Vec
  color: string
  move: (v: Vec) => void
}

/** A square piece of the plane with axes, and tips you can drag (or move with the arrow keys). */
export function Board({ r, snap, handles, children, label, half, bare }: { r: number; snap: number; handles: Handle[]; children: ReactNode; label: string; half?: boolean; /** No numbers on the axes. */ bare?: boolean }) {
  const m = mapper(r)
  const svg = useRef<SVGSVGElement>(null)
  const clip = (v: number) => Math.max(-r, Math.min(r, Math.round(v / snap) * snap)) + 0
  const drag = (h: Handle) => (e: PointerEvent<SVGGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!(e.buttons & 1)) return
    const box = svg.current!.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * SIZE
    const y = ((e.clientY - box.top) / box.height) * SIZE
    h.move([clip((x - SIZE / 2) / m.k), clip((SIZE / 2 - y) / m.k)])
  }
  const key = (h: Handle) => (e: KeyboardEvent) => {
    const by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
    if (!by) return
    e.preventDefault()
    h.move([clip(h.at[0] + by[0] * snap), clip(h.at[1] + by[1] * snap)])
  }
  const lines = Array.from({ length: 2 * Math.floor(r) + 1 }, (_, i) => i - Math.floor(r))
  const every = r > 240 ? 50 : r > 120 ? 20 : r > 60 ? 10 : r > 12 ? 5 : r > 6 ? 2 : 1
  const label2 = (r > 12 ? 10 : r > 6 ? 4 : r > 2.5 ? 2 : 1) * (half && r <= 6 ? 2 : 1)
  return (
    <svg ref={svg} viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-label={label}>
      <g stroke="var(--edge)" strokeWidth={0.7}>
        {lines
          .filter((v) => v % every === 0)
          .map((v) => (
            <path key={v} d={`M${m.x(v)},${m.y(-r)}V${m.y(r)}M${m.x(-r)},${m.y(v)}H${m.x(r)}`} />
          ))}
      </g>
      <path d={`M${m.x(0)},${m.y(-r)}V${m.y(r)}M${m.x(-r)},${m.y(0)}H${m.x(r)}`} stroke="var(--ink-3)" strokeWidth={1.4} />
      {lines
        .filter((v) => !bare && v !== 0 && Math.abs(v) < r - 0.2 && v % label2 === 0)
        .map((v) => (
          <g key={v} className="svg-text" fontSize={half ? 20 : 10}>
            <text x={m.x(v)} y={m.y(0) + (half ? 22 : 12)} textAnchor="middle">
              {num(v, Number.isInteger(v) ? 0 : 1)}
            </text>
            <text x={m.x(0) - 5} y={m.y(v) + 3.5} textAnchor="end">
              {num(v, Number.isInteger(v) ? 0 : 1)}
            </text>
          </g>
        ))}
      {children}
      {handles.map((h) => (
        <g key={h.name} tabIndex={0} role="slider" aria-label={`Tip of ${h.name}. Arrow keys move it.`} aria-valuenow={h.at[0]} aria-valuetext={`${num(h.at[0], 1)}, ${num(h.at[1], 1)}`} className="board-handle" onPointerDown={drag(h)} onPointerMove={drag(h)} onKeyDown={key(h)}>
          <circle cx={m.x(h.at[0])} cy={m.y(h.at[1])} r={half ? 46 : 24} fill="transparent" />
          <circle cx={m.x(h.at[0])} cy={m.y(h.at[1])} r={half ? 14 : 8} fill={h.color} stroke="var(--surface)" strokeWidth={2} />
        </g>
      ))}
    </svg>
  )
}

/** An arrow between two points of the board, with a name at its tip, or beside its middle. */
export function Arrow({ r, from = [0, 0], to, color, dashed, name, wide = 3, half, beside }: { r: number; from?: Vec; to: Vec; color: string; dashed?: boolean; name?: string; wide?: number; half?: boolean; beside?: boolean }) {
  const m = mapper(r)
  const [x1, y1, x2, y2] = [m.x(from[0]), m.y(from[1]), m.x(to[0]), m.y(to[1])]
  const long = Math.hypot(x2 - x1, y2 - y1)
  if (long < 1) return null
  const [ux, uy] = [(x2 - x1) / long, (y2 - y1) / long]
  const head = Math.min(half ? 20 : 10, long * 0.6)
  const back = (side: number) => `${x2 - ux * head - uy * side * head * 0.5},${y2 - uy * head + ux * side * head * 0.5}`
  // The name stands off to the side the arrow points to, and stays inside the picture.
  const off = half ? 34 : 17
  const tx = Math.max(12, Math.min(SIZE - (half ? 26 : 12), beside ? (x1 + x2) / 2 - uy * 13 : x2 + ux * off - uy * 5))
  const ty = Math.max(half ? 28 : 16, Math.min(SIZE - 6, (beside ? (y1 + y2) / 2 + ux * 13 : y2 + uy * off + ux * 5) + (half ? 9 : 5)))
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2 - ux * head * 0.8} y2={y2 - uy * head * 0.8} stroke={color} strokeWidth={(dashed ? 1.8 : wide) * (half ? 2 : 1)} strokeDasharray={dashed ? '5 5' : undefined} strokeLinecap="round" />
      <path d={`M${x2},${y2}L${back(1)}L${back(-1)}Z`} fill={color} />
      {name && (
        <text x={tx} y={ty} textAnchor="middle" className="svg-text" fontSize={half ? 26 : 14} fontWeight={800} style={{ fill: color }}>
          {name}
        </text>
      )}
    </g>
  )
}

/** A pair of numbers as a lesson writes it: (3, −1.5). */
export const pair = (v: Vec, digits = 1) => `(${v.map((x) => num(x, Math.abs(x - Math.round(x)) < 1e-9 ? 0 : digits)).join(', ')})`
