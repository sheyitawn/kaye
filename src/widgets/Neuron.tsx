import { useState } from 'react'
import { CASES, neuronAt, type NeuronSetup } from '../engine/netPics'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type NeuronParams = Omit<NeuronSetup, 'sliders'> & { sliders?: Slider[] }
const short = (v: number) => num(v, Number.isInteger(v) ? 0 : 1)

/** One neuron, or two and a third behind them: yes or no for each of the four cases. Tap an input, or a case. */
export function Neuron({ params: p }: { params: NeuronParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), [on, setOn] = useState(3), { s, rows, out } = neuronAt(p, vals), now = rows[on], x = CASES[on]
  const wire = (x1: number, y1: number, x2: number, y2: number, w: number, live: boolean, t = 0.42) => <g key={`${x1} ${y1} ${x2} ${y2}`}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={w > 0 ? 'var(--plot-1)' : w < 0 ? 'var(--plot-2)' : 'var(--edge)'} strokeWidth={1.2 + 1.8 * Math.abs(w)} strokeOpacity={live ? 1 : 0.3} /><text x={x1 + t * (x2 - x1)} y={y1 + t * (y2 - y1) - 5} textAnchor="middle" className="svg-text halo" fontSize={12} fontWeight={700}>{short(w)}</text></g>
  const cell = (cx: number, cy: number, z: number, b: number, y: number, name?: string) => <g><circle cx={cx} cy={cy} r={24} fill={y ? 'var(--plot-1)' : 'var(--surface-2)'} stroke="var(--ink-3)" strokeWidth={1.6} /><text x={cx} y={cy + 5} textAnchor="middle" fontSize={14} fontWeight={800} style={{ fill: y ? 'var(--surface)' : 'var(--ink)' }}>{short(z)}</text><text x={cx} y={cy + 39} textAnchor="middle" className="svg-text halo" fontSize={11}>{name ?? `start ${short(b)}`}</text></g>
  const flip = (i: 0 | 1) => setOn(i === 0 ? on ^ 2 : on ^ 1), [ox, oy] = p.two ? [285, 82] : [230, 82]
  return (
    <div className="plot">
      <svg viewBox="0 0 340 168" role="group" aria-label={`${p.names[0]} ${x[0] ? 'yes' : 'no'}, ${p.names[1]} ${x[1] ? 'yes' : 'no'}: ${p.says} ${now.y ? 'yes' : 'no'}`}>
        {p.two ? <>{wire(44, 36, 165, 36, s.a1, !!x[0], 0.4)}{wire(44, 128, 165, 36, s.a2, !!x[1], 0.25)}{wire(44, 36, 165, 128, s.c1, !!x[0], 0.25)}{wire(44, 128, 165, 128, s.c2, !!x[1], 0.4)}{wire(165, 36, ox, oy, s.v1, !!now.h[0], 0.52)}{wire(165, 128, ox, oy, s.v2, !!now.h[1], 0.52)}{cell(165, 36, now.hz[0], s.ab, now.h[0])}{cell(165, 126, now.hz[1], s.cb, now.h[1])}</> : <>{wire(44, 36, ox, oy, s.w1, !!x[0], 0.5)}{wire(44, 128, ox, oy, s.w2, !!x[1], 0.5)}</>}
        {cell(ox, oy, now.z, p.two ? s.vb : s.b, now.y)}
        {([0, 1] as const).map((i) => <g key={i} role="button" tabIndex={0} aria-label={`${p.names[i]}: ${x[i] ? 'yes' : 'no'}. Tap to switch.`} style={{ cursor: 'pointer' }} onClick={() => flip(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(i) } }}><circle cx={44} cy={i ? 128 : 36} r={21} fill={x[i] ? 'var(--gold)' : 'var(--surface-2)'} stroke="var(--ink-3)" strokeWidth={1.6} /><text x={44} y={(i ? 128 : 36) + 5} textAnchor="middle" fontSize={15} fontWeight={800} style={{ fill: x[i] ? '#2e2a29' : 'var(--ink)' }}>{x[i]}</text><text x={6} y={i ? 164 : 11} className="svg-text halo" fontSize={11}>{p.names[i]}</text></g>)}
        <text x={334} y={18} textAnchor="end" className="svg-text halo" fontSize={12} fontWeight={700}>{p.says}: {now.y ? 'yes' : 'no'}</text>
      </svg>
      <svg viewBox="0 0 340 74" role="group" aria-label={`${out.right} of 4 cases right`}>
        {rows.map((r, i) => <g key={i} role="button" tabIndex={0} aria-label={`Case ${r.x.join(' and ')}: says ${r.y ? 'yes' : 'no'}, wanted ${r.want ? 'yes' : 'no'}`} style={{ cursor: 'pointer' }} onClick={() => setOn(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOn(i) } }}>
          <rect x={3 + 85 * i} y={3} width={78} height={68} rx={9} fill="var(--surface-2)" stroke={i === on ? 'var(--ink)' : 'var(--edge)'} strokeWidth={i === on ? 2 : 1.2} />
          <text x={42 + 85 * i} y={20} textAnchor="middle" fontSize={13} fontWeight={800} style={{ fill: 'var(--ink)' }}>{r.x[0]} and {r.x[1]}</text>
          <text x={42 + 85 * i} y={38} textAnchor="middle" className="svg-text" fontSize={11}>wanted {r.want ? 'yes' : 'no'}</text>
          <text x={42 + 85 * i} y={58} textAnchor="middle" fontSize={13} fontWeight={800} style={{ fill: r.y === r.want ? 'var(--green)' : 'var(--red)' }}>{r.y ? 'yes' : 'no'} {r.y === r.want ? '✓' : '✗'}</text>
        </g>)}
      </svg>
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
