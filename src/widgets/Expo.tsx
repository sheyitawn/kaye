import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { at, build, expoSolved, roots, size, type C, type ExpoSetup } from '../engine/loops'
import { Goal } from './Goal'
import { Graph, trace } from './Graph'
import { num } from './Sliders'

export interface ExpoParams extends ExpoSetup {
  /** Also marks the poles (crosses) and zeros (rings). */
  marks?: boolean
  /** Seconds shown. */
  T?: number
}

const W = 340
const H = 200
const DEG = 180 / Math.PI
export const cplx = (z: C, d = 2) => (Math.abs(z[1]) < 0.005 ? num(z[0], d) : `${Math.abs(z[0]) < 0.005 ? '' : `${num(z[0], d)} ${z[1] < 0 ? '−' : '+'} `}${Math.abs(z[0]) < 0.005 && z[1] < 0 ? '−' : ''}${num(Math.abs(z[1]), d)}j`)

/** Choose s, and see what a system makes of e^(st). */
export function Expo({ params }: { params: ExpoParams }) {
  const [s, setS] = useState<C>(params.at)
  const [a, b, top] = params.box
  const low = -0.12 * top
  const X = (v: number) => 14 + ((v - a) / (b - a)) * (W - 28)
  const Y = (v: number) => 14 + ((top - v) / (top - low)) * (H - 28)
  const svg = useRef<SVGSVGElement>(null)
  const put = (x: number, y: number) => setS([Math.max(a, Math.min(b, Math.round(x * 20) / 20)) + 0, Math.max(0, Math.min(top, Math.round(y * 20) / 20)) + 0])
  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!(e.buttons & 1)) return
    const box = svg.current!.getBoundingClientRect()
    put(a + ((((e.clientX - box.left) / box.width) * W - 14) / (W - 28)) * (b - a), top - ((((e.clientY - box.top) / box.height) * H - 14) / (H - 28)) * (top - low))
  }
  const key = (e: KeyboardEvent) => {
    const by = { ArrowRight: [0.05, 0], ArrowLeft: [-0.05, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[e.key]
    if (!by) return
    e.preventDefault()
    put(s[0] + by[0], s[1] + by[1])
  }
  const g = build(params.g)
  const v = at(g, s)
  const big = !Number.isFinite(size(v)) || size(v) > 50
  const T = params.T ?? 8
  const part = (z: C) => (t: number) => Math.exp(s[0] * t) * (z[0] * Math.cos(s[1] * t) - z[1] * Math.sin(s[1] * t))
  const lim = 3
  const solved = expoSolved(params, s)
  const marks = (list: C[]) => list.filter((z) => z[1] >= -1e-9 && z[0] >= a - 1e-9 && z[0] <= b && z[1] <= top)
  const step = b - a > 5 ? 2 : 1
  const whole = Array.from({ length: Math.floor(b) - Math.ceil(a) + 1 }, (_, i) => Math.ceil(a) + i).filter((n) => n % step === 0)
  return (
    <div className="plot">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="poles" style={{ touchAction: 'none' }} tabIndex={0} role="slider" aria-label="The point s. Arrow keys move it." aria-valuenow={s[0]} aria-valuetext={cplx(s)} onPointerDown={drag} onPointerMove={drag} onKeyDown={key}>
        {whole.map((n) => (
          <g key={n}>
            <path d={`M${X(n)},14V${H - 14}`} stroke="var(--line)" strokeWidth={1} />
            <text x={X(n) + (n === 0 ? 8 : 0)} y={Y(0) + 13} textAnchor="middle" className="svg-text" fontSize={10}>
              {num(n, 0)}
            </text>
          </g>
        ))}
        {Array.from({ length: Math.floor(top) }, (_, i) => i + 1).filter((n) => top <= 4 || n % 2 === 0).map((n) => (
          <g key={n}>
            <path d={`M14,${Y(n)}H${W - 14}`} stroke="var(--line)" strokeWidth={1} />
            <text x={X(0) - 5} y={Y(n) + 3.5} textAnchor="end" className="svg-text halo" fontSize={10}>
              {n}j
            </text>
          </g>
        ))}
        <path d={`M14,${Y(0)}H${W - 14}M${X(0)},14V${H - 14}`} stroke="var(--ink-3)" strokeWidth={1.3} />
        {params.marks && marks(roots(g.den)).map((z, i) => <path key={i} d={`M${X(z[0]) - 6},${Y(z[1]) - 6}l12,12m0,-12l-12,12`} stroke="var(--plot-2)" strokeWidth={2.6} strokeLinecap="round" />)}
        {params.marks && marks(roots(g.num)).map((z, i) => <circle key={i} cx={X(z[0])} cy={Y(z[1])} r={6.5} fill="none" stroke="var(--plot-3)" strokeWidth={2.6} />)}
        <circle cx={X(s[0])} cy={Y(s[1])} r={9} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={2} />
        <text x={X(s[0])} y={Y(s[1]) - 14 < 12 ? Y(s[1]) + 24 : Y(s[1]) - 14} textAnchor="middle" className="svg-text halo" fontSize={13} fontWeight={800}>
          s
        </text>
      </svg>
      <div className="plot-legend">
        <span>
          <i style={{ background: 'var(--ink-3)' }} />
          what goes in
        </span>
        <span>
          <i style={{ background: 'var(--plot-1)' }} />
          what comes out
        </span>
      </div>
      <Graph x={[0, T]} y={[-lim, lim]} h={150} xLabel="s" label={`Input and output over ${T} seconds.`}>
        {(f) => (
          <>
            <path d={f.path(trace(part([1, 0]), 0, T, 240))} fill="none" stroke="var(--ink-3)" strokeWidth={2} strokeDasharray="5 4" />
            {!big && <path d={f.path(trace(part(v), 0, T, 240))} fill="none" stroke="var(--plot-1)" strokeWidth={2.4} />}
          </>
        )}
      </Graph>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>
            s = <b>{cplx(s)}</b>
          </span>
          <span>
            G(s) = <b>{big ? 'no limit' : cplx(v)}</b>
          </span>
          {!big && (
            <span>
              size <b>{num(size(v))}</b>, angle <b>{size(v) < 1e-9 ? '–' : `${num(Math.atan2(v[1], v[0]) * DEG, 0)}°`}</b>
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
