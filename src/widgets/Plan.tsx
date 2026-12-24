import { useState } from 'react'
import { planAt, planSolved, type PlanSetup } from '../engine/energy'
import { Goal } from './Goal'
import { num, Sliders } from './Sliders'

/** A forecast for one made-up person: how much less food, how much more walking, and where that leads. Or no plan at all. */
export function Plan({ params: p }: { params: PlanSetup }) {
  const [v, setV] = useState<Record<string, number>>({ cut: p.cut ?? 0, walk: p.walk ?? 0 }), [no, setNo] = useState(false), w = p.who, a = planAt(p, v as { cut: number; walk: number }), solved = planSolved(p, v as { cut: number; walk: number }, no)
  const [X, Y, W, H] = [40, 26, 280, 112], top = Math.max(3, 1.15 * Math.max(a.high, a.rule)), up = Math.max(0, -1.15 * a.low), x = (k: number) => X + (W * k) / p.weeks, y = (kg: number) => Y + (H * (Math.min(top, kg) + up)) / (top + up)
  const weeks = Array.from({ length: 21 }, (_, i) => (i * p.weeks) / 20), at = (f: 'loss' | 'low' | 'high' | 'rule') => weeks.map((k) => `${x(k).toFixed(1)},${y(planAt({ ...p, weeks: k || 1e-6 }, v as { cut: number; walk: number })[f]).toFixed(1)}`)
  const row = (name: string, value: string) => <span>{name} <b>{value}</b></span>
  return (
    <div className="plot">
      <div className="meal-row" style={{ display: 'block', marginBottom: 8 }}><b>{w.name}</b>, {w.age}, {w.cm} cm, {w.kg} kg. {w.note}</div>
      {!no && <svg viewBox="0 0 340 164" role="img" aria-label={`After ${p.weeks} weeks about ${num(a.loss, 1)} kilograms less, somewhere between ${num(a.low, 1)} and ${num(a.high, 1)}`}>
        <path d={`M${at('low').join('L')}L${at('high').reverse().join('L')}Z`} fill="var(--soft-gold)" />
        <path d={`M${at('rule').join('L')}`} fill="none" stroke="var(--ink-3)" strokeWidth={2} strokeDasharray="5 5" />
        <path d={`M${at('loss').join('L')}`} fill="none" stroke="var(--plot-1)" strokeWidth={3} />
        <path d={`M${X},${y(0)}H${X + W}M${X},${Y}V${Y + H}`} stroke="var(--edge)" strokeWidth={1.5} fill="none" />
        {[0, 0.5, 1].map((q) => <text key={q} x={X - 6} y={y(top * q) + 4} textAnchor="end" className="svg-text" fontSize={11}>{q ? `−${num(top * q, 1)}` : 0}</text>)}
        {y(0) - Y > 16 && <text x={X - 6} y={Y + 4} textAnchor="end" className="svg-text" fontSize={11}>+{num(up, 1)}</text>}
        {[0, 0.5, 1].map((q) => <text key={q} x={X + W * q} y={Y + H + 18} textAnchor={q ? (q === 1 ? 'end' : 'middle') : 'start'} className="svg-text" fontSize={11}>{q ? `week ${num(p.weeks * q, 0)}` : 'today'}</text>)}
        <text x={6} y={12} className="svg-text" fontSize={11}>change in kg</text>
      </svg>}
      {!no && <div className="plot-legend"><span><i style={{ background: 'var(--plot-1)' }} />forecast</span><span><i style={{ background: 'var(--gold)' }} />its range</span><span><i style={{ background: 'var(--ink-3)' }} />the simple rule</span></div>}
      {!no && <Sliders sliders={[{ param: 'cut', label: 'Less food a day', min: 0, max: 1000, step: 50, value: 0, unit: 'kcal' }, { param: 'walk', label: 'More walking a day', min: 0, max: 120, step: 10, value: 0, unit: 'min' }]} values={v} onChange={setV} />}
      <div className="chips" style={{ margin: '10px 0' }}><button type="button" className="chip" aria-pressed={no} onClick={() => setNo(!no)}>{no ? 'Make a plan after all' : 'No plan for this person'}</button></div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        {no ? <div><span>{w.no ? `Right. ${w.no}` : 'Nothing here speaks against a careful plan.'}</span></div> : <>
          <div>{row('Needs about', `${num(Math.round(a.need / 10) * 10, 0)} kcal`)}{row('Eats', `${num(Math.round(a.food / 10) * 10, 0)} kcal`)}</div>
          <div>{row(`After ${p.weeks} weeks`, a.loss < 0.05 ? '0 kg' : `−${num(a.loss, 1)} kg`)}{row('Range', a.low < 0 ? `+${num(-a.low, 1)} to −${num(a.high, 1)} kg` : `−${num(a.low, 1)} to −${num(a.high, 1)} kg`)}</div>
          {a.flags.map((f) => <div key={f}><span><b>Stop.</b> {f}</span></div>)}
          {solved && p.done && <div><span>{p.done}</span></div>}
        </>}
      </div>
    </div>
  )
}
