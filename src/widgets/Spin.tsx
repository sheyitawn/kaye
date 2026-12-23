import { useState } from 'react'
import { on, spinAt, spinSolved, type SpinSetup, type V3 } from '../engine/turns'
import type { Matrix } from '../engine/matrix'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type SpinParams = Omit<SpinSetup, 'sliders'> & { sliders?: Slider[]; /** Also draw the turn whose arrow is the sum of both. */ sum?: boolean }
const [S, C, R] = [300, 150, 122]
const [ON, TWO, SUM] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']
// Seen from the south-west, a bit from above: x to the east, y to the north, z up.
const [YAW, UP] = [0.5, 0.42]
const flat = ([x, y, z]: V3): [number, number, number] => {
  const a = x * Math.cos(YAW) + y * Math.sin(YAW), b = -x * Math.sin(YAW) + y * Math.cos(YAW)
  return [C + R * a, C - R * (z * Math.cos(UP) + b * Math.sin(UP)), b * Math.cos(UP) - z * Math.sin(UP)]
}
const ring = (f: (t: number) => V3) => Array.from({ length: 61 }, (_, i) => flat(f((i * Math.PI) / 30)))
const line = (l: number[][]) => l.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('')

/** A ball in space: shaken turns of one arrow, or a small boat turned twice, both ways round. */
export function Spin({ params }: { params: SpinParams }) {
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const s = spinAt(params, set), doubt = params.mode === 'doubt'
  const boat = (M: Matrix, color: string, wide: number, dash?: string) => {
    const [o, bow, mast, port, star] = ([[0, 0, 0], [0, 0.95, 0], [0, 0, 0.6], [-0.28, -0.5, 0], [0.28, -0.5, 0]] as V3[]).map((v) => flat(on(M, v)))
    return (
      <g stroke={color} strokeWidth={wide} strokeDasharray={dash} strokeLinejoin="round" strokeLinecap="round">
        <path d={`${line([bow, port, star])}Z`} fill={dash ? 'none' : color} fillOpacity={0.18} />
        <path d={line([o, mast])} fill="none" />
        <circle cx={mast[0]} cy={mast[1]} r={3} fill={color} />
      </g>
    )
  }
  const [o, tip, mean] = [flat([0, 0, 0]), flat(s.v), flat(s.mean)]
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label={doubt ? `The average arrow has the length ${num(s.length, 2)}` : `The two results differ by ${num(s.apart, 1)} degrees`} style={{ maxWidth: 300, margin: '0 auto', display: 'block' }}>
        <circle cx={C} cy={C} r={R} fill="var(--line)" fillOpacity={0.25} stroke="var(--ink-3)" strokeWidth={1.3} />
        {[ring((t) => [Math.cos(t), Math.sin(t), 0]), ring((t) => [0, Math.cos(t), Math.sin(t)]), ring((t) => [Math.cos(t), 0, Math.sin(t)])].map((l, i) => <path key={i} d={line(l)} fill="none" stroke="var(--ink-3)" strokeWidth={0.9} strokeOpacity={0.6} />)}
        {([[[0, 1.14, 0], 'north'], [[1.12, 0, 0], 'east'], [[0, 0, 1.12], 'up']] as [V3, string][]).map(([v, t]) => { const q = flat(v); return <text key={t} x={q[0]} y={q[1] + 4} textAnchor="middle" className="svg-text halo" fontSize={11}>{t}</text> })}
        {doubt ? (
          <>
            {s.cloud.map((v, i) => { const q = flat(v); return <circle key={i} cx={q[0]} cy={q[1]} r={2.2} fill={ON} fillOpacity={q[2] > 0 ? 0.22 : 0.6} /> })}
            <path d={line([o, tip])} stroke="var(--ink)" strokeWidth={2.6} />
            <circle cx={tip[0]} cy={tip[1]} r={4} fill="var(--ink)" />
            <path d={line([o, mean])} stroke={SUM} strokeWidth={3.4} />
            <circle cx={mean[0]} cy={mean[1]} r={5} fill={SUM} stroke="var(--surface)" strokeWidth={1.6} />
          </>
        ) : (
          <>
            {boat(s.one, ON, 2.6)}
            {boat(s.other, TWO, 2.6)}
            {params.sum && boat(s.both, SUM, 2, '5 4')}
          </>
        )}
      </svg>
      <div className="plot-legend">
        {doubt ? <><span><i style={{ background: 'var(--ink)' }} />the arrow, turned as planned</span><span><i style={{ background: ON, borderRadius: 9, width: 8, height: 8 }} />with shaken turns</span><span><i style={{ background: SUM }} />their average</span></> : <><span><i style={{ background: ON }} />roll first, then yaw</span><span><i style={{ background: TWO }} />yaw first, then roll</span>{params.sum && <span><i style={{ background: SUM }} />arrows added (dashed)</span>}</>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={spinSolved(params, set)} />
        <div>
          {doubt ? <><span>average arrow, length <b>{num(s.length, 3)}</b></span><span>tips scatter by <b>{num(s.wide, 1)}°</b></span></> : <><span>both orders differ by <b>{num(s.apart, 2)}°</b></span>{params.sum && <span>adding the arrows misses by <b>{num(s.late, 2)}°</b></span>}</>}
        </div>
      </div>
    </div>
  )
}
