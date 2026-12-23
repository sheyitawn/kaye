import { useMemo, useState } from 'react'
import type { Vec } from '../engine/plane'
import { ashore, scanAt, scanSet, scanSolved, toLand, type ScanSetup } from '../engine/where'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { Craft, Quays } from './Quays'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type ScanParams = Omit<ScanSetup, 'sliders'> & { sliders?: Slider[]; read?: ('miss' | 'behind')[] }

/** A sweep of beams, laid on the map from wherever you think the boat is. */
export function Scan({ params }: { params: ScanParams }) {
  const { map, mode, read = ['miss'] } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [at, setAt] = useState<Vec>([params.start[0], params.start[1]])
  const m = mapper(30), s = scanAt(params, set, at), told = scanSet(params, set).told
  const glow = useMemo(() => {
    if (mode !== 'field') return []
    const c = 1.5, out: { x: number; y: number; v: number }[] = []
    for (let x = -30; x < 30; x += c) for (let y = -30; y < 30; y += c) { if (ashore(map, x + c / 2, y + c / 2)) continue; const v = Math.exp(-0.5 * (toLand(map, x + c / 2, y + c / 2) / told) ** 2); if (v > 0.03) out.push({ x, y, v }) }
    return out
  }, [map, mode, told])
  const factor = Math.max(0, s.behind)
  return (
    <div className="plot">
      <Board r={30} snap={1} bare handles={[{ name: 'the boat', at, color: 'var(--ink)', move: setAt }]} label={`The sweep, laid on the map from here, misses by ${num(s.miss, 1)} metres on average`}>
        <Quays map={map} m={m} />
        {glow.map((g, i) => <rect key={i} x={m.x(g.x)} y={m.y(g.y + 1.5)} width={1.5 * m.k + 0.3} height={1.5 * m.k + 0.3} fill="var(--plot-2)" fillOpacity={0.55 * g.v} />)}
        {s.rays.map((r, i) => {
          const h = s.q[2] + r.a, should = [at[0] + r.d * Math.sin(h), at[1] + r.d * Math.cos(h)]
          return (
            <g key={i}>
              <path d={`M${m.x(at[0])},${m.y(at[1])}L${m.x(r.end[0])},${m.y(r.end[1])}`} stroke="var(--plot-1)" strokeWidth={0.9} strokeOpacity={r.far ? 0.2 : 0.55} />
              {mode === 'beam' && r.miss > 0.6 && <path d={`M${m.x(r.end[0])},${m.y(r.end[1])}L${m.x(should[0])},${m.y(should[1])}`} stroke="var(--plot-3)" strokeWidth={3} strokeOpacity={0.75} />}
              {!r.far && <circle cx={m.x(r.end[0])} cy={m.y(r.end[1])} r={3.4} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={0.8} />}
            </g>
          )
        })}
        <Craft at={s.q} m={m} size={1.3} />
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />the sweep</span>
        {mode === 'beam' ? <span><i style={{ background: 'var(--plot-3)' }} />gap to what the map predicts</span> : <span><i style={{ background: 'var(--plot-2)', opacity: 0.5 }} />near land</span>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={scanSolved(params, set, at)} />
        <div>
          {read.includes('miss') && <span>mean miss <b>{num(s.miss, 1)} m</b></span>}
          {read.includes('behind') && <span>the true place is likelier by a factor of <b>{factor < 4 ? num(10 ** factor, factor < 1 ? 1 : 0) : <>10<sup>{num(factor, 0)}</sup></>}</b></span>}
        </div>
      </div>
    </div>
  )
}
