import { useState } from 'react'
import { toteAt, toteFits, toteSolved, toteStart, type ToteSetup } from '../engine/water'
import { Goal } from './Goal'
import { num, withUnit } from './Sliders'

/** A day made of portions: every sum has a bar, and a stretch of it where it should end. */
export function Tote({ params: p }: { params: ToteSetup }) {
  const [n, setN] = useState(() => toteStart(p)), out = toteAt(p, n), solved = toteSolved(p, n)
  const add = (i: number, d: number) => setN(n.map((v, k) => (k === i ? Math.max(p.rows[i].min ?? 0, Math.min(p.rows[i].max, v + d)) : v)))
  return (
    <div className="plot">
      <div style={{ display: 'grid', gap: 9, marginBottom: 12 }}>
        {p.sums.map((s) => {
          const v = out[s.out], fits = toteFits(s, v), at = (x: number) => `${Math.min(100, Math.max(0, (100 * x) / s.top))}%`, lo = s.lo ?? 0, hi = Math.min(s.hi ?? s.top, s.top), over = s.hi !== undefined && v > s.hi + 1e-9
          return (
            <div key={s.out}>
              <div className="row between small"><span>{s.label}</span><b>{withUnit(num(v, s.digits ?? 0), s.unit)}{s.lo !== undefined || s.hi !== undefined ? (fits ? ' ✓' : over ? ', too much' : ', too little') : ''}</b></div>
              <div style={{ position: 'relative', height: 16, borderRadius: 8, background: 'var(--surface-2)', border: '1px solid var(--line)', overflow: 'hidden' }}>
                {(s.lo !== undefined || s.hi !== undefined) && <i style={{ position: 'absolute', left: at(lo), width: `calc(${at(hi)} - ${at(lo)})`, top: 0, bottom: 0, background: 'var(--soft-blue)', borderLeft: lo > 0 ? '2px solid var(--plot-1)' : 0, borderRight: s.hi !== undefined ? '2px solid var(--plot-1)' : 0 }} />}
                <i style={{ position: 'absolute', left: 0, width: at(v), top: 4, bottom: 4, borderRadius: 4, background: over ? 'var(--red)' : 'var(--gold)', transition: 'width 0.3s' }} />
              </div>
            </div>
          )
        })}
      </div>
      <div className="meal-rows">
        {p.rows.map((r, i) => (
          <div key={r.name} className="row between meal-row">
            <span className="small"><b>{r.name}</b><br />{r.unit}</span>
            <span className="row" style={{ gap: 6 }}>
              <button type="button" className="btn small ghost" aria-label={`Less ${r.name}`} disabled={n[i] <= (r.min ?? 0)} onClick={() => add(i, -1)}>−</button>
              <b className="meal-n" aria-live="polite">{n[i]}</b>
              <button type="button" className="btn small ghost" aria-label={`More ${r.name}`} disabled={n[i] >= r.max} onClick={() => add(i, 1)}>+</button>
            </span>
          </div>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        {solved && p.done && <div><span>{p.done}</span></div>}
      </div>
    </div>
  )
}
