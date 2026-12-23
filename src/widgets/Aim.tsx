import { useState } from 'react'
import { aimAt, RAD, type AimSetup } from '../engine/sea'
import type { Pt } from '../engine/plotModels'
import { Arrow, Board, mapper } from './Board'
import { Craft } from './Quays'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type AimParams = Omit<AimSetup, 'sliders'> & { sliders?: Slider[] }

/** One leg of a route and a boat you can put anywhere: how far along, how far off, and where to aim. */
export function Aim({ params }: { params: AimParams }) {
  const { r, snap = 1, show, field } = params, [vals, setVals] = useState(() => startValues(params.sliders ?? [])), [boat, setBoat] = useState<Pt>(params.boat), q = aimAt(params, boat, vals), m = mapper(r), { out } = q
  const p = (v: Pt) => `${m.x(v[0]).toFixed(1)},${m.y(v[1]).toFixed(1)}`, far: Pt = [q.b[0], q.b[1]], step = r / 5
  const chi = out.chi * RAD
  return (
    <div className="plot">
      <Board r={r} snap={snap} bare label={`The boat is ${num(out.s, 1)} metres along the leg and ${num(out.y, 1)} metres beside it`} handles={[{ name: 'the boat', at: boat, color: 'var(--plot-1)', move: (v) => setBoat([v[0], v[1]]) }]}>
        {field && Array.from({ length: 9 }, (_, i) => Array.from({ length: 9 }, (_, j) => { const at: Pt = [(i - 4) * step, (j - 4) * step], c = q.law(at).chi; return <path key={`${i} ${j}`} d={`M${m.x(at[0]) - 6 * Math.sin(c)},${m.y(at[1]) + 6 * Math.cos(c)}l${12 * Math.sin(c)},${-12 * Math.cos(c)}l${-4 * Math.sin(c - 0.6)},${4 * Math.cos(c - 0.6)}`} fill="none" stroke="var(--plot-2)" strokeWidth={1.4} strokeOpacity={0.75} strokeLinejoin="round" /> }))}
        <path d={`M${p(q.a)}L${p(far)}`} stroke="var(--ink)" strokeWidth={2} strokeDasharray="6 5" />
        {[q.a, q.b].map((v, i) => <circle key={i} cx={m.x(v[0])} cy={m.y(v[1])} r={4} fill={i ? 'var(--surface)' : 'var(--ink)'} stroke="var(--ink)" strokeWidth={2} />)}
        {show === 'errors' && <path d={`M${p(q.a)}L${p(q.foot)}`} stroke="var(--plot-2)" strokeWidth={4} strokeLinecap="round" />}
        <path d={`M${p(q.foot)}L${p(boat)}`} stroke="var(--plot-3)" strokeWidth={show === 'errors' ? 4 : 2} strokeLinecap="round" />
        {show === 'circle' && <circle cx={m.x(boat[0])} cy={m.y(boat[1])} r={out.delta * m.k} fill="none" stroke="var(--plot-2)" strokeWidth={1.6} />}
        {show !== 'errors' && (show === 'aim' || q.reach) && <><path d={`M${p(q.foot)}L${p(q.point)}`} stroke="var(--plot-2)" strokeWidth={3.4} /><path d={`M${p(boat)}L${p(q.point)}`} stroke="var(--plot-1)" strokeWidth={1.4} strokeDasharray="3 4" /><circle cx={m.x(q.point[0])} cy={m.y(q.point[1])} r={5} fill="var(--plot-2)" stroke="var(--surface)" strokeWidth={1.5} /></>}
        {show !== 'errors' && <Arrow r={r} from={boat} to={[boat[0] + 0.3 * r * Math.sin(chi), boat[1] + 0.3 * r * Math.cos(chi)]} color="var(--plot-1)" />}
        {show !== 'errors' && <Craft at={[boat[0], boat[1], chi]} m={m} />}
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink)' }} />the leg (dashed)</span>
        {show === 'errors' && <span><i style={{ background: 'var(--plot-2)' }} />along</span>}
        <span><i style={{ background: 'var(--plot-3)' }} />beside</span>
        {show !== 'errors' && <span><i style={{ background: 'var(--plot-2)' }} />{show === 'circle' ? 'her circle, and where it cuts the leg' : 'how far ahead she looks'}</span>}
        <span>Drag the boat.</span>
      </div>
      <Readout p={params} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
