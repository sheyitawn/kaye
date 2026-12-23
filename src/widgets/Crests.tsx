import { useState } from 'react'
import { crestsAt, RAD, type CrestsSetup } from '../engine/sea'
import type { Pt } from '../engine/plotModels'
import { Arrow, Board, mapper } from './Board'
import { Graph } from './Graph'
import { Craft } from './Quays'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type CrestsParams = Omit<CrestsSetup, 'sliders'> & { sliders?: Slider[] }

/** Waves from above, seen from the boat: how often does a crest pass under her? */
export function Crests({ params }: { params: CrestsParams }) {
  const [vals, setVals] = useState(() => startValues(params.sliders ?? [])), q = crestsAt(params, vals), { r } = params, m = mapper(r), T = 24, [t, controls] = useFilm(T, 1.5)
  const long = q.out.long, a = q.s.dir * RAD, first = ((q.we * t) / (2 * Math.PI)) * long, n = Math.ceil((1.5 * r) / long), lines = Array.from({ length: 2 * n + 2 }, (_, i) => ((((first % long) + long) % long) + (i - n - 1) * long))
  const at = (d: number, side: number): Pt => [d * Math.sin(a) + side * Math.cos(a), d * Math.cos(a) - side * Math.sin(a)]
  return (
    <div className="plot">
      <Board r={r} snap={1} bare handles={[]} label={Number.isFinite(q.out.meet) ? `A crest passes every ${num(q.out.meet, 1)} seconds` : 'She rides along with a crest'}>
        {lines.map((d, i) => { const [p1, p2] = [at(d, -2 * r), at(d, 2 * r)]; return <path key={i} d={`M${m.x(p1[0])},${m.y(p1[1])}L${m.x(p2[0])},${m.y(p2[1])}`} stroke="var(--plot-2)" strokeOpacity={0.55} strokeWidth={5} strokeLinecap="round" /> })}
        <Arrow r={r} from={at(-0.95 * r, 0.62 * r).map((v) => Math.max(-0.92 * r, Math.min(0.92 * r, v))) as Pt} to={at(-0.62 * r, 0.62 * r)} color="var(--plot-3)" />
        <Craft at={[0, 0, q.s.head * RAD]} m={m} size={1.7} color="var(--plot-1)" />
      </Board>
      <Graph x={[0, T]} y={[-1.2, 1.2]} h={96} yLabel="water under her" xLabel="s" label="Up and down of the water under the boat">
        {(g) => <><path d={g.path(Array.from({ length: 241 }, (_, i): Pt => [i / 10, Math.cos((q.we * i) / 10)]))} fill="none" stroke="var(--plot-2)" strokeWidth={2.2} /><circle cx={g.x(t)} cy={g.y(Math.cos(q.we * t))} r={5} fill="var(--plot-1)" /></>}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-2)' }} />crests</span>
        <span><i style={{ background: 'var(--plot-3)' }} />where they run</span>
      </div>
      {controls}
      <Readout p={params} out={q.out} vals={vals} onVals={setVals} />
    </div>
  )
}
