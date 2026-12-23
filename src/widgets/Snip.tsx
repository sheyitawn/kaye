import { useState } from 'react'
import { cutBy, ENZYMES, PLATE, snipAt, snipSolved, type Ring, type SnipSetup } from '../engine/sugar'
import { Goal } from './Goal'

const FILL: Record<Ring, string> = { glucose: 'var(--plot-1)', fructose: 'var(--plot-2)', galactose: 'var(--plot-3)' }
/** Four foods in rings. Switch the enzymes on and see which links they cut; or find out which enzyme a patient lacks. */
export function Snip({ params: p }: { params: SnipSetup }) {
  const [on, setOn] = useState(p.on), { alone, out } = snipAt(p.foods, on), sick = p.patient && snipAt(p.foods, p.patient), kinds = (['glucose', 'fructose', 'galactose'] as Ring[]).filter((k) => p.foods.some((id) => PLATE[id].rings.some((r) => (r.ring ?? 'glucose') === k))), low = p.foods.some((id) => id !== 'starch'), top = p.foods.includes('starch') ? 0 : 84, H = (low ? 142 : 84) - top
  const draw = (have: number[], single: boolean[][], label: string) => (
    <svg viewBox={`0 ${top} 340 ${H}`} role="img" aria-label={label}>
      {p.foods.map((id, f) => { const { name, rings, links } = PLATE[id]; return (
        <g key={id}>
          <text x={rings[0].x - 9} y={rings[0].y - 16} className="svg-text" fontSize={11} fontWeight={700}>{name}</text>
          {links.map(([a, b, l], i) => { const [A, B] = [rings[a], rings[b]], cut = cutBy(have, l), m = [(A.x + B.x) / 2, (A.y + B.y) / 2]; return cut ? <path key={i} d={A.y === B.y ? `M${m[0]},${m[1] - 6}v12` : `M${m[0] - 6},${m[1]}h12`} stroke="var(--ink-3)" strokeWidth={1.4} strokeDasharray="2.5 2" /> : <path key={i} d={`M${A.x},${A.y}L${B.x},${B.y}`} stroke="var(--ink)" strokeWidth={l === 'beta' ? 4 : 2.4} /> })}
          {rings.map((r, i) => <circle key={i} cx={r.x} cy={r.y} r={8.5} fill={single[f][i] ? FILL[r.ring ?? 'glucose'] : 'var(--surface-2)'} stroke={FILL[r.ring ?? 'glucose']} strokeWidth={2.4} style={{ transition: 'fill 0.3s' }} />)}
        </g>
      ) })}
    </svg>
  )
  return (
    <div className="plot">
      {sick && <><div className="small center"><strong>In the patient’s gut</strong></div>{draw(p.patient!, sick.alone, `The patient: ${sick.out.free} rings on their own`)}<div className="small center"><strong>With your enzymes</strong></div></>}
      {draw(on, alone, `${out.free} rings on their own, ${out.left} still in pieces`)}
      <div className="plot-legend">{kinds.map((k) => <span key={k}><i style={{ background: FILL[k], width: 10, height: 10, borderRadius: 5 }} />{k}</span>)}<span>filled: free to go</span></div>
      <div className="chips" style={{ margin: '10px 0' }} role="group" aria-label="Enzymes at work">{ENZYMES.map((name, i) => <button key={name} type="button" className="chip" aria-pressed={!!on[i]} onClick={() => setOn(on.map((v, k) => (k === i ? 1 - v : v)))}>{name} {on[i] ? 'on' : 'off'}</button>)}</div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={snipSolved(p, on)} />
        {!sick && <div><span>free rings <b>{out.free}</b></span><span>still tied <b>{out.left}</b></span></div>}
      </div>
    </div>
  )
}
