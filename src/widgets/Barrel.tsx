import { useState } from 'react'
import { barrelAt, barrelSolved, type BarrelSetup, type Stave } from '../engine/protein'
import { Goal } from './Goal'
import { num, withUnit } from './Sliders'

const TAG: Record<Stave, string> = { his: 'His', ile: 'Ile', leu: 'Leu', lys: 'Lys', saa: 'Met', aaa: 'Phe', thr: 'Thr', trp: 'Trp', val: 'Val' }
const TOP = 150, W = 30, X = 35, BASE = 164, high = (part: number) => (Math.min(TOP, part) / TOP) * 138
/** Nine staves, one for each amino acid you can't make. The barrel holds water only up to the shortest. */
export function Barrel({ params: p }: { params: BarrelSetup }) {
  const [n, setN] = useState<Record<string, number>>(() => Object.fromEntries(p.rows.map((r) => [r.id, r.n ?? 0]))), { rows, staves, low, out } = barrelAt(p, n), empty = !out.g, level = empty ? 0 : high(Math.min(100, low.part)), full = BASE - high(100)
  const add = (id: string, max: number, d: number) => setN((o) => ({ ...o, [id]: Math.max(0, Math.min(max, o[id] + d)) }))
  return (
    <div className="plot">
      <svg viewBox="0 0 340 186" role="img" aria-label={empty ? 'An empty barrel' : staves.map((s) => `${s.name} ${num(s.part, 0)}%`).join(', ')}>
        {staves.map((s, k) => <rect key={s.id} x={X + k * W + 1} y={BASE - high(empty ? 0 : s.part)} width={W - 2} height={high(empty ? 0 : s.part)} rx={4} fill={s.id === low.id && !empty ? 'var(--red)' : 'var(--gold)'} opacity={s.id === low.id ? 1 : 0.75} style={{ transition: 'all 0.3s' }} />)}
        <rect x={X} y={BASE - level} width={9 * W} height={level} fill="var(--plot-1)" opacity={0.42} style={{ transition: 'all 0.3s' }} />
        <path d={`M${X - 6},${full}H${X + 9 * W + 4}`} stroke="var(--ink-2)" strokeWidth={1.6} strokeDasharray="5 4" /><text x={X - 9} y={full + 4} textAnchor="end" className="svg-text" fontSize={10}>100</text>
        <path d={`M${X - 5},${BASE}H${X + 9 * W + 5}`} stroke="var(--ink)" strokeWidth={4} strokeLinecap="round" />
        {staves.map((s, k) => <text key={s.id} x={X + (k + 0.5) * W} y={BASE + 15} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={s.id === low.id && !empty ? 800 : 500}>{TAG[s.id]}</text>)}
        {!empty && staves.map((s, k) => <text key={s.id} x={X + (k + 0.5) * W} y={BASE - 6} textAnchor="middle" className="svg-text halo" fontSize={9.5} fontWeight={700}>{num(s.part, 0)}</text>)}
      </svg>
      <div className="meal-rows">
        {rows.map((r) => (
          <div key={r.id} className="row between meal-row">
            <span className="small"><b>{r.name ?? r.food.name}</b><br />{r.unit}, {num(r.g, 0)} g</span>
            <span className="row" style={{ gap: 6 }}>
              <button type="button" className="btn small ghost" aria-label={`Less ${r.name ?? r.food.name}`} disabled={r.n <= 0} onClick={() => add(r.id, r.max, -1)}>−</button>
              <b className="meal-n" aria-live="polite">{r.n}</b>
              <button type="button" className="btn small ghost" aria-label={`More ${r.name ?? r.food.name}`} disabled={r.n >= r.max} onClick={() => add(r.id, r.max, 1)}>+</button>
            </span>
          </div>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={barrelSolved(p, n)} />
        <div><span>shortest <b>{empty ? '–' : `${low.name}, ${num(low.part, 0)}%`}</b></span>{(p.read ?? [{ out: 'p', label: 'protein', unit: 'g', digits: 0 }, { out: 'kcal', label: 'energy', unit: 'kcal', digits: 0 }]).map((q) => <span key={q.out}>{q.label} <b>{withUnit(num(out[q.out], q.digits ?? 0), q.unit)}</b></span>)}</div>
      </div>
    </div>
  )
}
