import { useState } from 'react'
import { culpritSolved, suspects, trouble, type CulpritSetup } from '../engine/gut'
import { Goal } from './Goal'

const [X, ROW, TOP] = [104, 26, 22]
/** A food diary with one culprit in it. Accuse the food that fits every day, or plan the next days so that only one is left. */
export function Culprit({ params: p }: { params: CulpritSetup }) {
  const [tries, setTries] = useState<string[][]>([]), [accused, setAccused] = useState<string>(), [menu, setMenu] = useState<string[]>([]), days = [...p.days, ...tries], left = suspects(p, days), room = p.days.length + (p.plan ?? 0), C = Math.min(34, (336 - X) / room), solved = culpritSolved(p, tries, accused), out = p.plan ? p.plan - tries.length : 0, H = TOP + p.foods.length * ROW + 26
  const off = accused && !solved ? days.flatMap((d, i) => (d.includes(accused) !== trouble(p, d) ? [i + 1] : [])) : []
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${H}`} role="group" aria-label="What was eaten on each day, and how it went">
        {days.map((d, i) => { const x = X + (i + 0.5) * C, bad = trouble(p, d); return <g key={i}><rect x={x - C / 2 + 1} y={TOP - 4} width={C - 2} height={H - TOP + 2} rx={6} fill={bad ? 'color-mix(in srgb, var(--red) 18%, transparent)' : 'var(--surface-2)'} /><text x={x} y={12} textAnchor="middle" className="svg-text" fontSize={10.5}>{i < p.days.length ? i + 1 : `+${i - p.days.length + 1}`}</text><text x={x} y={H - 8} textAnchor="middle" className="svg-text" fontSize={C < 24 ? 9 : 10.5} fontWeight={800} style={{ fill: bad ? 'var(--red)' : 'var(--ink-3)' }}>{bad ? 'pain' : 'fine'}</text></g> })}
        <text x={4} y={12} className="svg-text" fontSize={10.5}>day</text>
        {p.foods.map((f, r) => { const y = TOP + r * ROW + ROW / 2, gone = !!p.plan && !left.includes(f), pick = () => !p.plan && setAccused(f); return (
          <g key={f} tabIndex={p.plan ? undefined : 0} role={p.plan ? undefined : 'button'} className={p.plan ? undefined : 'board-handle'} aria-pressed={p.plan ? undefined : accused === f} aria-label={`${f}: eaten on day ${days.flatMap((d, i) => (d.includes(f) ? [i + 1] : [])).join(', ') || 'none'}`} opacity={gone ? 0.35 : 1} onClick={pick} onKeyDown={(e) => { if (!p.plan && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick() } }}>
            <rect x={1} y={y - ROW / 2 + 1} width={338} height={ROW - 2} rx={6} fill="transparent" stroke={accused === f ? 'var(--plot-1)' : 'none'} strokeWidth={2.2} />
            <text x={6} y={y + 4} className="svg-text" fontSize={11.5} fontWeight={700} textDecoration={gone ? 'line-through' : undefined}>{f}</text>
            {days.map((d, i) => d.includes(f) && <circle key={i} cx={X + (i + 0.5) * C} cy={y} r={6} fill="var(--plot-2)" />)}
          </g>
        ) })}
      </svg>
      {p.plan && <><div className="chips" style={{ marginTop: 10 }} role="group" aria-label="The next day’s food">{p.foods.map((f) => <button key={f} type="button" className="chip" aria-pressed={menu.includes(f)} disabled={out <= 0} onClick={() => setMenu(menu.includes(f) ? menu.filter((k) => k !== f) : [...menu, f])}>{f}</button>)}</div>
        <div className="row center" style={{ gap: 8, margin: '10px 0' }}><button type="button" className="btn small" disabled={out <= 0 || !menu.length} onClick={() => { setTries([...tries, menu]); setMenu([]) }}>Eat these</button><button type="button" className="btn small ghost" onClick={() => { setTries([]); setMenu([]) }}>Start again</button></div></>}
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        {p.plan ? <div><span>days left <b>{out}</b></span><span>foods still possible <b>{left.length}</b></span></div> : off.length > 0 && <div><span>doesn’t fit day <b>{off.join(', ')}</b></span></div>}
      </div>
    </div>
  )
}
