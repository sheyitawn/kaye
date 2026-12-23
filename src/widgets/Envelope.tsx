import { useState } from 'react'
import { envelopeAt, STATES, type EnvelopeSetup } from '../engine/trust'
import { Chips, plain } from './Chips'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type EnvelopeParams = Omit<EnvelopeSetup, 'sliders'> & { sliders?: Slider[] }
const X = (w: number) => 34 + (w * 300) / 14, Y = (s: number) => 176 - (s * 160) / 500, INK = ['var(--plot-2)', 'var(--gold)', 'var(--violet)', 'var(--red)'], LINE = ['var(--plot-3)', 'var(--plot-1)', 'var(--blue-text)']
/** Wind and sight as a map. Every part has a corner of it where it works; so has the boat as a whole. */
export function Envelope({ params: p }: { params: EnvelopeParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, parts, boat, lost, state, out } = envelopeAt(p, vals)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 206" role="img" aria-label={`Wind ${num(s.wind, 0)}, visibility ${num(s.sight, 0)}: ${STATES[state]}`}>
        <rect x={X(0)} y={Y(500)} width={300} height={160} fill="var(--surface-3)" />
        <rect x={X(0)} y={Y(500)} width={X(boat.wind) - X(0)} height={Y(boat.sight) - Y(500)} fill="var(--plot-2)" fillOpacity={0.24} />
        {parts.map((q, i) => <path key={q.name} d={`M${X(0)},${Y(q.sight) - i}H${X(q.wind) - i}V${Y(500)}`} fill="none" stroke={LINE[i % 3]} strokeWidth={2} strokeDasharray="6 4" opacity={s.broken === i + 1 ? 0.25 : 1} />)}
        <path d={`M${X(s.wind)},${Y(0)}V${Y(s.sight)}H${X(0)}`} fill="none" stroke="var(--ink-3)" strokeDasharray="2 3" />
        <circle cx={X(s.wind)} cy={Y(s.sight)} r={8} fill={INK[state]} stroke="var(--ink)" strokeWidth={2} />
        {[0, 4, 8, 12].map((w) => <text key={w} x={X(w)} y={189} textAnchor="middle" className="svg-text" fontSize={10.5}>{w}</text>)}
        {[100, 300, 500].map((v) => <text key={v} x={30} y={Y(v) + 4} textAnchor="end" className="svg-text" fontSize={10.5}>{v}</text>)}
        <text x={334} y={202} textAnchor="end" className="svg-text" fontSize={11}>wind, m/s</text><text x={X(0) + 6} y={Y(500) + 14} className="svg-text halo" fontSize={11}>visibility, m</text>
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-2)', opacity: 0.4, height: 10 }} />envelope of the boat</span>{parts.map((q, i) => <span key={q.name}><i style={{ background: LINE[i % 3] }} />{q.name}: <b>{lost[i] ? 'out' : 'fine'}</b></span>)}</div>
      <div className="chips" style={{ margin: '8px 0' }} aria-live="polite">{STATES.map((n, i) => <span key={n} className="small" style={{ padding: '4px 10px', borderRadius: 999, border: `2px solid ${INK[i]}`, fontWeight: 800, background: i === state ? INK[i] : 'transparent', color: i === state ? (i === 1 ? '#2e2a29' : 'var(--surface)') : 'var(--ink-2)' }}>{n}</span>)}</div>
      <Chips sliders={p.sliders} vals={vals} onVals={setVals} />
      <Readout p={plain(p)} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
