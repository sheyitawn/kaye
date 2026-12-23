import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { stampAt, stampSolved, type StampSetup } from '../engine/where'
import { Goal } from './Goal'
import { num } from './Sliders'

export type StampParams = StampSetup

/** A small map drawn from the last sweeps, laid on the big one. */
export function Stamp({ params }: { params: StampParams }) {
  const { chart, piece, start } = params, [w, h] = [chart[0].length, chart.length], [a, b] = [piece[0].length, piece.length]
  const [at, setAt] = useState(start), svg = useRef<SVGSVGElement>(null), c = 340 / w, s = stampAt(params, at)
  const put = (x: number, y: number) => setAt([Math.max(0, Math.min(w - a, x)), Math.max(0, Math.min(h - b, y))])
  const drag = (e: PointerEvent<SVGGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!(e.buttons & 1)) return
    const box = svg.current!.getBoundingClientRect()
    put(Math.round(((e.clientX - box.left) / box.width) * w - a / 2), Math.round(((e.clientY - box.top) / box.height) * h - b / 2))
  }
  const key = (e: KeyboardEvent) => {
    const by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!by) return
    e.preventDefault()
    put(at[0] + by[0], at[1] + by[1])
  }
  return (
    <div className="plot">
      <svg ref={svg} viewBox={`0 0 340 ${h * c}`} role="group" aria-label={`The small map lies ${at[0]} to the right and ${at[1]} down; ${s.clash} squares clash`}>
        {chart.flatMap((row, y) => [...row].map((q, x) => <rect key={`${x} ${y}`} x={x * c + 0.4} y={y * c + 0.4} width={c - 0.8} height={c - 0.8} fill={q === '#' ? 'var(--ink-3)' : 'var(--plot-2)'} fillOpacity={q === '#' ? 0.75 : q === '.' ? 0.12 : 0} stroke={q === '#' || q === '.' ? 'none' : 'var(--line)'} />))}
        <g tabIndex={0} role="slider" aria-label="The small map. Arrow keys move it." aria-valuenow={at[0]} aria-valuetext={`${at[0]}, ${at[1]}`} className="board-handle" onPointerDown={drag} onPointerMove={drag} onKeyDown={key} transform={`translate(${at[0] * c} ${at[1] * c})`}>
          <rect width={a * c} height={b * c} fill="var(--plot-1)" fillOpacity={0.1} stroke="var(--plot-1)" strokeWidth={2.4} rx={2} />
          {s.cells.map((q) => {
            const [x, y] = [q.i * c, q.j * c], clash = q.b !== null && q.a !== q.b
            return (
              <g key={`${q.i} ${q.j}`}>
                {q.a === 1 && <rect x={x + 3} y={y + 3} width={c - 6} height={c - 6} rx={2} fill="var(--plot-1)" />}
                {clash && <path d={`M${x + 5},${y + 5}l${c - 10},${c - 10}m0,${10 - c}l${10 - c},${c - 10}`} stroke={q.a === 1 ? 'var(--surface)' : 'var(--plot-3)'} strokeWidth={2.4} strokeLinecap="round" />}
              </g>
            )
          })}
        </g>
      </svg>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink-3)' }} />land on the chart</span>
        <span><i style={{ background: 'var(--plot-1)' }} />land in the small map</span>
        <span>× they disagree</span>
      </div>
      <div className="row center" style={{ gap: 8 }}>
        {([['←', 'left', -1, 0], ['↑', 'up', 0, -1], ['↓', 'down', 0, 1], ['→', 'right', 1, 0]] as const).map(([t, name, x, y]) => <button key={name} type="button" className="btn small ghost" aria-label={`Move ${name}`} onClick={() => put(at[0] + x, at[1] + y)}>{t}</button>)}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={stampSolved(params, at)} />
        <div>
          <span>fit <b>{num(s.fit, 2)}</b></span>
          <span>squares that disagree <b>{s.clash}</b></span>
          <span>land on land <b>{num(s.land, 0)}%</b></span>
        </div>
      </div>
    </div>
  )
}
