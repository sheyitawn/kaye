import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { spreadOf, squaresSolved, type SquaresSetup } from '../engine/numbers'
import { Goal } from './Goal'
import { num } from './Sliders'

const W = 340
const [L, R, Y] = [20, 320, 150]
const ON = 'var(--plot-1)'

/** Points on a line. Each one builds a square on its distance from the average, and the average square is the variance. */
export function Squares({ params }: { params: SquaresSetup }) {
  const { min, max } = params
  const [dots, setDots] = useState(params.dots)
  const svg = useRef<SVGSVGElement>(null)
  const { mean, variance } = spreadOf(dots)
  const solved = squaresSolved(params, dots)
  const k = (R - L) / (max - min)
  const X = (v: number) => L + (v - min) * k
  const put = (i: number, v: number) => setDots((all) => all.map((x, j) => (j === i ? Math.max(min, Math.min(max, Math.round(v))) : x)))
  const drag = (i: number) => (e: PointerEvent<SVGGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!(e.buttons & 1)) return
    const box = svg.current!.getBoundingClientRect()
    put(i, min + (((e.clientX - box.left) / box.width) * W - L) / k)
  }
  const key = (i: number) => (e: KeyboardEvent) => {
    const by = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!by) return
    e.preventDefault()
    put(i, dots[i] + by)
  }
  // Points on the same spot stand on top of each other, below the line.
  const seat = dots.map((x, i) => dots.slice(0, i).filter((y) => y === x).length)
  const side = Math.sqrt(variance) * k
  return (
    <div className="plot">
      <svg ref={svg} viewBox={`0 0 ${W} 232`} role="group" aria-label={`Points at ${dots.join(', ')}`}>
        {dots.map((x, i) => {
          const s = Math.abs(x - mean) * k
          return s > 0.5 && <rect key={i} x={Math.min(X(x), X(mean))} y={Y - s} width={s} height={s} fill={ON} fillOpacity={0.14} stroke={ON} strokeOpacity={0.6} strokeWidth={1.2} />
        })}
        {side > 0.5 && <rect x={X(mean)} y={Y - side} width={side} height={side} fill="none" stroke="var(--plot-2)" strokeWidth={2.4} strokeDasharray="6 4" />}
        <path d={`M${L - 10},${Y}H${R + 10}`} stroke="var(--ink-3)" strokeWidth={1.4} />
        <path d={`M${X(mean)},${Y + 4}l8,13h-16Z`} fill="var(--plot-2)" />
        {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((v) => (
          <text key={v} x={X(v)} y={228} textAnchor="middle" className="svg-text" fontSize={10.5}>
            {String(v).replace('-', '−')}
          </text>
        ))}
        {dots.map((x, i) => (
          <g key={i} tabIndex={0} role="slider" aria-label={`Point ${i + 1}. Arrow keys move it.`} aria-valuenow={x} aria-valuemin={min} aria-valuemax={max} className="board-handle" onPointerDown={drag(i)} onPointerMove={drag(i)} onKeyDown={key(i)}>
            <rect x={X(x) - 15} y={Y + 18 + seat[i] * 15 - 4} width={30} height={19} fill="transparent" />
            <circle cx={X(x)} cy={Y + 26 + seat[i] * 14} r={7} fill={ON} stroke="var(--surface)" strokeWidth={2} />
          </g>
        ))}
      </svg>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>
            average <b>{num(mean, 2)}</b>
          </span>
          <span>
            variance <b style={{ color: 'var(--plot-2)' }}>{num(variance, 2)}</b>
          </span>
          <span>
            SD <b>{num(Math.sqrt(variance), 2)}</b>
          </span>
        </div>
      </div>
    </div>
  )
}
