import { useRef, type KeyboardEvent, type PointerEvent } from 'react'

const W = 340
const ON = 'var(--plot-1)'

/** Two handles under a graph that mark a piece of its x-axis. With `one`, only the right one: the piece goes on to the left. */
export function Span({ ends: [a, b], from, to, snap, one, move }: { ends: [number, number]; from: number; to: number; snap: number; one?: boolean; move: (e: [number, number]) => void }) {
  const svg = useRef<SVGSVGElement>(null)
  // The same margins as Graph.
  const [L, R] = [34, 330]
  const X = (v: number) => L + ((v - from) / (to - from)) * (R - L)
  const put = (which: number, v: number) => {
    const x = Math.max(from, Math.min(to, from + Math.round((v - from) / snap) * snap))
    move(which ? [one ? a : Math.min(a, x), x] : [x, Math.max(b, x)])
  }
  const drag = (which: number) => (e: PointerEvent<SVGGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!(e.buttons & 1)) return
    const box = svg.current!.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * W + (which ? -6 : 6)
    put(which, from + ((px - L) / (R - L)) * (to - from))
  }
  const key = (which: number) => (e: KeyboardEvent) => {
    const by = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!by) return
    e.preventDefault()
    put(which, (which ? b : a) + by * snap)
  }
  return (
    <svg ref={svg} viewBox={`0 0 ${W} 34`} role="group" aria-label="The piece you mark" style={{ marginTop: -4 }}>
      <path d={`M${one ? L - 6 : X(a)},9H${X(b)}`} stroke={ON} strokeWidth={4} strokeLinecap="round" />
      {(one ? [1] : [0, 1]).map((which) => {
        const x = X(which ? b : a)
        return (
          <g key={which} tabIndex={0} role="slider" aria-label={which ? 'right end' : 'left end'} aria-valuenow={which ? b : a} aria-valuemin={from} aria-valuemax={to} className="board-handle" onPointerDown={drag(which)} onPointerMove={drag(which)} onKeyDown={key(which)}>
            <rect x={which ? x - 6 : x - 26} y={0} width={32} height={34} fill="transparent" />
            <path d={`M${x},2V16`} stroke={ON} strokeWidth={3} strokeLinecap="round" />
            <circle cx={x + (which ? 6 : -6)} cy={22} r={8.5} fill={ON} stroke="var(--surface)" strokeWidth={2} />
          </g>
        )
      })}
    </svg>
  )
}
