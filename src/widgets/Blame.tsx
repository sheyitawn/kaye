import { useState } from 'react'
import { blame } from '../engine/net'
import { blameSolved, blameStart, blameStep, type BlameSetup } from '../engine/netPics'
import { Goal } from './Goal'
import { num } from './Sliders'

const SIGN: Record<string, string> = { '+': '+', '-': '−', '*': '×', square: 'x²', half: '½', relu: '∠', sigmoid: 'σ', exp: 'eˣ' }
const trim = (v: number) => num(v, 3).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')

/** A sum as a graph. First the values go forwards, then the blame comes back; then every weight takes one step. */
export function Blame({ params: p }: { params: BlameSetup }) {
  const [vals, setVals] = useState(() => blameStart(p)), n = p.knots.length, first = p.knots.filter((k) => k.op === 'in').length, work = n - first, [at, setAt] = useState(p.open ? 2 * n : first), [steps, setSteps] = useState(0), { v, g } = blame(p.knots, vals)
  // Inputs first, then the sums in order; the blame starts at the last knot.
  const order = [...p.knots.filter((k) => k.op === 'in'), ...p.knots.filter((k) => k.op !== 'in')], known = (id: string) => order.findIndex((k) => k.id === id) < at, back = [...p.knots].reverse().slice(0, Math.max(0, at - n)).map((k) => k.id), cols = Math.max(...p.knots.map((k) => k.at[0])), rows = Math.max(...p.knots.map((k) => k.at[1])), pos = (q: [number, number]): [number, number] => [26 + (q[0] * 266) / Math.max(1, cols), 34 + q[1] * 66], done = at >= 2 * n, phase = at < n ? 'forwards' : 'backwards'
  const newest = at <= first ? undefined : at <= n ? order[at - 1].id : back.at(-1)
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${70 + rows * 66}`} role="img" aria-label={`The result is ${at >= n ? trim(v[p.knots.at(-1)!.id]) : 'not worked out yet'}`}>
        {p.knots.flatMap((k) => (k.of ?? []).map((from, i) => { const [x1, y1] = pos(p.knots.find((q) => q.id === from)!.at), [x2, y2] = pos(k.at), hot = back.includes(k.id); return <line key={`${k.id} ${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={hot ? 'var(--plot-1)' : 'var(--edge)'} strokeWidth={hot ? 2.4 : 1.8} /> }))}
        {p.knots.map((k) => { const [x, y] = pos(k.at), inn = k.op === 'in', bright = newest === k.id; return <g key={k.id}>
          <circle cx={x} cy={y} r={15} fill={inn ? (k.weight ? 'var(--gold)' : 'var(--surface-3)') : 'var(--surface-2)'} stroke={bright ? 'var(--ink)' : 'var(--ink-3)'} strokeWidth={bright ? 2.6 : 1.4} />
          <text x={x} y={y + 5} textAnchor="middle" fontSize={13} fontWeight={800} style={{ fill: inn && k.weight ? '#2e2a29' : 'var(--ink)' }}>{inn ? k.label : SIGN[k.op]}</text>
          {!inn && k.label && <text x={x + 17} y={y - 12} className="svg-text halo" fontSize={11}>{k.label}</text>}
          {known(k.id) && <text x={x} y={y - 19} textAnchor="middle" fontSize={12} fontWeight={800} className="halo" style={{ fill: 'var(--plot-2)' }}>{trim(v[k.id])}</text>}
          {back.includes(k.id) && <text x={x} y={y + 29} textAnchor="middle" fontSize={12} fontWeight={800} className="halo" style={{ fill: 'var(--plot-1)' }}>{trim(g[k.id])}</text>}
        </g> })}
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-2)' }} />above: the value</span><span><i style={{ background: 'var(--plot-1)' }} />below: its blame</span></div>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        {!done && <button type="button" className="btn small primary" onClick={() => setAt(at === n ? n + 1 : at + 1)}>{phase === 'forwards' ? 'Next value' : 'Next blame'}</button>}
        {!done && <button type="button" className="btn small ghost" onClick={() => setAt(at < n ? n : 2 * n)}>{phase === 'forwards' ? 'All values' : 'All the way back'}</button>}
        {done && p.rate !== undefined && <button type="button" className="btn small primary" onClick={() => { setVals(blameStep(p, vals)); setSteps(steps + 1) }}>Take a step</button>}
        {(at > first && !p.open || steps > 0) && <button type="button" className="btn small ghost" onClick={() => { setAt(p.open ? 2 * n : first); setVals(blameStart(p)); setSteps(0) }}>From the start</button>}
      </div>
      <div className="plot-read" aria-live="polite"><Goal goal={p.goal} solved={blameSolved(p, vals, steps)} /><div>{p.rate !== undefined && <span>steps <b>{steps}</b></span>}<span>{work ? (at >= n ? <>result <b>{trim(v[p.knots.at(-1)!.id])}</b></> : 'Work the values out from left to right.') : ''}</span></div></div>
    </div>
  )
}
