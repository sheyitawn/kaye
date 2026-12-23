import { useState } from 'react'
import { wallSolved, wallStart, wallStep, type WallSetup, type Way } from '../engine/gut'
import { seeded } from '../engine/filters'
import { Goal } from './Goal'

const SPOTS = (() => { const dice = seeded(4), all = Array.from({ length: 48 }, (_, i) => [((i % 8) + 0.5 + 0.5 * (dice() - 0.5)) / 8, (Math.floor(i / 8) + 0.5 + 0.5 * (dice() - 0.5)) / 6]); for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [all[i], all[j]] = [all[j], all[i]] } return all })()
const NAMES: Record<Way, string> = { loose: 'straight through', door: 'doors', pump: 'pump' }
/** Two rooms with a wall of fat between them. Choose how the molecules get through, and let time run. */
export function Wall({ params: p }: { params: WallSetup }) {
  const [what, setWhat] = useState(0), [way, setWay] = useState<Way>(p.ways[0]), [s, setS] = useState(() => wallStart(p)), solved = wallSolved(p, s, what), fresh = () => setS(wallStart(p))
  const run = (n: number) => setS((o) => { let now = o; for (let i = 0; i < n; i++) now = wallStep(now, p, what, way, Math.random); return now })
  const holes = way === 'loose' ? 0 : way === 'door' ? Math.min(4, p.doors) : Math.min(4, p.pumps), H = 168
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${H + 20}`} role="img" aria-label={`${s.out} outside, ${s.in} inside`}>
        <text x={76} y={12} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={700}>in the gut: {s.out}</text>
        <text x={264} y={12} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={700}>in the cell: {s.in}</text>
        <rect x={2} y={20} width={336} height={H - 4} rx={10} fill="var(--surface-2)" />
        <rect x={158} y={20} width={24} height={H - 4} fill="var(--soft-gold)" stroke="var(--edge)" />
        {Array.from({ length: holes }, (_, i) => { const y = 20 + ((H - 4) * (i + 0.5)) / holes; return way === 'door' ? <g key={i}><rect x={156} y={y - 9} width={28} height={18} rx={4} fill="var(--surface-2)" stroke="var(--plot-2)" strokeWidth={2} /></g> : <g key={i}><circle cx={170} cy={y} r={12} fill="var(--surface)" stroke="var(--plot-1)" strokeWidth={2.5} /><path d={`M163,${y}h12m-5,-5l5,5l-5,5`} stroke="var(--plot-1)" strokeWidth={2.2} fill="none" strokeLinecap="round" /></g> })}
        {[[8, s.out], [190, s.in]].map(([x0, n]) => SPOTS.slice(0, n).map(([u, v], i) => <circle key={`${x0} ${i}`} cx={x0 + u * 142} cy={24 + v * (H - 12)} r={5} fill="var(--plot-1)" />))}
      </svg>
      {p.what.length > 1 && <div className="chips" style={{ marginTop: 10 }} role="group" aria-label="What wants in">{p.what.map((w, i) => <button key={w.name} type="button" className="chip" aria-pressed={what === i} onClick={() => { setWhat(i); fresh() }}>{w.name}</button>)}</div>}
      {p.ways.length > 1 && <div className="segmented" style={{ marginTop: 10 }} role="group" aria-label="The way through">{p.ways.map((w) => <button key={w} type="button" aria-pressed={way === w} onClick={() => { setWay(w); fresh() }}>{NAMES[w]}</button>)}</div>}
      <div className="row center" style={{ gap: 8, flexWrap: 'wrap', margin: '10px 0' }}>
        <button type="button" className="btn small" onClick={() => run(1)}>1 step</button>
        <button type="button" className="btn small" onClick={() => run(25)}>25 steps</button>
        <button type="button" className="btn small ghost" onClick={fresh}>Start again</button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        <div><span>steps <b>{s.steps}</b></span>{p.ways.includes('pump') && <span>fuel used <b>{s.spent}</b> of {p.fuel}</span>}</div>
        {p.what[what].note && <div><span>{p.what[what].note}</span></div>}
      </div>
    </div>
  )
}
