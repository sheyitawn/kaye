import { useState } from 'react'
import { SEA, seasAt, seasSolved, type SeasSetup } from '../engine/water'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type SeasParams = Omit<SeasSetup, 'sliders'> & { sliders: Slider[]; done?: string }
const BASE = 176, PER = 4.1
/** The body as two basins: 28 litres in the cells, 14 outside. The dots are sodium, the needle says how thick the outer sea is. */
export function Seas({ params: p }: { params: SeasParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders)), s = seasAt({ ...p.set, ...vals }), solved = seasSolved(p, vals), hIn = Math.min(160, Math.max(4, s.inside * PER)), hOut = Math.min(160, Math.max(4, (s.outside / 14) * 28 * PER)), y = (c: number) => 166 - ((Math.min(158, Math.max(118, c)) - 118) / 40) * 140, n = Math.round(Math.min(90, (s.conc * s.outside) / 40))
  const dots = Array.from({ length: n }, (_, i) => [130 + 72 * (((i + 1) * 0.7548777) % 1), BASE - 5 - (hOut - 11) * (((i + 1) * 0.5698403) % 1)])
  const sea = (x: number, w: number, h: number, base: number, name: string, l: number, tint: string) => (
    <g>
      <path d={`M${x},14V${BASE}H${x + w}V14`} fill="var(--surface-2)" stroke="var(--edge)" strokeWidth={3} strokeLinejoin="round" />
      <rect x={x + 2} y={BASE - h} width={w - 4} height={h - 2} fill={tint} style={{ transition: 'y 0.35s, height 0.35s' }} />
      <path d={`M${x - 4},${BASE - base}h${w + 8}`} stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="4 4" />
      <text x={x + w / 2} y={BASE + 16} textAnchor="middle" className="svg-text" fontSize={12.5} fontWeight={700}>{name}</text>
      <text x={x + w / 2} y={BASE + 32} textAnchor="middle" className="svg-text" fontSize={12.5}>{num(l, 1)} l</text>
    </g>
  )
  return (
    <div className="plot">
      <svg viewBox="0 0 340 214" role="img" aria-label={`In the cells ${num(s.inside, 1)} litres, outside them ${num(s.outside, 1)} litres. Sodium ${num(s.conc, 0)}.`}>
        {sea(14, 100, hIn, (SEA.water - SEA.out) * PER, 'in the cells', s.inside, 'color-mix(in srgb, var(--red) 30%, var(--surface))')}
        {sea(126, 82, hOut, 28 * PER, 'outside', s.outside, 'var(--soft-blue)')}
        {dots.map(([x, q], i) => <circle key={i} cx={x} cy={q} r={2.4} fill="var(--gold)" />)}
        <g transform="translate(236 0)">
          <rect width={20} x={0} y={26} height={140} rx={8} fill="var(--surface-2)" stroke="var(--edge)" strokeWidth={2} />
          <rect width={20} x={0} y={y(145)} height={y(135) - y(145)} fill="var(--soft-blue)" stroke="var(--plot-1)" strokeWidth={2} />
          <g style={{ transform: `translateY(${y(s.conc)}px)`, transition: 'transform 0.35s' }}><path d="M-4,0H28l9,-7v14l-9,-7" stroke="var(--red)" fill="var(--red)" strokeWidth={3} strokeLinejoin="round" /><text x={42} y={5} className="svg-text" fontSize={16} fontWeight={800}>{num(s.conc, 0)}</text></g>
          <text x={-6} y={16} className="svg-text" fontSize={12}>too thick</text><text x={-6} y={182} className="svg-text" fontSize={12}>too thin</text>
          <text x={-6} y={204} className="svg-text" fontSize={12.5} fontWeight={700}>sodium</text>
        </g>
      </svg>
      <Readout p={p} out={s} vals={vals} onVals={setVals} solved={solved} />
      {solved && p.done && <div className="plot-read"><div><span>{p.done}</span></div></div>}
    </div>
  )
}
