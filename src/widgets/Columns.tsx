import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { columnsSolved, columnsStart, costOfGuesses, lifted, split, type ColumnsSetup } from '../engine/pairs'
import { ticks } from '../engine/plotModels'
import { Goal } from './Goal'
import { num } from './Sliders'

export type ColumnsParams = ColumnsSetup & { what: string }
const [W, H] = [340, 244]
const [L, R, T, B] = [36, 334, 18, 214]
const [ON, DOT, THIRD] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']
const average = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length

/** Values sorted into groups. Drag one guess per group, or lift whole groups and watch the spread split in two. */
export function Columns({ params }: { params: ColumnsParams }) {
  const { groups, range, snap, mode } = params
  const svg = useRef<SVGSVGElement>(null)
  const [at, setAt] = useState(() => columnsStart(params))
  const dots = mode === 'guess' ? groups.map((g) => g.dots) : lifted(params, at)
  const s = split(dots)
  const Y = (v: number) => B - ((v - range[0]) / (range[1] - range[0])) * (B - T)
  const wide = (R - L) / groups.length
  const mid = (i: number) => L + wide * (i + 0.5)
  const digits = snap < 0.1 ? 2 : snap < 1 ? 1 : 0
  const bar = (i: number) => (mode === 'guess' ? at[i] : average(dots[i]))
  const put = (i: number, v: number) => {
    const g = groups[i].dots
    const [lo, hi] = mode === 'guess' ? range : [range[0] - Math.min(...g), range[1] - Math.max(...g)]
    const w = Math.round(v / snap) * snap
    setAt(at.map((x, j) => (j === i ? (w < lo - 1e-9 ? Math.ceil(lo / snap - 1e-9) * snap : w > hi + 1e-9 ? Math.floor(hi / snap + 1e-9) * snap : w) + 0 : x)))
  }
  const drag = (i: number) => (e: PointerEvent<SVGGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!(e.buttons & 1)) return
    const box = svg.current!.getBoundingClientRect()
    const v = range[0] + ((B - ((e.clientY - box.top) / box.height) * H) / (B - T)) * (range[1] - range[0])
    put(i, mode === 'guess' ? v : v - average(groups[i].dots))
  }
  const key = (i: number) => (e: KeyboardEvent) => {
    const by = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -1 : 0
    if (!by) return
    e.preventDefault()
    put(i, at[i] + by * snap)
  }
  return (
    <div className="plot">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`${params.what} in ${groups.length} groups`}>
        {ticks(range[0], range[1], 5).map((v) => (
          <g key={v}>
            <line x1={L} x2={R} y1={Y(v)} y2={Y(v)} stroke="var(--line)" strokeWidth={1} />
            <text x={L - 6} y={Y(v) + 3.5} textAnchor="end" className="svg-text" fontSize={10}>
              {String(v).replace('-', '−')}
            </text>
          </g>
        ))}
        <text x={2} y={10} className="svg-text" fontSize={11}>
          {params.what}
        </text>
        {mode === 'split' && <path d={`M${L},${Y(s.mean)}H${R}`} stroke={DOT} strokeWidth={2} strokeDasharray="6 4" />}
        {groups.map((g, i) => (
          <g key={g.name}>
            <text x={mid(i)} y={H - 12} textAnchor="middle" className="svg-text" fontSize={11}>
              {g.name}
            </text>
            {mode === 'split' && <path d={`M${mid(i) + wide * 0.3},${Y(s.mean)}V${Y(average(dots[i]))}`} stroke={DOT} strokeWidth={3} />}
            {dots[i].map((v, j) => {
              const x = mid(i) + (((j * 7) % dots[i].length) / Math.max(1, dots[i].length - 1) - 0.5) * wide * 0.4
              return (
                <g key={j}>
                  <path d={`M${x},${Y(v)}V${Y(bar(i))}`} stroke={ON} strokeWidth={1.4} strokeOpacity={0.45} />
                  <circle cx={x} cy={Y(v)} r={4} fill={ON} stroke="var(--surface)" strokeWidth={1.2} />
                </g>
              )
            })}
            <g tabIndex={0} role="slider" aria-label={`${mode === 'guess' ? 'Guess for' : 'Lift'} ${g.name}. Arrow keys move it.`} aria-valuenow={bar(i)} aria-valuetext={num(bar(i), digits)} className="board-handle" onPointerDown={drag(i)} onPointerMove={drag(i)} onKeyDown={key(i)}>
              <rect x={mid(i) - wide * 0.44} y={Y(bar(i)) - 20} width={wide * 0.88} height={40} fill="transparent" />
              <path d={`M${mid(i) - wide * 0.36},${Y(bar(i))}H${mid(i) + wide * 0.36}`} stroke={THIRD} strokeWidth={5} strokeLinecap="round" />
            </g>
          </g>
        ))}
      </svg>
      {mode === 'split' && (
        <div className="plot-legend">
          <span>
            <i style={{ background: ON }} />
            inside the groups
          </span>
          <span>
            <i style={{ background: DOT }} />
            between the groups
          </span>
        </div>
      )}
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={columnsSolved(params, at)} />
        {mode === 'guess' ? (
          <div>
            <span>
              average squared miss <b style={{ color: ON }}>{num(costOfGuesses(dots, at), 2)}</b>
            </span>
            <span>
              guesses <b style={{ color: THIRD }}>{at.map((v) => num(v, digits)).join(', ')}</b>
            </span>
          </div>
        ) : (
          <>
            <div>
              <span>
                inside <b style={{ color: ON }}>{num(s.inside, 2)}</b>
              </span>
              <span>
                + between <b style={{ color: DOT }}>{num(s.between, 2)}</b>
              </span>
              <span>
                = variance of all <b>{num(s.total, 2)}</b>
              </span>
            </div>
            <div>
              <span>
                share explained by the group <b style={{ color: DOT }}>{num(100 * s.share, 0)}%</b>
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
