import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { curve, throughSolved, under, type ThroughSetup } from '../engine/curves'
import { Goal } from './Goal'
import { trace } from './Graph'
import { num } from './Sliders'

export type ThroughParams = ThroughSetup & { what: string; unit?: string }

const W = 340
const [L, R, TOP, MID, LOW] = [74, 330, 16, 168, 290]
const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']
const [BINS, FLAT] = [28, 10]

/** A random height goes across to the S-curve and down. Flat in, any shape out. */
export function Through({ params }: { params: ThroughParams }) {
  const { kind, set = {}, from, to } = params
  const [u, setU] = useState(params.start)
  const [s, setS] = useState({ n: 0, piles: Array<number>(BINS).fill(0), flat: Array<number>(FLAT).fill(0) })
  const svg = useRef<SVGSVGElement>(null)
  const f = curve(kind)
  const X = (v: number) => L + ((v - from) / (to - from)) * (R - L)
  const Y = (v: number) => MID - v * (MID - TOP)
  const x = under(kind, set, u)
  const put = (v: number) => setU(Math.max(0.01, Math.min(0.99, Math.round(v * 100) / 100)))
  const drag = (e: PointerEvent<SVGGElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!(e.buttons & 1)) return
    const box = svg.current!.getBoundingClientRect()
    put((MID - ((e.clientY - box.top) / box.height) * (LOW + 20)) / (MID - TOP))
  }
  const key = (e: KeyboardEvent) => {
    const by = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!by) return
    e.preventDefault()
    put(u + by / 100)
  }
  const run = (n: number) => {
    const next = { n: s.n + n, piles: [...s.piles], flat: [...s.flat] }
    let v = u
    for (let i = 0; i < n; i++) {
      v = Math.random()
      next.flat[Math.min(FLAT - 1, Math.floor(v * FLAT))]++
      const k = Math.floor(((under(kind, set, v) - from) / (to - from)) * BINS)
      if (k >= 0 && k < BINS) next.piles[k]++
    }
    put(v)
    setS(next)
  }
  const step = (to - from) / BINS
  const pdf = trace((v) => f.pdf(v, set), from, to, 200)
  const high = Math.max(...pdf.map((p) => p[1])) * 1.2
  const H = (d: number) => LOW - Math.min(1, d / high) * (LOW - MID - 26)
  const marks = Array.from({ length: Math.floor(to) - Math.ceil(from) + 1 }, (_, i) => Math.ceil(from) + i).filter((v) => to - from <= 9 || v % (to - from > 40 ? 10 : to - from > 18 ? 5 : 2) === 0)
  return (
    <div className="plot">
      <svg ref={svg} viewBox={`0 0 ${W} ${LOW + 20}`} role="group" aria-label={`Height ${num(u)} gives ${num(x)}`}>
        <path d={`M${L},${TOP - 6}V${MID}H${R}M${L},${LOW}H${R}`} stroke="var(--ink-3)" strokeWidth={1.2} fill="none" />
        {[0, 0.5, 1].map((v) => (
          <text key={v} x={17} y={Y(v) + 4} textAnchor="end" className="svg-text" fontSize={10}>
            {v}
          </text>
        ))}
        {s.flat.map((c, i) => { const w = s.n ? Math.min(44, (c / s.n) * FLAT * 24) : 0; return <rect key={i} x={L - 10 - w} y={Y((i + 1) / FLAT) + 0.7} width={w} height={(MID - TOP) / FLAT - 1.4} fill={DOT} fillOpacity={0.55} /> })}
        <path d={trace((v) => f.cdf(v, set), from, to, 200).map((p, i) => `${i ? 'L' : 'M'}${X(p[0])},${Y(p[1])}`).join('')} stroke={ON} strokeWidth={2.6} fill="none" />
        {s.piles.map((c, i) => { const y = s.n ? H(c / s.n / step) : LOW; return <rect key={i} x={X(from + i * step) + 0.5} y={y} width={(R - L) / BINS - 1} height={LOW - y} fill={ON} fillOpacity={0.6} /> })}
        <path d={pdf.map((p, i) => `${i ? 'L' : 'M'}${X(p[0])},${H(p[1])}`).join('')} stroke="var(--ink-2)" strokeWidth={1.6} fill="none" strokeDasharray="5 4" />
        <path d={`M${L},${Y(u)}H${Math.max(L, Math.min(R, X(x)))}V${LOW}`} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="4 4" fill="none" />
        <path d={`M${X(x)},${LOW}l-5,-8h10Z`} fill="var(--ink)" />
        {marks.map((v) => (
          <text key={v} x={X(v)} y={LOW + 14} textAnchor="middle" className="svg-text" fontSize={10}>
            {String(v).replace('-', '−')}
          </text>
        ))}
        <g tabIndex={0} role="slider" aria-label="The height. Arrow keys move it." aria-valuenow={u} aria-valuemin={0} aria-valuemax={1} className="board-handle" onPointerDown={drag} onPointerMove={drag} onKeyDown={key}>
          <circle cx={L} cy={Y(u)} r={24} fill="transparent" />
          <circle cx={L} cy={Y(u)} r={8} fill={DOT} stroke="var(--surface)" strokeWidth={2} />
        </g>
      </svg>
      <p className="small center muted" style={{ margin: '0 0 8px' }}>
        {params.what}
      </p>
      <div className="row center" style={{ gap: 8 }}>
        {[1, 100, 1000].map((n) => (
          <button key={n} type="button" className="btn small" onClick={() => run(n)}>
            {n === 1 ? 'Once' : `${n} times`}
          </button>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={throughSolved(params, s.n, u)} />
        <div>
          <span>
            height <b style={{ color: DOT }}>{num(u)}</b>
          </span>
          <span>
            value{' '}
            <b style={{ color: ON }}>
              {num(x)}
              {params.unit ? ` ${params.unit}` : ''}
            </b>
          </span>
          <span>{s.n} at random</span>
        </div>
      </div>
    </div>
  )
}
