import { useState } from 'react'
import { SHOTS, squeezeAt, type SqueezeSetup } from '../engine/seeMore'
import { Readout } from './Readout'
import { Shot } from './Shot'
import { num, startValues, type Slider } from './Sliders'

export type SqueezeParams = Omit<SqueezeSetup, 'sliders'> & { sliders?: Slider[] }

/** A picture goes through a narrow door of a few numbers and is rebuilt. It has only ever seen standing bottles. */
export function Squeeze({ params: p }: { params: SqueezeParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), [of, setOf] = useState(0), { s, codes, back, errors, out } = squeezeAt(p, vals, of), top = Math.max(...codes.map(Math.abs), 1), far = Math.max(...errors, s.bar) * 1.05
  return (
    <div className="plot">
      <div className="chips" style={{ margin: '8px 0' }}>{SHOTS.map((q, i) => <button key={q.name} type="button" className="chip" aria-pressed={of === i} onClick={() => setOf(i)}>{q.name}</button>)}</div>
      <svg viewBox="0 0 340 134" role="img" aria-label={`Rebuilt with an error of ${num(out.error, 0)}`}>
        <Shot at={SHOTS[of].at} size={112} x={3} y={3} /><Shot at={back} size={112} x={225} y={3} />
        {codes.map((c, i) => { const h = 112 / Math.max(6, codes.length); return <rect key={i} x={c < 0 ? 170 + (44 * c) / top : 170} y={3 + i * h + 56 - (codes.length * h) / 2} width={(44 * Math.abs(c)) / top} height={h - 1.6} rx={2} fill={c < 0 ? 'var(--plot-2)' : 'var(--plot-3)'} /> })}
        <line x1={170} x2={170} y1={3} y2={115} stroke="var(--ink-3)" />
        <text x={3} y={129} className="svg-text" fontSize={11}>in</text><text x={170} y={129} textAnchor="middle" className="svg-text" fontSize={11}>{codes.length} number{codes.length === 1 ? '' : 's'}</text><text x={337} y={129} textAnchor="end" className="svg-text" fontSize={11}>rebuilt</text>
      </svg>
      <svg viewBox={`0 0 340 ${errors.length * 19 + 6}`} role="img" aria-label="How badly each picture is rebuilt">
        {errors.map((e, i) => <g key={i}><text x={3} y={14 + 19 * i} fontSize={11.5} fontWeight={i === of ? 800 : 500} style={{ fill: 'var(--ink)' }}>{SHOTS[i].name}</text><rect x={100} y={4 + 19 * i} width={(200 * e) / far} height={13} rx={3} fill={e > s.bar ? 'var(--red)' : 'var(--plot-2)'} /><text x={105 + (200 * e) / far} y={15 + 19 * i} fontSize={11.5} fontWeight={700} style={{ fill: 'var(--ink)' }}>{num(e, 0)}</text></g>)}
        <line x1={100 + (200 * s.bar) / far} x2={100 + (200 * s.bar) / far} y1={0} y2={errors.length * 19 + 4} stroke="var(--ink)" strokeWidth={1.6} strokeDasharray="4 3" />
      </svg>
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
