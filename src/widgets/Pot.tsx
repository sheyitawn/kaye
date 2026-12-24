import { useState } from 'react'
import { potAt, potSolved, potStart, type PotSetup } from '../engine/small'
import { Goal } from './Goal'
import { num } from './Sliders'

/** A meal, and how much of one mineral in it gets through the wall of the gut. */
export function Pot({ params: p }: { params: PotSetup }) {
  const [pick, setPick] = useState(() => potStart(p)), [last, setLast] = useState<number>(), o = potAt(p, pick), solved = potSolved(p, pick), d = p.digits ?? 1, W = 224
  const long = (v: number) => Math.max(3, Math.min(1, v / p.top) * W)
  const bar = (y: number, v: number, name: string, tint: string, text: string) => (
    <g>
      <text x={86} y={y + 16} textAnchor="end" className="svg-text" fontSize={12.5} fontWeight={700}>{name}</text>
      <rect x={94} y={y} width={W} height={24} rx={8} fill="var(--surface-2)" />
      <rect x={94} y={y} width={long(v)} height={24} rx={8} fill={tint} style={{ transition: 'width 0.35s' }} />
      <text x={long(v) > W - 12 - 7.6 * text.length ? 94 + W - 8 : 94 + long(v) + 7} y={y + 16.5} textAnchor={long(v) > W - 12 - 7.6 * text.length ? 'end' : 'start'} className="svg-text halo" fontSize={13} fontWeight={800}>{text}</text>
    </g>
  )
  return (
    <div className="plot">
      <svg viewBox="0 0 340 74" role="img" aria-label={`${p.what}: ${num(o.plate, 1)} mg on the plate, ${num(o.body, d)} mg gets into the body.`}>
        {bar(6, o.plate, p.names?.plate ?? 'on the plate', 'var(--plot-1)', `${num(o.plate, 1)} mg`)}
        {bar(42, o.body, p.names?.body ?? 'gets in', 'var(--gold)', `${num(o.body, d)} mg = ${num(100 * o.share, 0)}%`)}
      </svg>
      {p.slots.map((s, i) => (
        <div key={s.label} style={{ marginTop: 10 }}>
          <div className="small" style={{ marginBottom: 6 }}><b>{s.label}</b></div>
          <div className="chips">{s.options.map((c, k) => <button key={c.t} type="button" className="chip" aria-pressed={pick[i] === k} onClick={() => { setPick(pick.map((v, j) => (j === i ? k : v))); setLast(i) }}>{c.t}</button>)}</div>
          {last === i && <p role="status" className="small" style={{ margin: '8px 2px 0' }}>{s.options[pick[i]].why}</p>}
        </div>
      ))}
      <div className="plot-read" aria-live="polite" style={{ marginTop: 12 }}>
        <Goal goal={p.goal} solved={solved} />
        {solved && p.done && <div><span>{p.done}</span></div>}
      </div>
    </div>
  )
}
