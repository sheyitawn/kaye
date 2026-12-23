import { useMemo, useState } from 'react'
import { oval, postsTie, slamAt, slamRun, slamSolved, type SlamSetup } from '../engine/drawmap'
import type { Pose } from '../engine/where'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { Craft } from './Quays'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type SlamParams = Omit<SlamSetup, 'sliders'> & { sliders?: Slider[]; /** Shows how closely the landmarks are tied to each other. */ table?: boolean; read?: ('boat' | 'worst' | 'tied' | 'marks')[] }

/** A round trip among landmarks nobody has mapped: the boat draws them while she loses herself, until she meets an old one again. */
export function Slam({ params }: { params: SlamParams }) {
  const { r, read = ['boat', 'worst'] } = params, [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const key = JSON.stringify({ ...set, k: 0 }), run = useMemo(() => slamRun(params, JSON.parse(key)), [params, key]), q = slamAt(params, set, run), m = mapper(r)
  const ring = (P: number[][], i: number, x: number, y: number, color: string, name: string | number) => { const o = oval(P, i); return <ellipse key={name} cx={m.x(x)} cy={m.y(y)} rx={Math.max(1.5, 2 * o.long * m.k)} ry={Math.max(1.5, 2 * o.short * m.k)} transform={`rotate(${(-o.turn * 180) / Math.PI} ${m.x(x)} ${m.y(y)})`} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={1.8} /> }
  const line = (pts: number[][]) => pts.map((p, i) => `${i ? 'L' : 'M'}${m.x(p[0]).toFixed(1)},${m.y(p[1]).toFixed(1)}`).join('')
  const past = run.slice(0, q.k + 1), n = q.marks.length, c = Math.min(16, 230 / Math.max(1, n))
  const say = { boat: ['spread of the boat', `${num(q.boat.long, 2)} m`], worst: ['worst landmark', `${num(q.worst, 2)} m`], tied: ['landmarks tied to each other', num(q.tied, 2)], marks: ['landmarks on the chart', String(n)] } as const
  return (
    <div className="plot">
      <Board r={r} snap={1} bare handles={[]} label={`After ${q.k} steps the boat is known to ${num(q.boat.long, 2)} metres, the worst of ${n} landmarks to ${num(q.worst, 2)}`}>
        <path d={line(past.map((f) => f.at))} fill="none" stroke="var(--ink-3)" strokeWidth={1.6} strokeDasharray="4 4" />
        <path d={line(past.map((f) => f.m))} fill="none" stroke="var(--plot-1)" strokeWidth={1.8} />
        {params.marks.map(([x, y], i) => <path key={i} d={`M${m.x(x) - 4},${m.y(y)}h8m-4,-4v8`} stroke="var(--ink)" strokeWidth={2} />)}
        {q.q.saw.map((i) => <path key={i} d={line([q.q.at, params.marks[i]])} stroke="var(--ink-3)" strokeWidth={1} />)}
        {q.marks.map((k, i) => ring(q.q.P, 3 + 2 * i, k.at[0], k.at[1], k.id >= 100 ? 'var(--plot-3)' : 'var(--plot-2)', k.id))}
        {ring(q.q.P, 0, q.q.m[0], q.q.m[1], 'var(--plot-1)', 'boat')}
        <Craft at={q.q.at} m={m} />
        <Craft at={[q.q.m[0], q.q.m[1], q.q.m[2]] as Pose} m={m} color="var(--plot-1)" ghost />
      </Board>
      {params.table && n > 0 && (
        <svg viewBox={`0 0 340 ${n * c + 8}`} role="img" aria-label="How closely each two landmarks are tied">
          {q.marks.flatMap((_, i) => q.marks.map((_, j) => <rect key={`${i} ${j}`} x={(340 - n * c) / 2 + j * c + 0.4} y={4 + i * c + 0.4} width={c - 0.8} height={c - 0.8} fill="var(--plot-2)" fillOpacity={0.06 + 0.9 * (i === j ? 1 : (Math.abs(postsTie(q.q.P, 3 + 2 * i, 3 + 2 * j)) + Math.abs(postsTie(q.q.P, 4 + 2 * i, 4 + 2 * j))) / 2)} />))}
        </svg>
      )}
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink)' }} />real: boat, way (dashed), landmarks (+)</span>
        <span><i style={{ background: 'var(--plot-1)' }} />where she thinks she is</span>
        <span><i style={{ background: 'var(--plot-2)' }} />landmarks on her chart</span>
        {q.marks.some((k) => k.id >= 100) && <span><i style={{ background: 'var(--plot-3)' }} />drawn a second time</span>}
        {params.table && <span>table: the stronger, the more closely tied</span>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={slamSolved(params, set, run)} />
        <div>{read.map((k) => <span key={k}>{say[k][0]} <b>{say[k][1]}</b></span>)}</div>
      </div>
    </div>
  )
}
