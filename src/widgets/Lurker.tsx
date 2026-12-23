import { useState } from 'react'
import { lurkerAt, lurkerSolved, type LurkerSetup } from '../engine/studies'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type LurkerParams = Omit<LurkerSetup, 'sliders'> & { sliders: Slider[] }
const C = 14.4
/** A hundred people who do it, a hundred who don't, and a habit that hides behind it. */
export function Lurker({ params: p }: { params: LurkerParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders)), { s, a, b, out } = lurkerAt(p, vals), n = p.names, apart = s.split === 1
  const side = (g: typeof a, x0: number, name: string) => {
    const plain = 100 - g.h, ill = (i: number) => (i < plain ? i < g.ill[0] : i - plain < g.ill[1]), rows = Math.ceil(plain / 10), gap = apart ? 30 : 0
    const at = (i: number): [number, number] => (apart && i >= plain ? [x0 + ((i - plain) % 10) * C, 44 + (rows + Math.floor((i - plain) / 10)) * C + gap] : [x0 + (i % 10) * C, 44 + Math.floor(i / 10) * C])
    return (
      <g key={name}>
        <text x={x0 + 4.5 * C} y={13} textAnchor="middle" className="svg-text" fontSize={12} fontWeight={800}>{name}</text>
        <text x={x0 + 4.5 * C} y={29} textAnchor="middle" className="svg-text" fontSize={11}>{apart ? (plain ? `${n.plain}: ${num(g.low, 0)}%` : '') : `${num(g.all, 1)}% ${n.ill}`}</text>
        {apart && g.h > 0 && <text x={x0 + 4.5 * C} y={44 + rows * C + 17} textAnchor="middle" className="svg-text" fontSize={11}>{n.hidden}: {num(g.high, 0)}%</text>}
        {Array.from({ length: 100 }, (_, i) => { const [x, y] = at(i), hid = i >= plain, sick = ill(i); return <circle key={i} cx={x} cy={y} r={5.2} fill={sick ? 'var(--plot-1)' : hid && apart ? 'var(--surface-2)' : 'var(--surface)'} stroke={sick ? 'var(--plot-1)' : hid && apart ? 'var(--ink-2)' : 'var(--edge)'} strokeWidth={hid && apart ? 1.8 : 1.3} /> })}
      </g>
    )
  }
  return (
    <div className="plot">
      <svg viewBox="0 0 340 228" role="img" aria-label={`${n.did}: ${num(a.all, 1)} percent ${n.ill}. ${n.not}: ${num(b.all, 1)} percent.`}>
        {side(a, 20, n.did)}
        {side(b, 191, n.not)}
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-1)', width: 9, height: 9, borderRadius: 9 }} />{n.ill}</span></div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} solved={p.goal ? lurkerSolved(p, vals) : undefined} />
    </div>
  )
}
