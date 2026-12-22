import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { curve, fitAt, fitSolved, median, type FitSetup } from '../engine/nearest'
import type { Vec } from '../engine/plane'
import { num, Sliders, startValues } from './Sliders'
import { useWon } from './useWon'

export interface FitParams extends FitSetup {
  /** From, to on the first axis; from, to on the second. */
  view: [number, number, number, number]
  x: string
  y: string
  /** The curve with c0, c1, c2 in it: "depth = c0 + c1·t". */
  formula: string
  /** Points move up and down. */
  drag?: boolean
  /** Draw each error as a square. */
  squares?: boolean
  /** Draw the middle value as well (for a level line). */
  median?: boolean
  /** Say how far the errors are from right angles: one line for each column. */
  along?: string[]
  digits?: number
}

const W = 340
const H = 232
const L = 34
const B = 200

/** Points and a curve. Find the curve that comes nearest, or pull a point and watch the curve follow. */
export function Fit({ params }: { params: FitParams }) {
  const { view, shapes } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [points, setPoints] = useState<Vec[]>(params.points)
  const [show, setShow] = useState(false)
  const svg = useRef<SVGSVGElement>(null)
  const f = fitAt(params, set, points)
  const solved = fitSolved(params, set, points)
  useWon(solved)
  const [x0, x1, y0, y1] = view
  const X = (t: number) => L + ((t - x0) / (x1 - x0)) * (W - L - 8)
  const Y = (v: number) => B - ((v - y0) / (y1 - y0)) * (B - 10)
  const line = (c: number[]) => Array.from({ length: 61 }, (_, i) => x0 + ((x1 - x0) * i) / 60).map((t, i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)},${Y(curve(shapes, c, t)).toFixed(1)}`).join('')
  const step = (y1 - y0) / 40
  const put = (i: number, v: number) => setPoints(points.map((p, k) => (k === i ? [p[0], Math.max(y0, Math.min(y1, Math.round(v / step) * step))] : p)))
  const drag = (i: number) => (e: PointerEvent<SVGGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!(e.buttons & 1)) return
    const box = svg.current!.getBoundingClientRect()
    put(i, y0 + ((B - ((e.clientY - box.top) / box.height) * H) / (B - 10)) * (y1 - y0))
  }
  const key = (i: number) => (e: KeyboardEvent) => {
    const by = { ArrowUp: 1, ArrowDown: -1 }[e.key]
    if (!by) return
    e.preventDefault()
    put(i, points[i][1] + by * step)
  }
  const ticks = (a: number, b: number) => {
    const raw = (b - a) / 4
    const p = 10 ** Math.floor(Math.log10(raw))
    const gap = [1, 2, 2.5, 5, 10].map((k) => k * p).find((g) => g >= raw)!
    return Array.from({ length: Math.floor((b - a) / gap + 1e-9) + 1 }, (_, i) => Math.ceil(a / gap - 1e-9) * gap + i * gap).filter((v) => v <= b + 1e-9)
  }
  const plain = (v: number) => num(v, [0, 1, 2].find((d) => Math.abs(v * 10 ** d - Math.round(v * 10 ** d)) < 1e-6) ?? 2)
  const d = params.digits ?? 1
  const said = params.formula.replace(/c(\d)/g, (_, j) => num(f.now[j], d)).replace(/\+ −/g, '− ')
  const most = Math.max(...(params.trust ?? [1]))
  return (
    <div className="plot fit">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`${points.length} points and a curve. ${params.y} against ${params.x}.`}>
        <defs>
          <clipPath id="fit-clip">
            <rect x={L} y={4} width={W - L - 4} height={B - 4} />
          </clipPath>
        </defs>
        {ticks(y0, y1).map((v) => (
          <g key={`y${v}`}>
            <line x1={L} x2={W - 8} y1={Y(v)} y2={Y(v)} stroke="var(--edge)" strokeWidth={0.8} />
            <text x={L - 5} y={Y(v) + 4} textAnchor="end" className="svg-text" fontSize={11}>
              {plain(v)}
            </text>
          </g>
        ))}
        {ticks(x0, x1).map((v) => (
          <text key={`x${v}`} x={X(v)} y={B + 15} textAnchor="middle" className="svg-text" fontSize={11}>
            {plain(v)}
          </text>
        ))}
        <path d={`M${L},6V${B}H${W - 8}`} fill="none" stroke="var(--ink-3)" strokeWidth={1.2} />
        <text x={(L + W) / 2} y={H - 3} textAnchor="middle" className="svg-text" fontSize={12}>
          {params.x}
        </text>
        <g clipPath="url(#fit-clip)">
          {points.map(([t, v], i) => {
            const [a, b] = [Y(v), Y(v - f.errors[i])]
            const long = Math.abs(a - b)
            // The square leans to the side with more room.
            const left = X(t) + long > W - 8
            return params.squares ? <rect key={`s${i}`} x={left ? X(t) - long : X(t)} y={Math.min(a, b)} width={long} height={long} fill="var(--plot-2)" fillOpacity={0.2} stroke="var(--plot-2)" strokeOpacity={0.7} /> : <line key={`s${i}`} x1={X(t)} x2={X(t)} y1={a} y2={b} stroke="var(--plot-2)" strokeWidth={2.4} />
          })}
          {params.median && <path d={line([median(points.map((p) => p[1]))])} fill="none" stroke="var(--ink-2)" strokeWidth={2} strokeDasharray="6 5" />}
          {show && !solved && <path d={line(f.best)} fill="none" stroke="var(--ink-2)" strokeWidth={2} strokeDasharray="6 5" />}
          <path d={line(f.now)} fill="none" stroke="var(--plot-1)" strokeWidth={3} strokeLinecap="round" />
        </g>
        {points.map(([t, v], i) => {
          const size = params.trust ? 4 + 6 * Math.sqrt(params.trust[i] / most) : 7
          const dot = <circle cx={X(t)} cy={Y(v)} r={size} fill="var(--plot-3)" stroke="var(--surface)" strokeWidth={2} />
          return params.drag ? (
            <g key={i} tabIndex={0} role="slider" className="board-handle" aria-label={`Point ${i + 1}. Up and down keys move it.`} aria-valuenow={v} aria-valuetext={plain(v)} onPointerDown={drag(i)} onPointerMove={drag(i)} onKeyDown={key(i)}>
              <circle cx={X(t)} cy={Y(v)} r={22} fill="transparent" />
              {dot}
            </g>
          ) : (
            <g key={i}>{dot}</g>
          )
        })}
      </svg>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it. No other one comes closer.' : params.goal.text}</span>
          </div>
        )}
        <div>
          <span>{said}</span>
          {params.median && (
            <span>
              middle value <b>{num(median(points.map((p) => p[1])), d)}</b> (dashed)
            </span>
          )}
        </div>
        <div>
          <span>
            {params.trust ? 'weighted sum of squares' : 'sum of squared errors'} <b>{num(f.cost, f.cost < 10 ? 2 : f.cost < 100 ? 1 : 0)}</b>
          </span>
          {show && !solved && (
            <span className="muted">
              the best one has {num(f.least, f.least < 10 ? 2 : f.least < 100 ? 1 : 0)}
            </span>
          )}
        </div>
        {params.along && (
          <div>
            {params.along.map((name, j) => (
              <span key={name}>
                {name} <b>{num(f.along[j], 1)}</b>
              </span>
            ))}
          </div>
        )}
      </div>
      {params.goal && !solved && (
        <button type="button" className="btn small" onClick={() => setShow(!show)}>
          {show ? 'Hide the best one' : 'Show the best one'}
        </button>
      )}
    </div>
  )
}
