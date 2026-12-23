import { useMemo, useState } from 'react'
import { cutCounts, cutSets, fails, leaves, topChance, type Fault, type FaultTreeSetup } from '../engine/trust'
import { Goal } from './Goal'
import { num } from './Sliders'

const words = (s: string, n: number) => s.split(' ').reduce<string[]>((l, w) => (l.length && `${l.at(-1)} ${w}`.length <= n ? [...l.slice(0, -1), `${l.at(-1)} ${w}`] : [...l, w]), [])
interface Spot { t: Fault; x: number; y: number; from?: [number, number] }
/** What has to break so that the thing on top happens? Tap the causes at the bottom. */
export function Faulttree({ params: p }: { params: FaultTreeSetup }) {
  const ends = useMemo(() => leaves(p.tree), [p]), [broken, setBroken] = useState<string[]>([]), [found, setFound] = useState<string[]>([]), sets = useMemo(() => cutSets(p.tree).filter((c) => cutCounts(p, c)), [p]), chance = useMemo(() => (p.chance ? topChance(p.tree) : 0), [p])
  const step = 340 / ends.length, row = 62, deep = (t: Fault): number => ('gate' in t ? 1 + Math.max(...t.kids.map(deep)) : 0), depth = deep(p.tree)
  const spots: Spot[] = [], lay = (t: Fault, d: number): number => { const y = 18 + d * row; if (!('gate' in t)) { const x = step * (ends.findIndex((e) => e.id === t.id) + 0.5); spots.push({ t, x, y: 18 + depth * row }); return x } const xs = t.kids.map((k) => lay(k, d + 1)), x = (Math.min(...xs) + Math.max(...xs)) / 2; spots.push({ t, x, y }); t.kids.forEach((k, i) => { const q = spots.findLast((s) => s.t === k)!; spots.push({ t: k, x: xs[i], y: q.y, from: [x, y] }) }); return x }
  lay(p.tree, 0)
  const tap = (id: string) => { const next = broken.includes(id) ? broken.filter((q) => q !== id) : [...broken, id].sort(), key = next.join(); setBroken(next); if (sets.some((c) => [...c].sort().join() === key) && !found.includes(key)) setFound([...found, key]) }
  const label = (key: string) => key.split(',').map((id) => ends.find((e) => e.id === id)!.name).join(' + '), h = 18 + depth * row + 34, w = Math.min(step - 6, 78)
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${h}`} role="group" aria-label={fails(p.tree, broken) ? 'The thing on top happens' : 'The thing on top doesn’t happen'}>
        {spots.filter((s) => s.from).map((s, i) => { const on = fails(s.t, broken), mid = s.from![1] + 37; return <path key={i} d={`M${s.from![0]},${s.from![1] + 24}V${mid}H${s.x}V${s.y - 14}`} fill="none" stroke={on ? 'var(--red)' : 'var(--ink-3)'} strokeWidth={on ? 3 : 1.5} /> })}
        {spots.filter((s) => !s.from).map((s, i) => {
          const on = fails(s.t, broken)
          if ('gate' in s.t) { const g = s.t, l = words(g.name, 24), wide = Math.max(...l.map((q) => q.length)) * 6.1 + 14, x = Math.max(wide / 2 + 1, Math.min(339 - wide / 2, s.x)); return <g key={i}><rect x={x - wide / 2} y={s.y - 16} width={wide} height={l.length > 1 ? 30 : 22} rx={7} fill={on ? 'var(--soft-red)' : 'var(--surface)'} stroke={on ? 'var(--red)' : 'var(--ink-3)'} strokeWidth={1.8} />{l.map((q, j) => <text key={j} x={x} y={s.y - 1 + j * 12} textAnchor="middle" fontSize={11} fontWeight={800} style={{ fill: 'var(--ink)' }}>{q}</text>)}<rect x={s.x - 17} y={s.y + (l.length > 1 ? 15 : 8)} width={34} height={17} rx={g.gate === 'or' ? 8.5 : 3} fill={on ? 'var(--red)' : 'var(--ink-3)'} /><text x={s.x} y={s.y + (l.length > 1 ? 27.5 : 20.5)} textAnchor="middle" fontSize={11} fontWeight={800} style={{ fill: 'var(--surface)' }}>{g.gate === 'or' ? 'OR' : 'AND'}</text></g> }
          const e = s.t, l = words(e.name, 12)
          return <g key={i} tabIndex={0} role="button" aria-pressed={on} aria-label={e.name} style={{ cursor: 'pointer' }} onClick={() => tap(e.id)} onKeyDown={(k) => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); tap(e.id) } }}><rect x={s.x - w / 2} y={s.y - 14} width={w} height={44} rx={10} fill={on ? 'var(--red)' : 'var(--soft-blue)'} stroke={on ? 'var(--red)' : 'var(--blue)'} strokeWidth={1.8} />{l.map((q, j) => <text key={j} x={s.x} y={s.y + 12 + (j - (l.length - 1) / 2) * 12} textAnchor="middle" fontSize={ends.length > 5 ? 9 : 10.5} fontWeight={800} style={{ fill: on ? '#fff' : 'var(--ink)' }}>{q}</text>)}</g>
        })}
      </svg>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={!!p.goal && found.length >= p.goal.find} />
        {found.length > 0 && <div>{found.map((k) => <span key={k}>found: <b>{label(k)}</b></span>)}</div>}
        {p.chance && <div>{ends.map((e) => <span key={e.id}>{e.name} <b>{num(1e4 * (e.p ?? 0), 0)}</b></span>)}<span>on top <b>{num(1e4 * chance, 1)}</b> in 10,000 trips</span></div>}
        {broken.length > 0 && <button type="button" className="btn small ghost" onClick={() => setBroken([])}>Mend everything</button>}
      </div>
    </div>
  )
}
