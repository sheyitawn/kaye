import { useState } from 'react'
import { cellsAt, cellsSolved, type CellsSetup } from '../engine/see'
import { Bottle } from './Bottle'
import { Readout } from './Readout'
import { Square, useDrag, X, Y } from './Square'
import { startValues, type Slider } from './Sliders'

export type CellsParams = Omit<CellsSetup, 'sliders'> & { sliders?: Slider[] }
type Thing = CellsSetup['things'][number]

function Float({ t, i, move }: { t: Thing; i: number; move?: (x: number, y: number) => void }) {
  const drag = useDrag([t[0], 10 - t[1]], 0.25, (q) => move?.(q[0], 10 - q[1])), k = X(1) - X(0), look = <><rect x={X(t[0] - t[2] / 2)} y={Y(10 - t[1] + t[3] / 2)} width={k * t[2]} height={k * t[3]} fill="var(--plot-1)" fillOpacity={0.08} stroke="var(--plot-1)" strokeWidth={2.2} /><Bottle x={X(t[0])} y={Y(10 - t[1])} h={k * t[3] * 0.94} /><circle cx={X(t[0])} cy={Y(10 - t[1])} r={4.5} fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.6} /></>
  return move ? <g {...drag} aria-label={`Bottle ${i + 1}. Arrow keys move it.`}>{look}</g> : <g>{look}</g>
}

/** The picture under a grid: the cell that holds the middle of a bottle has to report it. */
export function Cells({ params: p }: { params: CellsParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), [things, setThings] = useState(p.things), { s, home, out } = cellsAt(p, vals, things), g = 10 / s.grid, w = X(g) - X(0)
  return (
    <div className="plot">
      <Square label={`A grid of ${s.grid} by ${s.grid}, ${out.clash} bottles without a cell of their own`}>
        <rect x={X(0)} y={Y(10)} width={X(10) - X(0)} height={Y(0) - Y(10)} fill="var(--plot-2)" fillOpacity={0.14} />
        {home.map(([c, r], i) => <rect key={i} x={X(c * g)} y={Y(10 - r * g)} width={w} height={w} fill={home.filter(([a, b]) => a === c && b === r).length > s.boxes ? 'var(--red)' : 'var(--gold)'} fillOpacity={0.45} />)}
        {Array.from({ length: s.grid - 1 }, (_, i) => <path key={i} d={`M${X((i + 1) * g)},${Y(10)}V${Y(0)}M${X(0)},${Y((i + 1) * g)}H${X(10)}`} stroke="var(--ink-3)" strokeOpacity={0.55} strokeWidth={1} />)}
        {things.map((t, i) => <Float key={i} t={t} i={i} move={p.drag ? (x, y) => setThings(things.map((q, j) => (j === i ? [x, y, q[2], q[3]] : q))) : undefined} />)}
      </Square>
      <div className="plot-legend"><span><i style={{ background: 'var(--gold)' }} />has to report a bottle</span>{out.clash > 0 && <span><i style={{ background: 'var(--red)' }} />too many for one cell</span>}{p.drag && <span>Drag the bottles.</span>}</div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} solved={p.goal ? cellsSolved(p as CellsSetup, vals, things) : undefined} />
    </div>
  )
}
