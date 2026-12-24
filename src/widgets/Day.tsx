import { useState } from 'react'
import { dayAt, dayMissing, type DaySetup } from '../engine/energy'
import { Goal } from './Goal'
import { num } from './Sliders'

const INK = ['var(--plot-1)', 'var(--gold)', 'var(--plot-2)', 'var(--plot-3)', 'var(--violet)', 'var(--red)', 'var(--ink-3)']
const clock = (h: number) => `${String((h + 6) % 24).padStart(2, '0')}`
/** Twenty-four hours to fill in. Choose an activity, then tap the hours it takes; a drag paints several. */
export function Day({ params: p }: { params: DaySetup }) {
  const [hours, setHours] = useState(p.start), [brush, setBrush] = useState(0), [down, setDown] = useState(false), d = dayAt(p, hours), missing = dayMissing(p, hours), solved = !missing.length
  const paint = (h: number) => { if (!p.locked?.includes(h)) setHours((o) => o.map((v, k) => (k === h ? brush : v))) }
  const under = (e: React.PointerEvent) => { const t = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.dataset?.hour; if (t !== undefined) paint(Number(t)) }
  return (
    <div className="plot">
      <div className="chips" role="group" aria-label="What to fill in" style={{ marginBottom: 10 }}>
        {p.acts.map((a, i) => <button key={a.name} type="button" className="chip" aria-pressed={brush === i} onClick={() => setBrush(i)}><i aria-hidden="true" style={{ display: 'inline-block', width: 11, height: 11, borderRadius: 4, marginRight: 6, background: INK[i] }} />{a.name} <span style={{ opacity: 0.75 }}>{num(a.met, 1)}</span></button>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 4, touchAction: 'none' }} onPointerMove={(e) => down && under(e)} onPointerUp={() => setDown(false)} onPointerLeave={() => setDown(false)}>
        {hours.map((a, h) => { const shut = p.locked?.includes(h); return (
          <button key={h} type="button" data-hour={h} disabled={shut} aria-label={`${clock(h)} o’clock: ${p.acts[a].name}`} onPointerDown={(e) => { (e.target as HTMLElement).releasePointerCapture?.(e.pointerId); setDown(true); paint(h) }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); paint(h) } }}
            style={{ height: 42, padding: 0, borderRadius: 9, border: `2px solid ${INK[a]}`, background: `color-mix(in srgb, ${INK[a]} 26%, var(--surface))`, color: 'var(--ink)', fontSize: 12, fontWeight: 700, opacity: 1 }}><span data-hour={h}>{clock(h)}</span></button>
        ) })}
      </div>
      <div className="plot-legend" style={{ marginTop: 10 }}>{p.acts.map((a, i) => <span key={a.name}><i style={{ background: INK[i] }} />{a.name} {d.count[i]} h</span>)}</div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        <div><span>The day <b>{num(Math.round(d.kcal / 10) * 10, 0)} kcal</b></span><span>Level <b>{num(d.pal, 2)}</b></span></div>
        <div><span>{solved ? p.done : `Still to do: ${missing.slice(0, 2).join(', ')}.`}</span></div>
      </div>
    </div>
  )
}
