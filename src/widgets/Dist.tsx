import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { between, distOf, distSolved, distStart, momentsOf, otherOf, type DistSetup } from '../engine/numbers'
import { Goal } from './Goal'
import { Graph, tidy } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type DistParams = DistSetup & {
  sliders?: Slider[]
  /** What is counted, for the axis: "late boats". */
  what: string
  /** Show the average and the spread. */
  /** Show the average and the spread, or only the average. */
  mean?: boolean | 'alone'
  /** Shade what lies above the staircase: its area is the average. */
  above?: boolean
  /** Hide the two ends of the event. */
  plain?: boolean
}

const W = 340
const [L, R] = [34, 330]
const [ON, OFF, DOT] = ['var(--plot-1)', 'var(--ink-3)', 'var(--plot-2)']

/** How likely each number is. Pull the two ends to mark an event, or climb the staircase that adds the bars up. */
export function Dist({ params }: { params: DistParams }) {
  const sliders = params.sliders ?? []
  const [set, setSet] = useState(() => startValues(sliders))
  const [[lo, hi], setEnds] = useState(() => distStart(params))
  const d = distOf(params, set)
  const other = otherOf(params, set)
  const stairs = params.view === 'stairs'
  const solved = distSolved(params, set, [lo, hi])
  const top = stairs ? 1 : nice(Math.max(...d.p, ...(other?.p ?? [])))
  const [a, b] = [-0.7, params.to + 0.7]
  const slot = (R - L) / (b - a)
  const { mean, variance } = momentsOf(params.kind, { ...params.set, ...set })
  const inside = (x: number) => x >= lo && x <= hi
  let sum = 0
  const steps = d.at.map((x, i) => ({ x, from: sum, to: (sum += d.p[i]) }))
  return (
    <div className="plot">
      <Graph whole x={[a, b]} y={[0, top]} h={196} yLabel={stairs ? `chance of at most this many` : 'chance'} label={`Chances of 0 to ${params.to} ${params.what}`} handle={stairs ? { name: 'x', at: [hi, between(d, 0, hi)], color: ON, snap: 0.5, move: (x) => setEnds([0, Math.max(0, Math.min(params.to, x))]) } : undefined}>
        {(g) => (
          <g>
            {!stairs &&
              d.at.map((x, i) => (
                <rect key={x} x={g.x(x) - slot * 0.38} y={g.y(d.p[i])} width={slot * 0.76} height={g.y(0) - g.y(d.p[i])} rx={Math.min(3, slot * 0.2)} fill={inside(x) ? ON : OFF} fillOpacity={inside(x) ? 0.72 : 0.35} />
              ))}
            {stairs && params.above && [...(steps[0].x > 0 ? [{ x: 0, to: 0 }] : []), ...steps].map((s, i, all) => <rect key={i} x={g.x(s.x)} y={g.y(1)} width={g.x(all[i + 1]?.x ?? s.x) - g.x(s.x)} height={g.y(s.to) - g.y(1)} fill={DOT} fillOpacity={0.28} />)}
            {stairs && (
              <g fill="none">
                <path d={`M${g.x(a)},${g.y(0)}H${g.x(steps[0].x)}`} stroke={ON} strokeWidth={2.4} />
                {steps.map((s, i) => (
                  <g key={s.x}>
                    <path d={`M${g.x(s.x)},${g.y(s.from)}V${g.y(s.to)}`} stroke={ON} strokeWidth={1.2} strokeDasharray="3 3" opacity={0.7} />
                    <path d={`M${g.x(s.x)},${g.y(s.to)}H${g.x(steps[i + 1]?.x ?? b)}`} stroke={ON} strokeWidth={2.4} />
                    <circle cx={g.x(s.x)} cy={g.y(s.to)} r={3} fill={ON} />
                  </g>
                ))}
                <path d={`M${g.x(a)},${g.y(between(d, 0, hi))}H${g.x(hi)}V${g.y(0)}`} stroke="var(--ink)" strokeWidth={1.2} strokeDasharray="4 4" />
              </g>
            )}
            {other && other.at.map((x, i) => <circle key={x} cx={g.x(x)} cy={g.y(other.p[i])} r={Math.min(4.5, slot * 0.35)} fill={DOT} stroke="var(--surface)" strokeWidth={1.2} />)}
            {params.mean && !stairs && <path d={`M${g.x(mean)},${g.y(0)}V${g.y(top)}`} stroke="var(--ink)" strokeWidth={1.6} strokeDasharray="5 4" />}
          </g>
        )}
      </Graph>
      {!stairs && !params.plain && <Ends lo={lo} hi={hi} max={params.to} at={(v) => L + ((v - a) / (b - a)) * (R - L)} move={setEnds} />}
      <p className="small center muted" style={{ margin: '0 0 6px' }}>
        {params.what}
      </p>
      {other && (
        <div className="plot-legend">
          <span>
            <i style={{ background: ON }} />
            {params.name ?? 'bars'}
          </span>
          <span>
            <i style={{ background: DOT }} />
            {params.against!.name}
          </span>
        </div>
      )}
      <Sliders sliders={sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        {!params.plain && (
          <div>
            <span>
              {stairs ? `at most ${tidy(hi, 1)}: ` : lo === hi ? `exactly ${lo}: ` : `${lo} to ${hi}: `}
              <b style={{ color: ON }}>{num(between(d, lo, hi), 3)}</b>
            </span>
            {!stairs && (
              <span>
                all the others: <b>{num(1 - between(d, lo, hi), 3)}</b>
              </span>
            )}
          </div>
        )}
        {params.mean && (
          <div>
            <span>
              average <b>{num(mean, 2)}</b>
            </span>
            {params.mean !== 'alone' && (
              <span>
                spread (SD) <b>{num(Math.sqrt(variance), 2)}</b>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

const nice = (v: number) => [0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1].find((x) => x >= v * 1.02) ?? 1

/** The two ends of an event, under the bars. */
function Ends({ lo, hi, max, at, move }: { lo: number; hi: number; max: number; at: (v: number) => number; move: (e: [number, number]) => void }) {
  const svg = useRef<SVGSVGElement>(null)
  const put = (which: number, v: number) => {
    const x = Math.max(0, Math.min(max, Math.round(v)))
    move(which ? [lo, Math.max(lo, x)] : [Math.min(hi, x), hi])
  }
  const drag = (which: number) => (e: PointerEvent<SVGGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!(e.buttons & 1)) return
    const box = svg.current!.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * W
    put(which, ((px - at(0)) / (at(1) - at(0))) + (which ? -0.35 : 0.35))
  }
  const key = (which: number) => (e: KeyboardEvent) => {
    const by = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!by) return
    e.preventDefault()
    put(which, (which ? hi : lo) + by)
  }
  const slot = at(1) - at(0)
  const xs = [at(lo) - slot / 2, at(hi) + slot / 2]
  return (
    <svg ref={svg} viewBox={`0 0 ${W} 34`} role="group" aria-label="The event you mark" style={{ marginTop: -4 }}>
      <path d={`M${xs[0]},9H${xs[1]}`} stroke={ON} strokeWidth={4} strokeLinecap="round" />
      {xs.map((x, which) => (
        <g key={which} tabIndex={0} role="slider" aria-label={which ? 'last value that counts' : 'first value that counts'} aria-valuenow={which ? hi : lo} aria-valuemin={0} aria-valuemax={max} className="board-handle" onPointerDown={drag(which)} onPointerMove={drag(which)} onKeyDown={key(which)}>
          <rect x={which ? x - 6 : x - 26} y={0} width={32} height={34} fill="transparent" />
          <path d={`M${x},2V16`} stroke={ON} strokeWidth={3} strokeLinecap="round" />
          <circle cx={x + (which ? 6 : -6)} cy={22} r={8.5} fill={ON} stroke="var(--surface)" strokeWidth={2} />
        </g>
      ))}
    </svg>
  )
}
