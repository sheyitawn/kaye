import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { balanceSolved, meanOf, tips, weights, type BalanceSetup } from '../engine/numbers'
import { Goal } from './Goal'
import { tidy } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type BalanceParams = Omit<BalanceSetup, 'sliders'> & { sliders?: Slider[]; what: string }

const W = 340
const ON = 'var(--plot-1)'
/** Room at the sides, so that a heavy box at the end stays in the picture when the plank tilts. */
const [L, R, Y] = [46, 294, 104]

/** Weights on a plank. Push the support to where it stays level: that's the average. */
export function Balance({ params }: { params: BalanceParams }) {
  const { from, to, snap } = params
  const sliders = params.sliders ?? []
  const [set, setSet] = useState(() => startValues(sliders))
  const [at, setAt] = useState(params.start)
  const svg = useRef<SVGSVGElement>(null)
  const d = weights(params, set)
  const solved = balanceSolved(params, set, at)
  const tip = tips(d, at)
  const level = Math.abs(tip) <= snap / 2 - 1e-9
  const X = (v: number) => L + ((v - from) / (to - from)) * (R - L)
  const turn = level ? 0 : Math.max(-7, Math.min(7, (tip / (to - from)) * 60 + Math.sign(tip) * 1.2))
  const put = (v: number) => setAt(Math.max(from, Math.min(to, Math.round(v / snap) * snap)))
  const drag = (e: PointerEvent<SVGGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!(e.buttons & 1)) return
    const box = svg.current!.getBoundingClientRect()
    put(from + ((((e.clientX - box.left) / box.width) * W - L) / (R - L)) * (to - from))
  }
  const key = (e: KeyboardEvent) => {
    const by = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!by) return
    e.preventDefault()
    put(at + by * snap)
  }
  const marks = Array.from({ length: Math.floor(to - from) + 1 }, (_, i) => from + i).filter((v) => to - from <= 12 || v % 5 === 0)
  return (
    <div className="plot">
      <svg ref={svg} viewBox={`0 0 ${W} 176`} role="group" aria-label={`Weights on a plank at ${d.at.join(', ')}`}>
        <g transform={`rotate(${turn} ${X(at)} ${Y})`} style={{ transition: 'transform 0.25s' }}>
          <path d={`M${L - 12},${Y - 3}H${R + 12}`} stroke="var(--ink-3)" strokeWidth={6} strokeLinecap="round" />
          {d.at.map((v, i) => {
            const side = 14 + 62 * Math.sqrt(d.p[i])
            return (
              d.p[i] > 0 && (
                <g key={i}>
                  <rect x={X(v) - side / 2} y={Y - 6 - side} width={side} height={side} rx={5} fill={ON} fillOpacity={0.55} stroke={ON} strokeWidth={1.5} />
                  <text x={X(v)} y={Y - 6 - side / 2 + 4} textAnchor="middle" className="svg-text" fontSize={Math.min(12, side / 2.3)} fontWeight={800} style={{ fill: 'var(--ink)' }}>
                    {tidy(d.p[i])}
                  </text>
                </g>
              )
            )
          })}
        </g>
        {marks.map((v) => (
          <text key={v} x={X(v)} y={170} textAnchor="middle" className="svg-text" fontSize={11}>
            {String(v).replace('-', '−')}
          </text>
        ))}
        <g tabIndex={0} role="slider" aria-label="The support. Arrow keys move it." aria-valuenow={at} aria-valuetext={tidy(at)} className="board-handle" onPointerDown={drag} onPointerMove={drag} onKeyDown={key}>
          <rect x={X(at) - 26} y={Y - 2} width={52} height={58} fill="transparent" />
          <path d={`M${X(at)},${Y + 1}l19,34h-38Z`} fill={level ? 'var(--good)' : 'var(--plot-2)'} stroke="var(--surface)" strokeWidth={2} strokeLinejoin="round" />
        </g>
      </svg>
      <Sliders sliders={sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>
            support at <b>{tidy(at)}</b>
          </span>
          <span>{level ? 'level' : tip > 0 ? 'tips to the right' : 'tips to the left'}</span>
          {solved && (
            <span>
              {params.what}: <b style={{ color: ON }}>{num(meanOf(d), 2)}</b>
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
