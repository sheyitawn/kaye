import { useMemo, useState } from 'react'
import { raceAt, raceLand, type RaceSetup } from '../engine/netPics'
import type { P2 } from '../engine/machine'
import { Board, mapper } from './Board'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type RaceParams = Omit<RaceSetup, 'sliders'> & { sliders?: Slider[] }
const REACH = 5, CELLS = 44, INK = ['var(--plot-1)', 'var(--plot-3)', 'var(--gold)', 'var(--violet)', 'var(--ink)', 'var(--red)']
export const NAMES: Record<string, string> = { sgd: 'plain', momentum: 'momentum', nesterov: 'Nesterov', adagrad: 'AdaGrad', rmsprop: 'RMSProp', adam: 'Adam', adamw: 'AdamW' }

/** Several ways to walk downhill, started side by side. */
export function Race({ params: p }: { params: RaceParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, paths, low, out } = raceAt(p, vals), m = mapper(REACH), k = (2 * REACH) / CELLS, [t, film] = useFilm(p.steps, p.steps / 6, p.steps, 'steps'), now = Math.floor(t + 1e-6)
  const tiles = useMemo(() => { const l = Array.from({ length: CELLS * CELLS }, (_, i) => raceLand(p.land, -REACH + ((i % CELLS) + 0.5) * k, -REACH + (Math.floor(i / CELLS) + 0.5) * k, s).loss), lo = Math.min(...l), hi = [...l].sort((a, b) => a - b)[Math.floor(0.93 * l.length)]; return l.map((v) => Math.round(12 * Math.sqrt(Math.min(1, (v - lo) / (hi - lo)))) / 12) }, [p.land, s.ratio, s.tilt]) // eslint-disable-line react-hooks/exhaustive-deps
  const xy = (q: P2) => `${m.x(Math.max(-15, Math.min(15, q[0]))).toFixed(1)},${m.y(Math.max(-15, Math.min(15, q[1]))).toFixed(1)}`
  return (
    <div className="plot">
      <Board r={REACH} snap={0.5} bare label={`After ${now} steps`} handles={[]}>
        <clipPath id="race-clip"><rect x={m.x(-REACH)} y={m.y(REACH)} width={m.x(REACH) - m.x(-REACH)} height={m.y(-REACH) - m.y(REACH)} /></clipPath>
        <g clipPath="url(#race-clip)">
          {tiles.map((v, i) => <rect key={i} x={m.x(-REACH + (i % CELLS) * k)} y={m.y(-REACH + (Math.floor(i / CELLS) + 1) * k)} width={k * m.k} height={k * m.k} shapeRendering="crispEdges" fill="var(--plot-2)" fillOpacity={0.55 * (1 - v)} />)}
          <path d={`M${m.x(low[0]) - 6},${m.y(low[1])}h12m-6,-6v12`} stroke="var(--ink)" strokeWidth={2.4} />
          {paths.map((q, i) => <g key={q.how}><path d={`M${q.path.slice(0, now + 1).map(xy).join('L')}`} fill="none" stroke={INK[i]} strokeWidth={2.2} strokeLinejoin="round" /><circle cx={xy(q.path[now]).split(',')[0]} cy={xy(q.path[now]).split(',')[1]} r={6} fill={INK[i]} stroke="var(--surface)" strokeWidth={2} /></g>)}
          <circle cx={m.x(p.from[0])} cy={m.y(p.from[1])} r={5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
        </g>
      </Board>
      <div className="plot-legend">{paths.map((q, i) => <span key={q.how}><i style={{ background: INK[i] }} />{NAMES[q.how]}: {out[q.how] < 9999 ? <b>there after {out[q.how]}</b> : 'not there'}</span>)}<span>+ the lowest point</span></div>
      {film}
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
