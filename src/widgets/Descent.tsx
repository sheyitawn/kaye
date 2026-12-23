import { useMemo, useState } from 'react'
import { descentAt, descentSolved, landAt, REACH, type DescentSetup } from '../engine/machinePics'
import type { P2 } from '../engine/machine'
import { Board, mapper } from './Board'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type DescentParams = Omit<DescentSetup, 'sliders'> & { sliders?: Slider[] }
const CELLS = 40

/** A valley from above: every pair of numbers has a loss, and the steps go downhill. */
export function Descent({ params: p }: { params: DescentParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), [from, setFrom] = useState<P2>(p.from), { s, path, out } = descentAt(p, vals, from), m = mapper(REACH), k = (2 * REACH) / CELLS, land = `${s.ratio} ${s.tilt}`
  const tiles = useMemo(() => { const l = Array.from({ length: CELLS * CELLS }, (_, i) => landAt(p, s, -REACH + ((i % CELLS) + 0.5) * k, -REACH + (Math.floor(i / CELLS) + 0.5) * k).loss), hi = Math.max(...l), lo = Math.min(...l), bands = 11; return l.map((v) => Math.round(bands * Math.sqrt((v - lo) / (hi - lo))) / bands) }, [land]) // eslint-disable-line react-hooks/exhaustive-deps
  const inside = path.map((q): P2 => [Math.max(-3 * REACH, Math.min(3 * REACH, q[0])), Math.max(-3 * REACH, Math.min(3 * REACH, q[1]))]), out2 = Math.max(...path.at(-1)!.map(Math.abs)) > REACH, clip = 'descent-clip'
  return (
    <div className="plot">
      <Board r={REACH} snap={0.5} bare label={`After ${s.steps} steps: loss ${num(out.loss, 2)}`} handles={p.drag ? [{ name: 'the start', at: from, color: 'var(--ink)', move: setFrom }] : []}>
        <clipPath id={clip}><rect x={m.x(-REACH)} y={m.y(REACH)} width={m.x(REACH) - m.x(-REACH)} height={m.y(-REACH) - m.y(REACH)} /></clipPath>
        <g clipPath={`url(#${clip})`}>
          {tiles.map((v, i) => <rect key={i} x={m.x(-REACH + (i % CELLS) * k)} y={m.y(-REACH + (Math.floor(i / CELLS) + 1) * k)} width={k * m.k} height={k * m.k} shapeRendering="crispEdges" fill="var(--plot-2)" fillOpacity={0.5 * (1 - v)} />)}
          <path d={inside.map((q, i) => `${i ? 'L' : 'M'}${m.x(q[0]).toFixed(1)},${m.y(q[1]).toFixed(1)}`).join('')} fill="none" stroke="var(--plot-1)" strokeWidth={2} strokeLinejoin="round" />
          {inside.length < 80 && inside.map((q, i) => <circle key={i} cx={m.x(q[0])} cy={m.y(q[1])} r={3} fill="var(--plot-1)" />)}
          <circle cx={m.x(inside.at(-1)![0])} cy={m.y(inside.at(-1)![1])} r={7} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={2} />
          {!p.drag && <circle cx={m.x(from[0])} cy={m.y(from[1])} r={5.5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.2} />}
        </g>
      </Board>
      <div className="plot-legend"><span>→ {p.names[0]}, ↑ {p.names[1]}</span><span><i style={{ background: 'var(--plot-2)' }} />the stronger, the lower</span>{p.drag && <span>Drag the start.</span>}{out2 && <span><b>It has left the picture.</b></span>}</div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} solved={p.goal ? descentSolved({ ...p, from } as DescentSetup, from, vals) : undefined} />
    </div>
  )
}
