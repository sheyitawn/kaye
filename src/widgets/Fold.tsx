import { useState } from 'react'
import { foldAt, foldSolved, straight, turnAt, type FoldSetup } from '../engine/protein'
import { Goal } from './Goal'

/** A chain in water. Tap a bead and the chain turns there; water-hating beads want to sit together, away from the water. */
export function Fold({ params: p }: { params: FoldSetup }) {
  const [turns, setTurns] = useState(() => straight(p)), [once, setOnce] = useState(false), [hot, setHot] = useState(false)
  const at = foldAt(p.beads, turns), { spots, pairs, wet } = at, folded = foldSolved(p, turns), solved = p.heat ? once && hot : folded
  const xs = spots.map((s) => s[0]), ys = spots.map((s) => s[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], u = Math.min(34, 296 / Math.max(1, x1 - x0), 158 / Math.max(1, y1 - y0)), r = Math.min(11.5, u * 0.4)
  const px = (i: number): [number, number] => (hot ? [26 + (i * 288) / (spots.length - 1), 100 + 34 * Math.sin(i * 1.9) + 12 * Math.sin(i * 0.8)] : [170 + (spots[i][0] - (x0 + x1) / 2) * u, 100 + (spots[i][1] - (y0 + y1) / 2) * u])
  const turn = (i: number) => { const next = turnAt(p.beads, turns, i); setHot(false); setTurns(next); if (foldSolved(p, next)) setOnce(true) }
  return (
    <div className="plot">
      <svg viewBox="0 0 340 200" role="group" aria-label={hot ? 'The chain has come loose, still in one piece' : `The chain, with ${pairs.length} pairs of water-hating beads side by side`}>
        <rect x={3} y={3} width={334} height={194} rx={20} fill="var(--soft-blue)" opacity={0.7} />
        {!hot && pairs.map(([a, b]) => <path key={`${a}-${b}`} d={`M${px(a)}L${px(b)}`} stroke="var(--red)" strokeWidth={3} strokeDasharray="3 3" />)}
        <path d={spots.map((_, i) => `${i ? 'L' : 'M'}${px(i)}`).join('')} fill="none" stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
        {spots.map((_, i) => { const [x, y] = px(i), end = i === 0 || i === spots.length - 1, hates = p.beads[i] === 'H'; return (
          <g key={i} {...(!end && { role: 'button', tabIndex: 0, 'aria-label': `Turn at bead ${i + 1}, which ${hates ? 'hates' : 'likes'} water`, style: { cursor: 'pointer' }, onClick: () => turn(i - 1), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(i - 1) } } })}>
            <circle cx={x} cy={y} r={Math.max(r + 3, 14)} fill="transparent" />
            <circle cx={x} cy={y} r={end ? r * 0.8 : r} fill={hates ? 'var(--gold)' : 'var(--plot-1)'} stroke={hates && !hot && !wet.has(i) ? 'var(--ink)' : 'var(--surface)'} strokeWidth={2} />
          </g>
        ) })}
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--gold)', width: 10, height: 10, borderRadius: 5 }} />hates water</span><span><i style={{ background: 'var(--plot-1)', width: 10, height: 10, borderRadius: 5 }} />likes water</span></div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.heat && once ? { text: p.heat.ask } : p.goal} solved={solved} />
        <div><span>water-hating pairs side by side <b>{hot ? 0 : pairs.length}</b></span></div>
        {solved && p.heat && <div><span>{p.heat.done}</span></div>}
      </div>
      <div className="row" style={{ gap: 8, marginTop: 10 }}>
        {p.heat && <button type="button" className="btn small" disabled={!once || hot} onClick={() => setHot(true)}>Heat it</button>}
        <button type="button" className="btn small ghost" disabled={hot || turns.every((t, i) => t === straight(p)[i])} onClick={() => setTurns(straight(p))}>Pull it straight</button>
      </div>
    </div>
  )
}
