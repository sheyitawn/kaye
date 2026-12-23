import { useMemo, useState } from 'react'
import { slantAt, type SlantSetup } from '../engine/hullforces'
import { Arrow, Board, mapper } from './Board'
import { Craft } from './Quays'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type SlantParams = Omit<SlantSetup, 'sliders'> & { sliders?: Slider[] }

/** A hull that goes a little sideways: the water turns her broadside, a fin aft turns her back. Or her way after a nudge. */
export function Slant({ params }: { params: SlantParams }) {
  const [vals, setVals] = useState(() => startValues(params.sliders ?? [])), key = JSON.stringify(vals), q = useMemo(() => slantAt(params, JSON.parse(key)), [params, key]), { s, out } = q
  if (params.view === 'nudge') {
    const r = params.r ?? 32, m = mapper(r), end = q.way.at(-1)!, y = (n: number) => m.y(n - r * 0.9)
    return (
      <div className="plot">
        <Board r={r} snap={1} bare handles={[]} label={out.steady ? 'She settles on a new straight line' : 'She turns more and more'}>
          <path d={`M${m.x(0)},${y(0)}V${m.y(r)}`} stroke="var(--ink)" strokeWidth={1.6} strokeDasharray="6 5" />
          <path d={q.way.map((w, i) => `${i ? 'L' : 'M'}${m.x(w.at[0]).toFixed(1)},${y(w.at[1]).toFixed(1)}`).join('')} fill="none" stroke="var(--plot-1)" strokeWidth={2.4} />
          <Craft at={[end.at[0], end.at[1] - r * 0.9, end.h]} m={m} />
        </Board>
        <div className="plot-legend">
          <span><i style={{ background: 'var(--ink)' }} />old course (dashed)</span>
          <span><i style={{ background: 'var(--plot-1)' }} />her way after a nudge, hands off</span>
        </div>
        <Readout p={params} out={out} vals={vals} onVals={setVals} />
      </div>
    )
  }
  // The stream comes from ahead, on the side she slides to. Boat units: 1 is half her length.
  const m = mapper(1.6), a = (s.beta * Math.PI) / 180, flow: [number, number] = [-Math.sin(a), -Math.cos(a)], len = (f: number) => Math.sign(f) * Math.min(1, Math.abs(f) / 28) * 0.85, turn = out.moment, arc = Math.min(1.2, Math.abs(turn) / 22)
  return (
    <div className="plot">
      <Board r={1.6} snap={0.1} bare handles={[]} label={`The hull is turned with ${num(turn, 1)} newton metres`}>
        {[-1.2, -0.6, 0, 0.6, 1.2].map((x) => <g key={x} opacity={0.45}><Arrow r={1.6} from={[x - 1.45 * flow[0], 1.5]} to={[x - 1.05 * flow[0], 1.5 + 0.4 * flow[1]]} color="var(--plot-2)" wide={2} /></g>)}
        <path d={`M${m.x(0)},${m.y(1)}C${m.x(0.34)},${m.y(0.5)} ${m.x(0.3)},${m.y(-0.5)} ${m.x(0.2)},${m.y(-0.95)}H${m.x(-0.2)}C${m.x(-0.3)},${m.y(-0.5)} ${m.x(-0.34)},${m.y(0.5)} ${m.x(0)},${m.y(1)}Z`} fill="var(--plot-1)" fillOpacity={0.2} stroke="var(--plot-1)" strokeWidth={2} />
        {s.fin > 0 && <path d={`M${m.x(0)},${m.y(-0.95)}v${Math.max(6, Math.sqrt(s.fin) * 1.6)}`} stroke="var(--ink)" strokeWidth={5} strokeLinecap="round" />}
        {s.beta !== 0 && <Arrow r={1.6} from={[-Math.sign(out.hull) * 0.08, 0.72]} to={[len(out.hull), 0.72]} color="var(--plot-3)" name="water" />}
        {s.beta !== 0 && <Arrow r={1.6} from={[Math.sign(out.hull) * 0.08, -0.6]} to={[-len(out.hull), -0.6]} color="var(--plot-3)" />}
        {s.fin > 0 && s.beta !== 0 && <Arrow r={1.6} from={[0, -1.1]} to={[-len(out.fin), -1.1]} color="var(--ink)" name="fin" />}
        {arc > 0.03 && <path d={`M${m.x(0)},${m.y(0) - 34}A34,34 0 0 ${turn > 0 ? 1 : 0} ${(m.x(0) + Math.sign(turn) * 34 * Math.sin(arc)).toFixed(1)},${(m.y(0) - 34 * Math.cos(arc)).toFixed(1)}`} fill="none" stroke="var(--ink)" strokeWidth={3.4} strokeLinecap="round" />}
        <circle cx={m.x(0)} cy={m.y(0)} r={4} fill="var(--ink)" />
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-2)' }} />the stream she feels</span>
        <span><i style={{ background: 'var(--plot-3)' }} />what the water does to the hull</span>
        <span><i style={{ background: 'var(--ink)' }} />fin, and what’s left to turn her</span>
      </div>
      <Readout p={params} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
