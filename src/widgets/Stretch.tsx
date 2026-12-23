import { useMemo, useState } from 'react'
import { curve } from '../engine/curves'
import { bent, BENDS, stretchSolved, type StretchSetup } from '../engine/pairs'
import { Goal } from './Goal'
import { trace } from './Graph'
import { num, Sliders } from './Sliders'

export type StretchParams = StretchSetup & { names: [string, string] }
const W = 340
// The big panel with the function, the density of Y to its left, the density of X below it.
const [L, R, T, B, SIDE] = [104, 332, 14, 214, 74]
const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']

/** A strip of X goes up to the function and across to Y. Where the function is steep, the strip gets wide and its density low. */
export function Stretch({ params }: { params: StretchParams }) {
  const { kind, set, bend, names } = params
  const [x, setX] = useState(params.x.value)
  const [x0, x1] = [params.x.min, params.x.max]
  const [y0, y1] = params.y
  const f = (v: number) => curve(kind).pdf(v, set)
  const X = (v: number) => L + ((v - x0) / (x1 - x0)) * (R - L)
  const Y = (v: number) => B - ((v - y0) / (y1 - y0)) * (B - T)
  const below = useMemo(() => trace((v) => curve(kind).pdf(v, set), x0, x1, 240), [kind, set, x0, x1])
  const left = useMemo(() => trace((v) => bent({ kind, set, bend }, v), y0, y1, 320).map((p) => [p[0], p[1]]), [kind, set, bend, y0, y1])
  const tall = Math.max(...below.map((p) => p[1]))
  // A density may shoot up without end next to a flat place of the function: the picture stops at a readable height.
  const sorted = left.map((p) => p[1]).sort((a, b) => a - b)
  const wide = Math.min(sorted[sorted.length - 1], 2.5 * sorted[Math.floor(0.9 * sorted.length)])
  const w = (x1 - x0) / 36
  const [a, b] = [Math.max(x0, x - w), Math.min(x1, x + w)]
  const [ya, yb] = [BENDS[bend].g(a), BENDS[bend].g(b)].map((v) => Math.max(y0, Math.min(y1, v)))
  const D = (v: number) => (Math.min(v, wide) / wide) * (SIDE - 6)
  const E = (v: number) => (v / tall) * (SIDE - 12)
  const g = trace(BENDS[bend].g, x0, x1, 240).filter((p) => p[1] >= y0 - 1e-9 && p[1] <= y1 + 1e-9)
  const strip = left.filter((p) => p[0] >= Math.min(ya, yb) && p[0] <= Math.max(ya, yb))
  const piece = below.filter((p) => p[0] >= a && p[0] <= b)
  const y = BENDS[bend].g(x)
  const s = Math.abs(BENDS[bend].slope(x))
  const marks = (lo: number, hi: number) => [lo, (lo + hi) / 2, hi]
  const short = (v: number) => num(v, Math.abs(v - Math.round(v)) < 0.005 ? 0 : 1)
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${B + SIDE + 22}`} role="img" aria-label={`A strip of ${names[0]} at ${num(x, 2)} lands on ${names[1]} at ${num(y, 2)}, stretched ${num(s, 2)} times`}>
        <path d={`M${L},${T}V${B}H${R}`} stroke="var(--ink-3)" strokeWidth={1.3} fill="none" />
        <path d={`M${X(a)},${B}V${Y(BENDS[bend].g(a) > y1 ? y1 : ya)}H${L}V${Y(yb)}H${X(b)}V${B}Z`} fill={ON} fillOpacity={0.16} />
        <path d={g.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('')} stroke="var(--ink)" strokeWidth={2.4} fill="none" />
        <circle cx={X(x)} cy={Y(Math.max(y0, Math.min(y1, y)))} r={5} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} />
        {/* below: X */}
        <path d={`M${X(x0)},${B + 14}${below.map((p) => `L${X(p[0]).toFixed(1)},${(B + 14 + E(p[1])).toFixed(1)}`).join('')}L${X(x1)},${B + 14}Z`} fill={ON} fillOpacity={0.14} stroke={ON} strokeWidth={1.8} />
        {piece.length > 1 && <path d={`M${X(piece[0][0])},${B + 14}${piece.map((p) => `L${X(p[0])},${B + 14 + E(p[1])}`).join('')}V${B + 14}Z`} fill={ON} fillOpacity={0.85} />}
        {/* left: Y */}
        <path d={`M${L - 16},${Y(y0)}${left.map((p) => `L${(L - 16 - D(p[1])).toFixed(1)},${Y(p[0]).toFixed(1)}`).join('')}L${L - 16},${Y(y1)}Z`} fill={DOT} fillOpacity={0.14} stroke={DOT} strokeWidth={1.8} />
        {strip.length > 1 && <path d={`M${L - 16},${Y(strip[0][0])}${strip.map((p) => `L${L - 16 - D(p[1])},${Y(p[0])}`).join('')}H${L - 16}Z`} fill={DOT} fillOpacity={0.85} />}
        {marks(x0, x1).map((v, i) => (
          <text key={i} x={X(v)} y={B + 11} textAnchor={i === 2 ? 'end' : i ? 'middle' : 'start'} className="svg-text halo" fontSize={9.5}>
            {short(v)}
          </text>
        ))}
        {marks(y0, y1).map((v, i) => (
          <text key={i} x={L - 3} y={Y(v) + (i === 2 ? 8 : i ? 3.5 : -1)} textAnchor="end" className="svg-text halo" fontSize={9.5}>
            {short(v)}
          </text>
        ))}
        <text x={R} y={B + SIDE + 18} textAnchor="end" className="svg-text" fontSize={11} style={{ fill: ON }}>
          density of {names[0]}
        </text>
        <text x={2} y={B + 16} className="svg-text" fontSize={11} style={{ fill: DOT }}>
          density of
        </text>
        <text x={2} y={B + 29} className="svg-text" fontSize={11} style={{ fill: DOT }}>
          {names[1]}
        </text>
      </svg>
      <Sliders sliders={[{ param: 'x', label: `Strip at ${names[0]}`, min: x0, max: x1, step: params.x.step, value: x }]} values={{ x }} onChange={(v) => setX(v.x)} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={stretchSolved(params, x)} />
        <div>
          <span>
            stretched <b>{num(s, 2)}</b> times
          </span>
          <span>
            density before <b style={{ color: ON }}>{num(f(x), 3)}</b>
          </span>
          <span>
            after <b style={{ color: DOT }}>{s > 1e-6 ? num(bent({ kind, set, bend }, y), 3) : 'no limit'}</b>
          </span>
        </div>
      </div>
    </div>
  )
}
