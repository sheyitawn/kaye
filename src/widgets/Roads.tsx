import { useState } from 'react'
import { PLACES, ROADS, TISSUES, roadsSolved, route, signs, type RoadsSetup } from '../engine/fuel'
import { Goal } from './Goal'

const lines = (name: string) => (name === 'glucose in the cell' ? ['glucose', 'in the cell'] : [name]), size = (id: string) => { const l = lines(PLACES[id].name); return [Math.max(...l.map((t) => t.length)) * 6.1 + 16, l.length > 1 ? 34 : 24] as const }
/** From the edge of one box to the edge of the next. */
function edge(from: string, to: string) {
  const a = PLACES[from], b = PLACES[to], dx = b.x - a.x, dy = b.y - a.y, off = (id: string, gap: number) => { const [w, h] = size(id); return Math.min((w / 2 + gap) / Math.max(1e-6, Math.abs(dx)), (h / 2 + gap) / Math.max(1e-6, Math.abs(dy))) }, s = off(from, 1), e = off(to, 4)
  return { x1: a.x + s * dx, y1: a.y + s * dy, x2: b.x - e * dx, y2: b.y - e * dy, deg: (Math.atan2(dy, dx) * 180) / Math.PI }
}
/** The body's fuels as a town with one-way streets. Which places can you reach from here, in this tissue? */
export function Roads({ params: p }: { params: RoadsSetup }) {
  const [way, setWay] = useState([p.from]), [note, setNote] = useState(''), [gaveUp, setGaveUp] = useState(false), at = way.at(-1)!, solved = roadsSolved(p, way, gaveUp), near = signs(at, p.where, way.at(-2)), on = new Set(way.slice(1).map((v, i) => `${way[i]}>${v}`))
  const go = (s: (typeof near)[number]) => { if (solved) return; if (s.ok) { setWay([...way, s.to]); setNote('') } else setNote(s.why) }
  const none = () => { if (p.none) setGaveUp(true); else setNote(`There is one. It takes ${(route(p.from, p.to, p.where)?.length ?? 1) - 1} steps or more from where you began.`) }
  return (
    <div className="plot">
      <svg viewBox="0 0 340 268" role="img" aria-label={`Map of fuels in ${TISSUES[p.where]}. You are at ${PLACES[at].name}.`}>
        {ROADS.filter((r) => r.in.includes(p.where) || !ROADS.some((b) => b.from === r.to && b.to === r.from && b.in.includes(p.where))).map((r) => { const { x1, y1, x2, y2, deg } = edge(r.from, r.to), open = r.in.includes(p.where), hot = on.has(`${r.from}>${r.to}`), c = hot ? 'var(--red)' : open ? 'var(--ink-2)' : 'var(--line)'; return <g key={r.from + r.to} opacity={open || hot ? 1 : 0.8}><path d={`M${x1},${y1}L${x2},${y2}`} stroke={c} strokeWidth={hot ? 3.4 : open ? 2 : 1.4} strokeDasharray={open ? undefined : '3 4'} />{open && <path d="M-7,-4.5L1,0L-7,4.5Z" transform={`translate(${x2},${y2}) rotate(${deg})`} fill={c} />}</g> })}
        {Object.entries(PLACES).map(([id, q]) => { const [w, h] = size(id), here = id === at, goal = id === p.to; return <g key={id}><rect x={q.x - w / 2} y={q.y - h / 2} width={w} height={h} rx={10} fill={here ? 'var(--gold)' : way.includes(id) ? 'var(--soft-gold)' : 'var(--surface)'} stroke={goal ? 'var(--red)' : 'var(--ink-3)'} strokeWidth={goal ? 2.8 : 1.6} />{lines(q.name).map((t, k, l) => <text key={t} x={q.x} y={q.y + 4 + (k - (l.length - 1) / 2) * 13} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={here || goal ? 800 : 500} {...(here && { style: { fill: '#2b2320' } })}>{t}</text>)}</g> })}
      </svg>
      <div className="plot-legend"><span>in {p.where === 'red' ? TISSUES.red : `the ${TISSUES[p.where]}`}</span><span>dashed: closed here</span><span>goal: {PLACES[p.to].name}</span></div>
      <div className="small center" style={{ marginTop: 8 }}>You’re at <b>{PLACES[at].name}</b>. Go to:</div>
      <div className="chips" style={{ margin: '8px 0' }}>
        {near.map((s) => <button key={s.to} type="button" className="chip" onClick={() => go(s)}>{PLACES[s.to].name}</button>)}
        {way.length > 1 && !solved && <button type="button" className="btn small ghost" onClick={() => { setWay(way.slice(0, -1)); setNote('') }}>One step back</button>}
        {!solved && <button type="button" className="btn small ghost" onClick={none}>There’s no way</button>}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        {note && !solved && <div><span>{note}</span></div>}
        {solved && p.done && <div><span>{p.done}</span></div>}
      </div>
    </div>
  )
}
