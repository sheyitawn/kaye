import { useMemo, useState } from 'react'
import { verdictAt, type VerdictSetup } from '../engine/machinePics'
import type { P2 } from '../engine/machine'
import { Readout } from './Readout'
import { Mark, Square, COLORS, useDrag, X, Y } from './Square'
import { startValues, type Slider } from './Sliders'

export type VerdictParams = Omit<VerdictSetup, 'sliders'> & { sliders?: Slider[] }
const CELLS = 36

/** Every spot of the picture coloured by what the model would say there, with the patches it learned from. */
export function Verdict({ params }: { params: VerdictParams }) {
  const [vals, setVals] = useState(() => startValues(params.sliders ?? [])), [you, setYou] = useState<P2 | undefined>(params.you), [others, setOthers] = useState(false)
  const q = verdictAt(params, vals, you), key = JSON.stringify(q.s), k = 10 / CELLS, drag = useDrag(you ?? [5, 5], 0.25, setYou)
  // The background only changes with the model, not while a point is dragged.
  const tiles = useMemo(() => { const m = verdictAt(params, vals).model; return Array.from({ length: CELLS * CELLS }, (_, i) => { const p = m(((i % CELLS) + 0.5) * k, (Math.floor(i / CELLS) + 0.5) * k), c = p.reduce((b, v, j) => (v > p[b] + 1e-12 ? j : b), 0); return { c, sure: (p[c] - 1 / p.length) / (1 - 1 / p.length) } }) }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const heavy = q.heavy && Math.max(...q.heavy)
  return (
    <div className="plot">
      <Square axes={params.axes} label={`What the model says everywhere. ${params.names.join(', ')}.`}>
        {tiles.map((t, i) => <rect key={i} x={X((i % CELLS) * k)} y={Y((Math.floor(i / CELLS) + 1) * k)} width={X(k) - X(0)} height={X(k) - X(0)} shapeRendering="crispEdges" fill={COLORS[t.c]} fillOpacity={0.07 + 0.25 * t.sure} />)}
        {q.asked.map((i) => <line key={i} x1={X(you![0])} y1={Y(you![1])} x2={X(q.train[i].x)} y2={Y(q.train[i].y)} stroke="var(--ink)" strokeWidth={1.4} />)}
        {(others ? q.test.slice(0, 120) : q.train).map((s, i) => <Mark key={i} x={s.x} y={s.y} c={s.c} size={heavy && !others ? 2.2 + 7 * Math.sqrt(q.heavy![i] / heavy) : 4.6} hollow={others} />)}
        {you && <g {...drag} aria-label={`The new patch at ${you[0]}, ${you[1]}. Arrow keys move it.`}><circle cx={X(you[0])} cy={Y(you[1])} r={24} fill="transparent" /><circle cx={X(you[0])} cy={Y(you[1])} r={9} fill={COLORS[q.here!.reduce((b, v, j) => (v > q.here![b] + 1e-12 ? j : b), 0)]} stroke="var(--ink)" strokeWidth={2.6} /></g>}
      </Square>
      <div className="plot-legend">{params.names.map((n, i) => <span key={n}><i style={{ background: COLORS[i] }} />{n}</span>)}{you && <span>Drag the ringed one.</span>}{heavy !== undefined && <span>Big: counts more now.</span>}</div>
      {params.fresh && <button type="button" className="btn small ghost" onClick={() => setOthers(!others)}>{others ? 'Back to the patches it learned from' : 'Show patches it has never seen'}</button>}
      <Readout p={params} out={q.out} vals={vals} onVals={setVals} />
    </div>
  )
}
