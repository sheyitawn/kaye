import { useState } from 'react'
import { ABAFT, MEETINGS, RAD, sectorAt, type SectorSetup } from '../engine/road'
import type { Pt } from '../engine/plotModels'
import { Arrow, Board, mapper } from './Board'
import { Craft } from './Quays'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type SectorParams = Omit<SectorSetup, 'sliders'> & { sliders?: Slider[]; /** Leaves out the name of the meeting, for a puzzle. */ quiet?: boolean; /** Shades the sector astern of her, of you, or of both. */ show?: 'hers' | 'mine' | 'both' }
const [YOU, HER] = ['var(--plot-1)', 'var(--plot-2)']

/** You in the middle, she where you put her: which meeting is it? */
export function Sector({ params }: { params: SectorParams }) {
  const { r, snap = 5, show = 'both' } = params, [vals, setVals] = useState(() => startValues(params.sliders ?? [])), [her, setHer] = useState<Pt>(params.her), q = sectorAt(params, her, vals), m = mapper(r)
  // A slice from ABAFT round the stern to −ABAFT.
  const astern = ([e, n]: Pt, c: number, R: number) => { const p = (a: number) => `${(m.x(e) + R * Math.sin((c + a) * RAD)).toFixed(1)},${(m.y(n) - R * Math.cos((c + a) * RAD)).toFixed(1)}`; return `M${m.x(e)},${m.y(n)}L${p(ABAFT)}A${R},${R} 0 0 1 ${p(-ABAFT)}Z` }
  const run = (s: Pt, c: number, u: number): Pt => { const l = Math.min(0.45 * r, (0.3 * r * u) / Math.max(q.s.u, q.s.hu, 0.1)); return [s[0] + l * Math.sin(c * RAD), s[1] + l * Math.cos(c * RAD)] }
  return (
    <div className="plot">
      <Board r={r} snap={snap} bare label={`She stands ${num(Math.abs(q.out.brg), 0)} degrees to ${q.out.brg < 0 ? 'port' : 'starboard'} of your nose`} handles={[{ name: 'the other vessel', at: her, color: HER, move: (v) => (v[0] || v[1]) && setHer([v[0], v[1]]) }]}>
        {show !== 'hers' && <path d={astern([0, 0], 0, 0.95 * r * m.k)} fill={YOU} fillOpacity={0.13} />}
        {show !== 'mine' && <path d={astern(her, q.s.hc, 0.55 * r * m.k)} fill={HER} fillOpacity={0.2} />}
        <path d={`M${m.x(0)},${m.y(0)}L${m.x(her[0])},${m.y(her[1])}`} stroke="var(--ink-3)" strokeWidth={1.4} strokeDasharray="4 4" />
        <Arrow r={r} to={run([0, 0], 0, q.s.u)} color={YOU} />
        <Arrow r={r} from={her} to={run(her, q.s.hc, q.s.hu)} color={HER} />
        <Craft at={[0, 0, 0]} m={m} color={YOU} size={1.3} />
        <Craft at={[her[0], her[1], q.s.hc * RAD]} m={m} color={HER} size={1.6} />
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: YOU }} />you{show !== 'hers' && ', and the sector astern of you'}</span>
        <span><i style={{ background: HER }} />she{show !== 'mine' && ', and the sector astern of her'}</span>
        <span>Drag her.</span>
        {!params.quiet && <span>Now: <b>{MEETINGS[q.out.cls]}</b></span>}
      </div>
      <Readout p={params} out={q.out} vals={vals} onVals={setVals} />
    </div>
  )
}
