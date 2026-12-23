import { useState } from 'react'
import { modesNext, modesSolved, type ModesSetup } from '../engine/trust'
import { Goal } from './Goal'

/** Long names get a wider box, so that no letter touches the edge. */
const wide = (label: string) => Math.max(74, Math.round(label.length * 6.3 + 14))
const H = 34, INK = { work: 'var(--plot-1)', safe: 'var(--plot-2)', hand: 'var(--violet)' }
/** A boat is in one mode at a time. Something happens, and a rule says where she goes next. */
export function Modes({ params: p }: { params: ModesSetup }) {
  const [trail, setTrail] = useState([p.start]), [pressed, setPressed] = useState<string[]>([]), now = trail.at(-1)!, at = (id: string) => p.modes.find((m) => m.id === id)!, h = Math.max(...p.modes.map((m) => m.y)) + H / 2 + 8
  const lines = p.moves.filter((m) => m.from !== '*' && m.from !== m.to).filter((m, i, a) => a.findIndex((q) => q.from === m.from && q.to === m.to) === i), done = modesSolved(p, trail, pressed), went = trail.length > 1 ? [trail.at(-2)!, now] : []
  const edge = (a: string, b: string) => {
    const A = at(a), B = at(b), dx = B.x - A.x, dy = B.y - A.y, long = Math.hypot(dx, dy), [nx, ny] = [-dy / long, dx / long], both = lines.some((m) => m.from === b && m.to === a) ? 6 : 0
    const cut = (m: { label: string }) => Math.min(Math.abs(dx) > 1e-6 ? (wide(m.label) / 2 + 3) / Math.abs(dx) : 99, Math.abs(dy) > 1e-6 ? (H / 2 + 3) / Math.abs(dy) : 99), a1 = cut(A), b1 = cut(B), x1 = A.x + dx * a1 + nx * both, y1 = A.y + dy * a1 + ny * both, x2 = B.x - dx * b1 + nx * both, y2 = B.y - dy * b1 + ny * both, [ux, uy] = [dx / long, dy / long]
    return { line: `M${x1},${y1}L${x2 - ux * 6},${y2 - uy * 6}`, tip: `M${x2},${y2}L${x2 - ux * 8 + nx * 4.5},${y2 - uy * 8 + ny * 4.5}L${x2 - ux * 8 - nx * 4.5},${y2 - uy * 8 - ny * 4.5}z` }
  }
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${h}`} role="img" aria-label={`Mode: ${at(now).label}`}>
        {lines.map((m) => { const e = edge(m.from, m.to), hot = went[0] === m.from && went[1] === m.to; return <g key={`${m.from} ${m.to}`}><path d={e.line} stroke={hot ? 'var(--ink)' : 'var(--ink-3)'} strokeWidth={hot ? 3 : 1.4} /><path d={e.tip} fill={hot ? 'var(--ink)' : 'var(--ink-3)'} /></g> })}
        {p.modes.map((m) => { const on = m.id === now, c = INK[m.kind ?? 'work'], W = wide(m.label); return <g key={m.id}><rect x={m.x - W / 2} y={m.y - H / 2} width={W} height={H} rx={10} fill={on ? c : 'var(--surface)'} stroke={c} strokeWidth={on ? 3 : 1.8} /><text x={m.x} y={m.y + 4} textAnchor="middle" fontSize={12} fontWeight={800} style={{ fill: on ? 'var(--surface)' : 'var(--ink)' }}>{m.label}</text></g> })}
      </svg>
      <div className="chips" style={{ margin: '10px 0' }}>
        {p.events.map((e) => <button key={e.id} type="button" className="chip" onClick={() => { setTrail([...trail, modesNext(p, now, e.id)]); setPressed([...pressed, e.id]) }}>{e.label}</button>)}
        <button type="button" className="btn small ghost" onClick={() => { setTrail([p.start]); setPressed([]) }}>Start again</button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={done} />
        <div><span>now <b>{at(now).label}</b></span>{pressed.length > 0 && <span>{pressed.at(-1) && trail.at(-1) === trail.at(-2) ? 'That changed nothing.' : `came from ${at(trail.at(-2)!).label}`}</span>}{p.goal?.most !== undefined && <span>events <b>{pressed.length}</b> of {p.goal.most}</span>}</div>
      </div>
    </div>
  )
}
