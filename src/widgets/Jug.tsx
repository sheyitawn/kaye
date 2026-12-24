import { useState } from 'react'
import { DIRT, TOOLS, jugAfter, jugSolved, type Dirt, type JugSetup, type Tool, type ToolId } from '../engine/water'
import { Goal } from './Goal'

const SPOT = (i: number, k: number) => [98 + 144 * (((i * 7 + k + 1) * 0.7548777) % 1), 62 + 112 * (((i * 7 + k + 1) * 0.5698403) % 1)]
/** One of the things in the water, drawn large enough to tell apart. */
function Bit({ d }: { d: Dirt }) {
  if (d === 'mud') return <path d="M-7,3C-6,-5 5,-6 7,1C5,7 -4,7 -7,3Z" fill="#8a6a48" />
  if (d === 'bacteria') return <g><rect x={-8} y={-4} width={16} height={8} rx={4} fill="var(--red)" /><path d="M8,0q4,-5 8,0" stroke="var(--red)" strokeWidth={1.8} fill="none" /></g>
  if (d === 'viruses') return <g><circle r={3} fill="var(--violet)" />{[0, 60, 120].map((a) => <path key={a} d="M-6,0H6" stroke="var(--violet)" strokeWidth={1.5} transform={`rotate(${a})`} />)}</g>
  if (d === 'parasites') return <g><circle r={9} fill="var(--gold)" stroke="var(--ink-2)" strokeWidth={2.5} /><circle r={3} fill="var(--ink-2)" /></g>
  if (d === 'chemicals') return <path d="M0,-8L8,6H-8Z" fill="var(--ink-3)" />
  return <path d="M-8,8V-2M-3,8V-8M2,8V-8M7,8V-4M-8,8H8" stroke="color-mix(in srgb, var(--gold) 55%, var(--ink-3))" strokeWidth={4} strokeLinecap="round" fill="none" />
}
/** Dirty water and a shelf of ways to clean it: which ones, and in which order? */
export function Jug({ params: p }: { params: JugSetup }) {
  const [steps, setSteps] = useState<ToolId[]>([]), { left, idle } = jugAfter(p.dirt, steps), solved = jugSolved(p, steps), full = steps.length >= p.max, last = steps.at(-1), mud = left.includes('mud')
  return (
    <div className="plot">
      <svg viewBox="0 0 340 196" role="img" aria-label={left.length ? `Still in the water: ${left.map((d) => DIRT[d]).join(', ')}` : 'Nothing harmful left in the water'}>
        <path d="M78,28C84,44 76,60 76,80V166a18,18 0 0 0 18,18H246a18,18 0 0 0 18,-18V80C264,60 256,44 262,28Z" fill="var(--surface)" stroke="var(--edge)" strokeWidth={3} strokeLinejoin="round" />
        <path d="M264,74C304,70 304,140 264,136" fill="none" stroke="var(--edge)" strokeWidth={8} strokeLinecap="round" />
        <path d="M79,50H261C258,62 261,70 261,82V165a16,16 0 0 1 -16,16H95a16,16 0 0 1 -16,-16V82C79,70 82,62 79,50Z" fill={mud ? 'color-mix(in srgb, #8a6a48 34%, var(--soft-blue))' : 'var(--soft-blue)'} style={{ transition: 'fill 0.4s' }} />
        {p.dirt.flatMap((d, i) => Array.from({ length: d === 'hands' ? 2 : 5 }, (_, k) => { const [x, y] = SPOT(i, k); return <g key={`${d}${k}`} transform={`translate(${x} ${y})`}><g style={{ opacity: left.includes(d) ? 1 : 0, transition: 'opacity 0.5s' }}><Bit d={d} /></g></g> }))}
      </svg>
      <div className="plot-legend">{p.dirt.map((d) => <span key={d} style={{ opacity: left.includes(d) ? 1 : 0.55, textDecoration: left.includes(d) ? 'none' : 'line-through' }}><svg viewBox="-12 -12 26 24" aria-hidden="true" style={{ display: 'inline-block', width: 22, height: 20, verticalAlign: '-5px' }}><Bit d={d} /></svg> {DIRT[d]}</span>)}</div>
      <div style={{ display: 'grid', gap: 8, margin: '10px 0' }}>
        {p.tools.map((id) => { const at = steps.indexOf(id), t: Tool = TOOLS[id]; return <button key={id} type="button" className="chip" aria-pressed={at >= 0} disabled={at < 0 && full && !solved ? true : solved && at < 0} onClick={() => setSteps(at >= 0 ? steps.filter((s) => s !== id) : [...steps, id])} style={{ textAlign: 'left', padding: '8px 14px', borderRadius: 14 }}>{at >= 0 ? `${at + 1}. ` : ''}{t.name}{t.fuel ? ' (needs fuel)' : ''}</button> })}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        {last && !solved && <div><span>{idle.includes(steps.length - 1) ? 'The mud got in the way: this step did nothing.' : TOOLS[last].why}</span></div>}
        {!solved && steps.includes('lid') && last !== 'lid' && <div><span>The lid was on too early: you opened it again, and the hands were back. It goes on last.</span></div>}
        {full && !solved && <div><span>No steps left. Tap one to take it back.</span></div>}
        {solved && p.done && <div><span>{p.done}</span></div>}
      </div>
    </div>
  )
}
