import { useMemo, useState } from 'react'
import { bearing, fold, meetAt, MEETINGS, type Instant, type MeetSetup, type Ship } from '../engine/road'
import type { Pt } from '../engine/plotModels'
import { Arrow, Board, mapper, SIZE } from './Board'
import { Graph } from './Graph'
import { Craft } from './Quays'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type MeetParams = Omit<MeetSetup, 'sliders'> & {
  sliders?: Slider[]
  /** Lines from you to her at regular moments: do they turn? */
  lines?: boolean
  /** You in the middle, and how she moves as seen from you. */
  rel?: boolean
  panel?: 'bearing' | 'distance'
  /** A circle of the safe distance round you. */
  ring?: boolean
  /** Names the meeting under the picture. */
  name?: boolean
  /** Shores, as polygons. */
  banks?: Pt[][]
  /** Lanes: east, north, direction of traffic. */
  lanes?: [number, number, number][]
  unit?: string
  time?: string
  pace?: number
  /** How large the two are drawn. */
  sizes?: [number, number]
  start?: number
}
const [YOU, HER, RING] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']

/** Two vessels meet on a map. */
export function Meet({ params }: { params: MeetParams }) {
  const { r, at = [0, 0], lines, rel, panel, ring, banks, lanes, unit = 'm', time = 's', pace = 8, sizes = [1, 1.4] } = params, [vals, setVals] = useState(() => startValues(params.sliders ?? [])), key = JSON.stringify(vals)
  const q = useMemo(() => meetAt(params, JSON.parse(key)), [params, key]), [t, controls] = useFilm(q.s.T, pace, params.start ?? 0, time), m = mapper(r), { film, out } = q
  const past = film.filter((f) => f.t <= t + 1e-9), now = past.at(-1)!, c = rel ? ([0, 0] as const) : at, X = (e: number) => m.x(e - c[0]), Y = (n: number) => m.y(n - c[1])
  const spot = (f: Instant, who: 'a' | 'b'): Pt => (rel ? (who === 'a' ? [0, 0] : [f.b[0] - f.a[0], f.b[1] - f.a[1]]) : [f[who][0], f[who][1]])
  const path = (l: Instant[], who: 'a' | 'b') => l.filter((_, i) => i % 4 === 0 || i === l.length - 1).map((f, i) => { const [e, n] = spot(f, who); return `${i ? 'L' : 'M'}${X(e).toFixed(1)},${Y(n).toFixed(1)}` }).join('')
  const beams = lines ? past.filter((f) => film.indexOf(f) % 50 === 0) : [], ship = (s: Ship, p: Pt): [number, number, number] => [p[0] - c[0], p[1] - c[1], (s[2] * Math.PI) / 180], [pa, pb] = [spot(now, 'a'), spot(now, 'b')], near = spot(q.near, 'b')
  const first = bearing(film[0].a, film[0].b), turn = film.map((f): Pt => [f.t, fold(bearing(f.a, f.b) - first)]), far = Math.max(...film.map((f) => f.d)), bar = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1].find((b) => b < 0.62 * r)!
  return (
    <div className="plot">
      <Board r={r} snap={1} bare handles={[]} label={`At the closest they are ${num(out.d, out.d < 10 ? 1 : 0)} ${unit} apart`}>
        {banks?.map((b, i) => <path key={i} d={`M${b.map(([e, n]) => `${X(e)},${Y(n)}`).join('L')}Z`} fill="var(--edge)" stroke="var(--ink-3)" strokeWidth={0.8} />)}
        {lanes?.map(([e, n, h], i) => <Arrow key={i} r={r} from={[e - c[0] - 0.13 * r * Math.sin((h * Math.PI) / 180), n - c[1] - 0.13 * r * Math.cos((h * Math.PI) / 180)]} to={[e - c[0] + 0.13 * r * Math.sin((h * Math.PI) / 180), n - c[1] + 0.13 * r * Math.cos((h * Math.PI) / 180)]} color="var(--ink-3)" wide={2} />)}
        {ring && <circle cx={X(pa[0])} cy={Y(pa[1])} r={q.s.safe * m.k} fill={RING} fillOpacity={0.12} stroke={RING} strokeWidth={1.4} />}
        {beams.map((f) => { const [a, b] = [spot(f, 'a'), spot(f, 'b')]; return <path key={f.t} d={`M${X(a[0])},${Y(a[1])}L${X(b[0])},${Y(b[1])}`} stroke="var(--ink-3)" strokeWidth={1.2} strokeDasharray="4 4" /> })}
        {!rel && <path d={path(film, 'a')} fill="none" stroke={YOU} strokeOpacity={0.3} strokeWidth={2} />}
        <path d={path(film, 'b')} fill="none" stroke={HER} strokeOpacity={0.35} strokeWidth={2} />
        {!rel && <path d={path(past, 'a')} fill="none" stroke={YOU} strokeWidth={2.6} />}
        <path d={path(past, 'b')} fill="none" stroke={HER} strokeWidth={2.6} />
        {rel && <><path d={`M${X(0)},${Y(0)}L${X(near[0])},${Y(near[1])}`} stroke="var(--ink)" strokeWidth={1.6} strokeDasharray="3 3" /><circle cx={X(near[0])} cy={Y(near[1])} r={4} fill="var(--ink)" /></>}
        <Craft at={ship(now.b, pb)} m={m} color={HER} size={sizes[1]} />
        <Craft at={ship(now.a, pa)} m={m} color={YOU} size={sizes[0]} />
        <path d={`M${SIZE - 14 - bar * m.k},${SIZE - 14}h${bar * m.k}`} stroke="var(--ink-3)" strokeWidth={3} />
        <text x={SIZE - 14} y={SIZE - 20} textAnchor="end" className="svg-text halo" fontSize={11}>{bar} {unit}</text>
      </Board>
      {panel === 'bearing' && (
        <Graph x={[0, q.s.T]} y={[-60, 60]} h={130} yLabel="how far her bearing has turned, °" xLabel={time} label="Change of her bearing over time">
          {(f) => <><path d={f.path(turn)} fill="none" stroke={HER} strokeWidth={2.2} strokeOpacity={0.45} /><path d={f.path(turn.filter((p) => p[0] <= t + 1e-9))} fill="none" stroke={HER} strokeWidth={2.6} /><circle cx={f.x(now.t)} cy={f.y(turn[past.length - 1][1])} r={4.5} fill="var(--ink)" /></>}
        </Graph>
      )}
      {panel === 'distance' && (
        <Graph x={[0, q.s.T]} y={[0, far * 1.05]} h={130} yLabel={`distance, ${unit}`} xLabel={time} label="Distance over time">
          {(f) => <><path d={f.path([[0, q.s.safe], [q.s.T, q.s.safe]])} stroke={RING} strokeWidth={1.6} strokeDasharray="5 4" /><path d={f.path(film.map((k): Pt => [k.t, k.d]))} fill="none" stroke="var(--ink)" strokeWidth={2} /><circle cx={f.x(now.t)} cy={f.y(now.d)} r={4.5} fill="var(--ink)" /></>}
        </Graph>
      )}
      <div className="plot-legend">
        <span><i style={{ background: YOU }} />you</span>
        <span><i style={{ background: HER }} />{rel ? 'she, as seen from you' : 'the other'}</span>
        {(ring || panel === 'distance') && <span><i style={{ background: RING }} />safe distance</span>}
        {lines && <span><i style={{ background: 'var(--ink-3)' }} />where you see her (dashed)</span>}
        {params.name && <span>Now: <b>{MEETINGS[out.cls]}</b></span>}
      </div>
      {controls}
      <Readout p={params} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
