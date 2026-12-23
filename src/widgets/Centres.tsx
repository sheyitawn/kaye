import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { averageOf, centresSolved, costOf, medianOf, type CentresSetup } from '../engine/curves'
import { Goal } from './Goal'
import { Graph, tidy, trace } from './Graph'
import { num } from './Sliders'

export type CentresParams = CentresSetup & { what: string }

const W = 340
const [L, R, Y] = [34, 330, 46]
const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']

/** Points on a line with their average and their middle one. Or: one guess for all of them, and what it costs. */
export function Centres({ params }: { params: CentresParams }) {
  const { min, max, snap = 1, cost } = params
  const [dots, setDots] = useState(params.dots)
  const [guess, setGuess] = useState(params.guess ?? min)
  const svg = useRef<SVGSVGElement>(null)
  const [mean, median] = [averageOf(dots), medianOf(dots)]
  const solved = centresSolved(params, dots, cost ? guess : undefined)
  const X = (v: number) => L + ((v - min) / (max - min)) * (R - L)
  const put = (i: number, v: number) => setDots((all) => all.map((x, j) => (j === i ? Math.max(min, Math.min(max, min + Math.round((v - min) / snap) * snap)) : x)))
  const drag = (i: number) => (e: PointerEvent<SVGGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!(e.buttons & 1)) return
    const box = svg.current!.getBoundingClientRect()
    put(i, min + ((((e.clientX - box.left) / box.width) * W - L) / (R - L)) * (max - min))
  }
  const key = (i: number) => (e: KeyboardEvent) => {
    const by = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!by) return
    e.preventDefault()
    put(i, dots[i] + by * snap)
  }
  const seat = dots.map((x, i) => dots.slice(0, i).filter((y) => y === x).length)
  const step = [1, 2, 5, 10, 20, 50].find((s) => (max - min) / s <= 11) ?? 100
  const marks = Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, i) => min + i * step)
  const roof = cost ? Math.max(costOf(dots, min, cost), costOf(dots, max, cost)) : 1
  return (
    <div className="plot">
      {cost && (
        <Graph x={[min, max]} y={[0, roof * 1.05]} h={176} yLabel={cost === 'squares' ? 'average squared miss' : 'average distance'} label="What each guess costs" handle={{ name: 'Your guess', at: [guess, costOf(dots, guess, cost)], color: ON, snap, move: setGuess }}>
          {(g) => <path d={g.path(trace((c) => costOf(dots, c, cost), min, max, 240))} stroke={ON} strokeWidth={2.4} fill="none" />}
        </Graph>
      )}
      <svg ref={svg} viewBox={`0 0 ${W} ${cost ? 92 : 122}`} role="group" aria-label={`Points at ${dots.join(', ')}`}>
        {cost ? (
          dots.map((x, i) => <path key={i} d={`M${X(x)},${Y - 8 - i * 4}H${X(guess)}`} stroke={ON} strokeWidth={2.4} strokeLinecap="round" opacity={0.55} />)
        ) : (
          <g>
            <path d={`M${X(median)},${Y - 2}l7,-12h-14Z`} fill={DOT} />
            <text x={Math.max(L + 14, Math.min(R - 14, X(median)))} y={Y - 19} textAnchor="middle" className="svg-text halo" fontSize={11} fontWeight={800} style={{ fill: DOT }}>
              median
            </text>
          </g>
        )}
        <path d={`M${L - 8},${Y}H${R + 8}`} stroke="var(--ink-3)" strokeWidth={1.4} />
        {marks.map((v) => (
          <text key={v} x={X(v)} y={Y + 16} textAnchor="middle" className="svg-text" fontSize={10.5}>
            {String(v).replace('-', '−')}
          </text>
        ))}
        {!cost && (
          <g>
            <path d={`M${X(mean)},${Y + 22}l7,12h-14Z`} fill="var(--ink)" />
            <text x={Math.max(L + 14, Math.min(R - 14, X(mean)))} y={Y + 47} textAnchor="middle" className="svg-text halo" fontSize={11} fontWeight={800} style={{ fill: 'var(--ink)' }}>
              average
            </text>
          </g>
        )}
        {dots.map((x, i) =>
          cost ? (
            <circle key={i} cx={X(x)} cy={Y} r={5.5} fill="var(--ink-2)" stroke="var(--surface)" strokeWidth={1.5} />
          ) : (
            <g key={i} tabIndex={0} role="slider" aria-label={`Point ${i + 1}. Arrow keys move it.`} aria-valuenow={x} aria-valuemin={min} aria-valuemax={max} className="board-handle" onPointerDown={drag(i)} onPointerMove={drag(i)} onKeyDown={key(i)}>
              <rect x={X(x) - 15} y={Y + 50 + seat[i] * 14} width={30} height={17} fill="transparent" />
              <circle cx={X(x)} cy={Y + 58 + seat[i] * 13} r={7} fill={ON} stroke="var(--surface)" strokeWidth={2} />
            </g>
          ),
        )}
      </svg>
      <p className="small center muted" style={{ margin: '0 0 6px' }}>
        {params.what}
      </p>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          {cost ? (
            <>
              <span>
                guess <b style={{ color: ON }}>{tidy(guess, 1)}</b>
              </span>
              <span>
                {cost === 'squares' ? 'average squared miss' : 'average distance'} <b>{num(costOf(dots, guess, cost), 2)}</b>
              </span>
            </>
          ) : (
            <>
              <span>
                average <b>{tidy(mean)}</b>
              </span>
              <span>
                median <b style={{ color: DOT }}>{tidy(median)}</b>
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
