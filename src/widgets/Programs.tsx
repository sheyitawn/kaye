import { useState } from 'react'
import { programsAt, programsSolved, type ProgramsSetup } from '../engine/trust'
import { Goal } from './Goal'

const W = 78, H = 32
/** Programs and the topics between them. Tap one to stop it, and see who goes hungry. */
export function Programs({ params: p }: { params: ProgramsSetup }) {
  const [off, setOff] = useState<string[]>([]), { ok, starved, flows } = programsAt(p, off), at = (id: string) => p.nodes.find((n) => n.id === id)!, h = Math.max(...p.nodes.map((n) => n.y)) + H / 2 + 6, tap = (id: string) => setOff(off.includes(id) ? off.filter((q) => q !== id) : [...off, id])
  const name = (ids: string[]) => ids.map((id) => at(id).label.replace('\n', ' ')).join(', ')
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${h}`} role="group" aria-label="Programs and their topics">
        {p.topics.flatMap((t) => t.from.flatMap((f) => t.to.map((q) => {
          const A = at(f), B = at(q), on = flows(t, f), dx = B.x - A.x, dy = B.y - A.y, long = Math.hypot(dx, dy), cut = Math.min(Math.abs(dx) > 1e-6 ? (W / 2 + 2) / Math.abs(dx) : 99, Math.abs(dy) > 1e-6 ? (H / 2 + 2) / Math.abs(dy) : 99), [ux, uy] = [dx / long, dy / long], x1 = A.x + dx * cut, y1 = A.y + dy * cut, x2 = B.x - dx * cut, y2 = B.y - dy * cut
          return <g key={`${t.name} ${f} ${q}`} opacity={on ? 1 : 0.55}><path d={`M${x1},${y1}L${x2 - ux * 6},${y2 - uy * 6}`} stroke={on ? 'var(--plot-2)' : 'var(--ink-3)'} strokeWidth={on ? 2.2 : 1.4} strokeDasharray={on ? undefined : '3 4'} /><path d={`M${x2},${y2}L${x2 - ux * 8 - uy * 4.5},${y2 - uy * 8 + ux * 4.5}L${x2 - ux * 8 + uy * 4.5},${y2 - uy * 8 - ux * 4.5}z`} fill={on ? 'var(--plot-2)' : 'var(--ink-3)'} /></g>
        })))}
        {p.topics.map((t) => { const A = at(t.from[0]), B = at(t.to[0]); return <text key={t.name} x={(A.x + B.x) / 2} y={(A.y + B.y) / 2 + (Math.abs(A.y - B.y) < 8 ? -7 : 4)} textAnchor="middle" className="svg-text halo" fontSize={10.5} fontWeight={700} style={{ fill: 'var(--blue-text)' }}>{t.name}</text> })}
        {p.nodes.map((n) => { const out = off.includes(n.id), dry = !out && !ok.has(n.id), l = n.label.split('\n'); return (
          <g key={n.id} tabIndex={0} role="button" aria-pressed={out} aria-label={`${n.label.replace('\n', ' ')}: ${out ? 'stopped' : dry ? 'gets nothing' : 'works'}`} style={{ cursor: 'pointer' }} onClick={() => tap(n.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(n.id) } }}>
            <rect x={n.x - W / 2} y={n.y - H / 2} width={W} height={H} rx={9} fill={out ? 'var(--soft-red)' : dry ? 'var(--surface-3)' : 'var(--surface)'} stroke={out ? 'var(--red)' : dry ? 'var(--ink-3)' : 'var(--plot-1)'} strokeWidth={2} strokeDasharray={dry ? '4 3' : undefined} />
            {l.map((q, i) => <text key={i} x={n.x} y={n.y + 4 + (i - (l.length - 1) / 2) * 12} textAnchor="middle" fontSize={11} fontWeight={800} style={{ fill: out || dry ? 'var(--ink-3)' : 'var(--ink)' }}>{q}</text>)}
            {out && <path d={`M${n.x - W / 2 + 5},${n.y - H / 2 + 5}l${W - 10},${H - 10}m0,${10 - H}l${10 - W},${H - 10}`} stroke="var(--red)" strokeWidth={1.8} />}
          </g>
        ) })}
      </svg>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={programsSolved(p, off)} />
        <div>{off.length === 0 ? <span>Tap a program to stop it.</span> : <><span>stopped: <b>{name(off)}</b></span><span>get nothing: <b>{starved.length ? name(starved) : 'nobody'}</b></span></>}</div>
        {off.length > 0 && <button type="button" className="btn small ghost" onClick={() => setOff([])}>All on again</button>}
      </div>
    </div>
  )
}
