import { useMemo, useState } from 'react'
import { FOLLOW, followAt, legOf, manyTrips, type FollowSetup, type Moment } from '../engine/sea'
import type { Pt } from '../engine/plotModels'
import { Arrow, Board, mapper } from './Board'
import { Graph } from './Graph'
import { Craft } from './Quays'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type FollowParams = Omit<FollowSetup, 'sliders'> & { sliders?: Slider[]; /** Shows the distance from the line over time as well. */ panel?: number; /** The same trip many times. */ many?: boolean; /** Circles round the waypoints. */ rings?: boolean; pace?: number }

/** A boat follows a line on a map, by a rule for where to point. */
export function Follow({ params }: { params: FollowParams }) {
  const { r, at = [0, 0], pts, panel, many, rings, pace = 6 } = params, [vals, setVals] = useState(() => startValues(params.sliders ?? []))
  const s = { ...FOLLOW, ...params.set, ...vals }, key = JSON.stringify(vals)
  const one = useMemo(() => (many ? null : followAt(params, { ...params.set, ...JSON.parse(key) })), [params, key, many]), lot = useMemo(() => (many ? manyTrips(params, JSON.parse(key)) : null), [params, key, many])
  const film = one?.film ?? [], [t, controls] = useFilm(film.at(-1)?.t ?? s.T, pace, 1e9), m = mapper(r)
  const X = (e: number) => m.x(e - at[0]), Y = (n: number) => m.y(n - at[1]), line = (l: Pt[]) => l.map((q, i) => `${i ? 'L' : 'M'}${X(q[0]).toFixed(1)},${Y(q[1]).toFixed(1)}`).join('')
  const past = film.filter((q) => q.t <= t + 1e-6), now: Moment | undefined = past.at(-1), g = now && legOf(pts[now.leg], pts[now.leg + 1], now.e, now.n)
  const aim: Pt | null = g && s.law > 0 && s.law < 4 ? [pts[now.leg][0] + (g.s + s.delta) * Math.sin(g.pi), pts[now.leg][1] + (g.s + s.delta) * Math.cos(g.pi)] : null
  const bar = r > 60 ? 20 : r > 25 ? 10 : 5, flow = Math.min(0.42 * r, 0.6 * r * s.current)
  return (
    <div className="plot">
      <Board r={r} snap={1} bare handles={[]} label={lot ? `${num(lot.out.ok, 0)}% of the trips stay within the limit` : `The boat ends ${num(one!.out.end, 1)} metres beside the line`}>
        {rings && pts.slice(1, -1).map((q, i) => <circle key={i} cx={X(q[0])} cy={Y(q[1])} r={s.R * m.k} fill="var(--plot-2)" fillOpacity={0.14} stroke="var(--plot-2)" strokeOpacity={0.6} />)}
        <path d={line(pts)} fill="none" stroke="var(--ink)" strokeWidth={1.8} strokeDasharray="6 5" />
        {pts.map((q, i) => <circle key={i} cx={X(q[0])} cy={Y(q[1])} r={3.6} fill="var(--ink)" />)}
        {lot?.trips.map((q, i) => <path key={i} d={line(q.film.filter((_, k) => k % 3 === 0).map((c) => [c.e, c.n]))} fill="none" stroke={q.ok ? 'var(--plot-1)' : 'var(--plot-3)'} strokeOpacity={q.ok ? 0.4 : 0.8} strokeWidth={1.3} />)}
        {one && <path d={line(film.map((q) => [q.e, q.n]))} fill="none" stroke="var(--plot-1)" strokeOpacity={0.3} strokeWidth={2} />}
        {one && <path d={line(past.map((q) => [q.e, q.n]))} fill="none" stroke="var(--plot-1)" strokeWidth={2.4} />}
        {now && s.law === 5 && <circle cx={X(now.e)} cy={Y(now.n)} r={s.delta * m.k} fill="none" stroke="var(--plot-2)" strokeWidth={1.4} />}
        {now && aim && <path d={`M${X(now.e)},${Y(now.n)}L${X(aim[0])},${Y(aim[1])}`} stroke="var(--plot-2)" strokeWidth={1.6} />}
        {aim && <circle cx={X(aim[0])} cy={Y(aim[1])} r={4.5} fill="var(--plot-2)" stroke="var(--surface)" strokeWidth={1.4} />}
        {now && <Craft at={[now.e - at[0], now.n - at[1], now.h]} m={m} />}
        {s.current > 0 && <Arrow r={r} from={[-0.72 * r - (flow / 2) * Math.sin((s.toward * Math.PI) / 180), 0.76 * r - (flow / 2) * Math.cos((s.toward * Math.PI) / 180)]} to={[-0.72 * r + (flow / 2) * Math.sin((s.toward * Math.PI) / 180), 0.76 * r + (flow / 2) * Math.cos((s.toward * Math.PI) / 180)]} color="var(--plot-3)" />}
        <path d={`M${m.x(0.94 * r) - bar * m.k},${m.y(-0.93 * r)}h${bar * m.k}`} stroke="var(--ink-3)" strokeWidth={3} />
        <text x={m.x(0.94 * r)} y={m.y(-0.93 * r) - 6} textAnchor="end" className="svg-text halo" fontSize={11}>{bar} m</text>
      </Board>
      {panel && one && (
        <Graph x={[0, film.at(-1)!.t]} y={[-panel, panel]} h={120} yLabel="beside the line, m" xLabel="s" label="Distance from the line over time">
          {(f) => <><path d={f.path(film.map((q): Pt => [q.t, q.y]))} fill="none" stroke="var(--plot-1)" strokeWidth={2.2} /><circle cx={f.x(now!.t)} cy={f.y(now!.y)} r={4.5} fill="var(--ink)" /></>}
        </Graph>
      )}
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink)' }} />wished line (dashed)</span>
        <span><i style={{ background: 'var(--plot-1)' }} />{lot ? 'trips that stay close' : 'where she goes'}</span>
        {lot && <span><i style={{ background: 'var(--plot-3)' }} />too far off, or never there</span>}
        {(aim || (one && s.law === 5) || rings) && <span><i style={{ background: 'var(--plot-2)' }} />{s.law === 5 ? 'her circle' : rings && !aim ? 'here she turns to the next' : 'the point she aims at'}</span>}
        {s.current > 0 && !lot && <span><i style={{ background: 'var(--plot-3)' }} />current</span>}
      </div>
      {one && controls}
      <Readout p={params} out={(one ?? lot!).out} vals={vals} onVals={setVals} />
    </div>
  )
}
