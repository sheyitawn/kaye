import { useState } from 'react'
import { quadsAt, quadsSolved, type QuadsSetup } from '../engine/pairs'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { num } from './Sliders'

export type QuadsParams = QuadsSetup & { names: [string, string]; read?: ('cov' | 'rho')[] }
const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']

/** Every point makes a rectangle with the centre of all points. Upper right and lower left count plus, the other two corners minus. */
export function Quads({ params }: { params: QuadsParams }) {
  const { r, snap, names, read = ['cov'] } = params
  const [dots, setDots] = useState(params.dots)
  const q = quadsAt(dots)
  const m = mapper(r)
  return (
    <div className="plot">
      <Board r={r} snap={snap} label={`${dots.length} points and their rectangles`} handles={dots.map((at, i) => ({ name: `point ${i + 1}`, at, color: 'var(--ink)', move: (v) => setDots(dots.map((d, j) => (j === i ? (v as [number, number]) : d))) }))}>
        {dots.map(([x, y], i) => {
          const plus = (x - q.mx) * (y - q.my) >= 0
          return <rect key={i} x={Math.min(m.x(x), m.x(q.mx))} y={Math.min(m.y(y), m.y(q.my))} width={Math.abs(x - q.mx) * m.k} height={Math.abs(y - q.my) * m.k} fill={plus ? ON : DOT} fillOpacity={0.24} stroke={plus ? ON : DOT} strokeWidth={1.2} />
        })}
        <path d={`M${m.x(q.mx)},${m.y(-r)}V${m.y(r)}M${m.x(-r)},${m.y(q.my)}H${m.x(r)}`} stroke="var(--ink-3)" strokeWidth={1.2} strokeDasharray="4 4" />
        <text x={333} y={332} textAnchor="end" className="svg-text halo" fontSize={11}>
          {names[0]} →
        </text>
        <text x={8} y={17} className="svg-text halo" fontSize={11}>
          ↑ {names[1]}
        </text>
      </Board>
      <div className="plot-legend">
        <span>
          <i style={{ background: ON }} />
          counts plus
        </span>
        <span>
          <i style={{ background: DOT }} />
          counts minus
        </span>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={quadsSolved(params, dots)} />
        <div>
          {read.includes('cov') && <span>average rectangle <b>{num(q.cov, 2)}</b></span>}
          {read.includes('rho') && <span>correlation <b>{Number.isFinite(q.rho) ? num(q.rho, 2) : 'none: no spread'}</b></span>}
        </div>
      </div>
    </div>
  )
}
