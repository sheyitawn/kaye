import { useState } from 'react'
import { mealAt, mealSolved, type Kind, type MealSetup } from '../engine/food'
import { Goal } from './Goal'
import { num, withUnit } from './Sliders'

const INK: Record<Kind, string> = { starch: 'var(--gold)', plant: 'var(--plot-1)', protein: 'var(--plot-2)', fat: 'var(--plot-3)', sweet: 'var(--violet)', mixed: 'var(--ink-3)' }
const NAME: Record<Kind, string> = { starch: 'starchy', plant: 'vegetable or fruit', protein: 'protein food', fat: 'fat or oil', sweet: 'sweet', mixed: 'mixed dish' }
const GROUP = ['', 'var(--plot-2)', 'var(--gold)', 'var(--plot-3)', 'var(--plot-1)'], GROUPS = ['', '1 hardly processed', '2 for cooking', '3 processed', '4 ultra-processed']
const R = 88, CX = 170, CY = 122
/** The name on the plate: short enough to stand beside it. */
const tag = (name: string) => { const s = name.split(',')[0], last = s.split(' ').pop()!; return s.length > 13 ? last[0].toUpperCase() + last.slice(1) : s }

/** A plate you fill. Its picture shares out the weight or the energy, and the numbers follow. */
export function Meal({ params: p }: { params: MealSetup }) {
  const [n, setN] = useState<Record<string, number>>(() => Object.fromEntries(p.rows.map((r) => [r.id, r.n ?? 0]))), [by, setBy] = useState<'g' | 'kcal'>(p.by ?? 'g')
  const { rows, out } = mealAt(p, n), whole = out[by], ink = (r: (typeof rows)[number]) => (p.nova ? GROUP[r.nova ?? 1] : INK[r.food.kind]), name = (r: (typeof rows)[number]) => r.name ?? r.food.name
  const parts = rows.filter((r) => r[by] > 0).sort((a, b) => (p.nova ? (a.nova ?? 1) - (b.nova ?? 1) : 0)).map((r, i, l) => ({ r, from: l.slice(0, i).reduce((s, q) => s + q[by], 0) / whole, part: r[by] / whole }))
  const add = (r: (typeof rows)[number], d: number) => setN((o) => ({ ...o, [r.id]: Math.max(r.min ?? 0, Math.min(r.max, o[r.id] + d)) }))
  const at = (q: number, k = R) => `${(CX + k * Math.sin(2 * Math.PI * q)).toFixed(1)},${(CY - k * Math.cos(2 * Math.PI * q)).toFixed(1)}`
  const keys = p.nova ? [...new Set(rows.map((r) => r.nova ?? 1))].sort().map((k) => [GROUP[k], GROUPS[k]]) : [...new Set(rows.map((r) => r.food.kind))].map((k) => [INK[k], NAME[k]])
  return (
    <div className="plot">
      <div className="segmented" role="group" aria-label="What the plate shows">
        {(['g', 'kcal'] as const).map((k) => <button key={k} type="button" aria-pressed={by === k} onClick={() => setBy(k)}>{k === 'g' ? 'By weight' : 'By energy'}</button>)}
      </div>
      <svg viewBox="0 0 340 246" role="img" aria-label={parts.map((q) => `${name(q.r)} ${num(100 * q.part, 0)}%`).join(', ') || 'An empty plate'}>
        <circle cx={CX} cy={CY} r={R + 11} fill="var(--surface-2)" stroke="var(--edge)" strokeWidth={2} />
        {parts.map(({ r, from, part }) => (part > 0.9995 ? <circle key={r.id} cx={CX} cy={CY} r={R} fill={ink(r)} /> : <path key={r.id} d={`M${CX},${CY}L${at(from)}A${R},${R} 0 ${part > 0.5 ? 1 : 0} 1 ${at(from + part)}Z`} fill={ink(r)} stroke="var(--surface-2)" strokeWidth={2} />))}
        {parts.filter((q) => q.part >= 0.05).map(({ r, from, part }) => { const m = from + part / 2, right = m < 0.5, [x, y0] = at(m, R + 14).split(',').map(Number), y = y0 - 5 - 9 * Math.cos(2 * Math.PI * m); return <g key={r.id}><text x={x} y={y + 3} textAnchor={right ? 'start' : 'end'} className="svg-text halo" fontSize={11.5} fontWeight={800}>{num(100 * part, 0)}%</text><text x={x} y={y + 15} textAnchor={right ? 'start' : 'end'} className="svg-text halo" fontSize={10}>{tag(name(r))}</text></g> })}
        {!parts.length && <text x={CX} y={CY + 4} textAnchor="middle" className="svg-text" fontSize={13}>an empty plate</text>}
      </svg>
      <div className="plot-legend">{keys.map(([c, t]) => <span key={t}><i style={{ background: c, width: 9, height: 9, borderRadius: 9 }} />{t}</span>)}</div>
      <div className="meal-rows">
        {rows.map((r) => (
          <div key={r.id} className="row between meal-row">
            <span className="small"><b>{name(r)}</b><br />{r.unit}, {num(r.one, 0)} {r.ml ? 'ml' : 'g'}</span>
            <span className="row" style={{ gap: 6 }}>
              <button type="button" className="btn small ghost" aria-label={`Less ${name(r)}`} disabled={r.n <= (r.min ?? 0)} onClick={() => add(r, -1)}>−</button>
              <b className="meal-n" aria-live="polite">{r.n}</b>
              <button type="button" className="btn small ghost" aria-label={`More ${name(r)}`} disabled={r.n >= r.max} onClick={() => add(r, 1)}>+</button>
            </span>
          </div>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={mealSolved(p, n)} />
        <div>{(p.read ?? [{ out: 'g', label: 'weight', unit: 'g', digits: 0 }, { out: 'kcal', label: 'energy', unit: 'kcal', digits: 0 }]).map((q) => <span key={q.out}>{q.label} <b>{withUnit(num(out[q.out], q.digits ?? 0), q.unit)}</b></span>)}</div>
      </div>
    </div>
  )
}
