import { useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { MODELS, ticks, type PlotModelName, type PlotResult, type Pt } from '../engine/plotModels'
import { reached, type PlotPuzzle } from '../engine/plotGoal'
import { Goal } from './Goal'
import { Sliders, num, startValues, withUnit, type Slider } from './Sliders'

interface Axis {
  label: string
  min?: number
  max?: number
  /** The numbers to print, when round steps don't suit (months, say). */
  at?: number[]
}
export interface PlotParams {
  model: PlotModelName
  set?: Record<string, number>
  sliders?: Slider[]
  /** The same model with different settings, side by side (at most three). */
  curves?: { label: string; set?: Record<string, number> }[]
  x: Axis
  y: Axis
  /** Shows the model's second signal in a panel of its own. */
  second?: Axis
  /** Numbers under the plot: which output, what to call it. */
  /** names: what the values 0, 1, 2… are called. */
  read?: { out: string; label: string; unit?: string; digits?: number; names?: string[] }[]
  /** One line of readings for all curves together, when they'd all say the same. */
  readOnce?: boolean
  /** Bring these numbers into these ranges with the sliders. */
  goal?: PlotPuzzle['goal']
}

const COLORS = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']
const W = 340
const PAD = { l: 38, r: 10, t: 24, b: 22 }
const at = (pts: Pt[], x: number) => pts.reduce((best, p) => (Math.abs(p[0] - x) < Math.abs(best[0] - x) ? p : best), pts[0])

/** Live curves with sliders. The maths is in engine/plotModels.ts. */
export function Plot({ params }: { params: PlotParams }) {
  const sliders = params.sliders ?? []
  const [vals, setVals] = useState<Record<string, number>>(() => startValues(sliders))
  const [cursor, setCursor] = useState<number | null>(null)
  const model = MODELS[params.model]
  const curves = params.curves?.length ? params.curves.slice(0, 3) : [{ label: params.y.label }]
  const runs = useMemo(
    () => curves.map((c) => model({ ...params.set, ...vals, ...c.set })),
    // The lesson's settings never change while it's on screen; only the sliders do.
    [vals],
  )
  if (!model) return <div className="muted small center">This plot isn’t built yet.</div>
  const xs = runs[0].line.map((p) => p[0])
  const xMin = params.x.min ?? Math.min(...xs)
  const xMax = params.x.max ?? Math.max(...xs)
  const panel = { xMin, xMax, marks: params.x.at, cursor, onCursor: setCursor, curves }

  return (
    <div className="plot">
      {curves.length > 1 && (
        <div className="plot-legend">
          {curves.map((c, i) => (
            <span key={c.label}>
              <i style={{ background: COLORS[i] }} />
              {c.label}
            </span>
          ))}
        </div>
      )}
      <Panel {...panel} axis={params.y} xAxis={params.x} runs={runs} pick={(r) => r.line} main last={!params.second} />
      {params.second && <Panel {...panel} axis={params.second} xAxis={params.x} runs={runs} pick={(r) => r.second ?? []} last />}
      {(params.read ?? []).length > 0 && (
        <div className="plot-read" aria-live="polite">
          {params.goal && <Goal goal={params.goal} solved={reached(params.goal, runs[0].out, { ...params.set, ...vals })} />}
          {(params.readOnce ? runs.slice(0, 1) : runs).map((r, i) => (
            <div key={i}>
              {runs.length > 1 && !params.readOnce && <i style={{ background: COLORS[i] }} />}
              {params.read!.map((x) => (
                <span key={x.out}>
                  <b>
                    {x.names?.[r.out[x.out]] ?? (Number.isFinite(r.out[x.out]) ? withUnit(num(r.out[x.out], x.digits), x.unit) : '–')}
                  </b>{' '}
                  {x.label}
                </span>
              ))}
            </div>
          ))}
        </div>
      )}
      <Sliders sliders={sliders} values={vals} onChange={setVals} />
    </div>
  )
}

function Panel({
  axis,
  xAxis,
  runs,
  pick,
  curves,
  xMin,
  xMax,
  marks,
  cursor,
  onCursor,
  main = false,
  last = false,
}: {
  axis: Axis
  xAxis: Axis
  runs: PlotResult[]
  pick: (r: PlotResult) => Pt[]
  curves: { label: string }[]
  xMin: number
  xMax: number
  marks?: number[]
  cursor: number | null
  onCursor: (x: number | null) => void
  main?: boolean
  /** The bottom panel names the x axis for all of them. */
  last?: boolean
}) {
  const H = main ? 210 : 130
  const all = runs.flatMap((r) => pick(r).map((p) => p[1]))
  const yMin = axis.min ?? Math.min(0, ...all)
  const yMax = axis.max ?? (Math.max(...all) * 1.08 || 1)
  const x = (v: number) => PAD.l + ((v - xMin) / (xMax - xMin)) * (W - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + ((yMax - v) / (yMax - yMin)) * (H - PAD.t - PAD.b)
  const path = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join('')
  const clip = `clip-${main ? 'm' : 's'}-${Math.round(yMax * 100)}-${Math.round(xMax * 100)}`
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const v = xMin + ((((e.clientX - box.left) / box.width) * W - PAD.l) / (W - PAD.l - PAD.r)) * (xMax - xMin)
    onCursor(Math.max(xMin, Math.min(xMax, v)))
  }
  const key = (e: KeyboardEvent) => {
    const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!by) return
    e.preventDefault()
    onCursor(Math.max(xMin, Math.min(xMax, (cursor ?? xMin) + (by * (xMax - xMin)) / 40)))
  }
  const refs = main ? (runs[0].refs ?? []) : []
  // Names of curves that end close together: the upper one moves up until both can be read.
  const lift = new Map<string, number>()
  let above = Infinity
  for (const r of refs.filter((q) => q.near === undefined && q.points[0][1] !== q.points[q.points.length - 1][1]).sort((a, b) => a.points[a.points.length - 1][1] - b.points[b.points.length - 1][1])) lift.set(r.label, (above = Math.min(y(r.points[r.points.length - 1][1]) - 5, above - 12)))
  const values = cursor === null ? null : runs.map((r) => at(pick(r), cursor))
  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        tabIndex={0}
        aria-label={`${axis.label} against ${xAxis.label}. ${runs.map((r, i) => `${curves[i].label}: ${[0, 0.25, 0.5, 0.75, 1].map((f) => at(pick(r), xMin + f * (xMax - xMin))).map((p) => `${num(p[1])} at ${num(p[0], 1)}`).join(', ')}`).join('. ')}`}
        style={{ touchAction: 'pan-y' }}
        onPointerMove={move}
        onPointerDown={move}
        onPointerLeave={() => onCursor(null)}
        onKeyDown={key}
        onBlur={() => onCursor(null)}
      >
        <clipPath id={clip}>
          <rect x={PAD.l} y={PAD.t - 3} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b + 6} />
        </clipPath>
        <text x={2} y={12} className="svg-text" fontSize={11}>
          {axis.label}
        </text>
        {ticks(yMin, yMax, main ? 5 : 3).map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke={v === 0 ? 'var(--edge)' : 'var(--line)'} strokeWidth={1} />
            <text x={PAD.l - 6} y={y(v) + 3.5} textAnchor="end" className="svg-text" fontSize={10}>
              {String(v).replace('-', '−')}
            </text>
          </g>
        ))}
        {(marks ?? ticks(xMin, xMax, 5)).map((v) => (
          <text key={v} x={x(v)} y={H - 8} textAnchor={v === xMax ? 'end' : 'middle'} className="svg-text" fontSize={10}>
            {String(v).replace('-', '−')}
          </text>
        ))}
        <g clipPath={`url(#${clip})`}>
          {main && runs[0].areaTo !== undefined && (
            <path
              d={`${path([[xMin, 0], ...runs[0].line.filter((p) => p[0] <= runs[0].areaTo!), [runs[0].areaTo, 0]])}Z`}
              fill="var(--plot-1)"
              fillOpacity={0.14}
            />
          )}
          {refs.map((r) => (
            <path key={r.label} d={path(r.points)} fill="none" stroke="var(--ink-3)" strokeWidth={1.8} strokeDasharray="5 4" />
          ))}
          {runs.map((r, i) => (
            <path key={i} d={main && r.stems ? pick(r).map((p) => `M${(x(p[0]) + 3 * i).toFixed(1)},${y(0).toFixed(1)}V${y(p[1]).toFixed(1)}`).join('') : path(pick(r))} fill="none" stroke={COLORS[i]} strokeWidth={2.2} strokeLinejoin="round" />
          ))}
          {cursor !== null && <line x1={x(cursor)} x2={x(cursor)} y1={PAD.t} y2={H - PAD.b} stroke="var(--ink-3)" strokeWidth={1} />}
        </g>
        {main &&
          runs.map((r, i) =>
            (r.dots ?? (r.stems ? r.line : [])).map((p, k) => <circle key={`${i}-${k}`} cx={x(p[0]) + (r.stems ? 3 * i : 0)} cy={y(p[1])} r={r.stems ? 3 : 4.5} fill={r.stems ? COLORS[i] : 'var(--plot-2)'} stroke="var(--surface)" strokeWidth={r.stems ? 0 : 1.5} />),
          )}
        {main &&
          runs.map((r, i) => r.dot && r.dot[1] >= yMin && r.dot[1] <= yMax && <circle key={i} cx={x(r.dot[0])} cy={y(r.dot[1])} r={6} fill={COLORS[i]} stroke="var(--surface)" strokeWidth={2} />)}
        {values?.map((v, i) => v[1] >= yMin && v[1] <= yMax && <circle key={i} cx={x(v[0])} cy={y(v[1])} r={4.5} fill={COLORS[i]} stroke="var(--surface)" strokeWidth={2} />)}
        {refs.map((r) => {
          const p = r.points[r.points.length - 1]
          const by = r.near === undefined ? undefined : r.points.find((q) => q[0] >= r.near!)
          if (by) return by[1] > yMax || by[1] < yMin ? null : <text key={r.label} x={x(by[0])} y={y(by[1]) + (r.below ? 15 : -6)} textAnchor={r.below ? (r.after === false ? 'end' : 'start') : r.after ? 'start' : 'end'} className="svg-text halo" fontSize={10}>{r.label}</text>
          const flat = r.points[0][1] === p[1]
          // A curve that ends just above the line would run through its name: then the name goes below.
          const under = flat && runs.some((run) => { const q = run.line.at(-1); const gap = q ? y(p[1]) - y(q[1]) : 0; return gap > 3 && gap < 22 })
          return (
            <text key={r.label} x={flat ? W - PAD.r - 2 : Math.min(x(p[0]) + 4, W - 96)} y={lift.get(r.label) ?? y(p[1]) + (under ? 13 : -5)} textAnchor={flat ? 'end' : 'start'} className="svg-text halo" fontSize={10}>
              {r.label}
            </text>
          )
        })}
      </svg>
      <div className="plot-x">
        {values ? (
          <>
            <span>
              {xAxis.label} {num(values[0][0], 1)}
            </span>
            {values.map((v, i) => (
              <span key={i}>
                <i style={{ background: COLORS[i] }} />
                <b>{num(v[1])}</b>
              </span>
            ))}
          </>
        ) : (
          last && <span>{xAxis.label}</span>
        )}
      </div>
    </div>
  )
}
