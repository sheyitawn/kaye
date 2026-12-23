import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import type { P2 } from '../engine/machine'

/** A square with two measurements from 0 to 10, and points in it. Shared by the pictures of machine learning. */
export const COLORS = ['var(--plot-2)', 'var(--plot-1)', 'var(--plot-3)', 'var(--gold)', 'var(--violet)', 'var(--ink-3)', 'var(--blue)', 'var(--red)']
const W = 340, L = 20, T = 6, S = W - L - T
export const H = S + T + 20
export const X = (v: number) => L + (v / 10) * S
export const Y = (v: number) => T + S - (v / 10) * S

export function Square({ axes, label, children }: { axes?: [string, string]; label: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={label}>
      <rect x={L} y={T} width={S} height={S} fill="var(--surface-2)" stroke="var(--edge)" />
      {children}
      {axes && <><text x={L + S} y={H - 5} textAnchor="end" className="svg-text" fontSize={11}>{axes[0]} →</text><text x={0} y={0} transform={`translate(13 ${T}) rotate(-90)`} textAnchor="end" className="svg-text" fontSize={11}>{axes[1]} →</text></>}
    </svg>
  )
}

/** A dot, a triangle, a square: every class has its own shape, not only its own colour. */
export function Mark({ x, y, c, size = 4.6, hollow, dim }: { x: number; y: number; c: number; size?: number; hollow?: boolean; dim?: boolean }) {
  const [a, b] = [X(x), Y(y)], look = { fill: hollow ? 'var(--surface)' : COLORS[c], stroke: hollow ? COLORS[c] : 'var(--surface)', strokeWidth: hollow ? 1.8 : 1, opacity: dim ? 0.35 : 1 }
  if (c === 1) return <path d={`M${a},${b - 1.25 * size}L${a + 1.15 * size},${b + 0.8 * size}H${a - 1.15 * size}Z`} {...look} />
  if (c === 2) return <rect x={a - 0.88 * size} y={b - 0.88 * size} width={1.76 * size} height={1.76 * size} {...look} />
  return <circle cx={a} cy={b} r={size} {...look} />
}

/** Makes a group draggable inside a Square; the arrow keys move it, too. */
export function useDrag(at: P2, snap: number, move: (p: P2) => void) {
  const clip = (v: number) => Math.max(0, Math.min(10, Math.round(v / snap) * snap)) + 0
  const go = (e: PointerEvent<SVGGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!(e.buttons & 1)) return
    const b = e.currentTarget.ownerSVGElement!.getBoundingClientRect()
    move([clip(((((e.clientX - b.left) / b.width) * W - L) / S) * 10), clip(((T + S - ((e.clientY - b.top) / b.height) * H) / S) * 10)])
  }
  return {
    tabIndex: 0,
    role: 'slider',
    'aria-valuenow': at[0],
    'aria-valuetext': `${at[0]}, ${at[1]}`,
    className: 'board-handle',
    onPointerDown: go,
    onPointerMove: go,
    onKeyDown: (e: KeyboardEvent) => { const by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (by) { e.preventDefault(); move([clip(at[0] + by[0] * snap), clip(at[1] + by[1] * snap)]) } },
  } as const
}
