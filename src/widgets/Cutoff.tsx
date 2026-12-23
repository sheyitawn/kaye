import { useState } from 'react'
import { cutoffAt, type CutoffSetup } from '../engine/machinePics'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type CutoffParams = Omit<CutoffSetup, 'sliders'> & { sliders?: Slider[] }
const W = 340, A = 10, S = W - 2 * A

/** Dots that sit close together are stacked. */
const pile = (l: number[], dir: number, base: number) => { const at: Record<number, number> = {}; return l.map((v) => { const b = Math.round(v / 2.7), k = (at[b] = (at[b] ?? 0) + 1); return { x: A + (b * 2.7 * S) / 100, y: base + dir * (k - 1) * 8.6, v } }) }

/** Scores of many patches: the ones you look for above the line, the rest below, and a bar between go and leave. */
export function Cutoff({ params: p }: { params: CutoffParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, yes, no, out } = cutoffAt(p, vals), x = A + (s.bar * S) / 100, up = pile(yes, -1, 0), down = pile(no, 1, 0), high = 16 + Math.max(...up.map((d) => -d.y)), low = 16 + Math.max(...down.map((d) => d.y)), mid = high + 18, h = mid + low + 26
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={`Bar at ${s.bar}: ${out.tp} found, ${out.fn} missed, ${out.fp} false alarms`}>
        <rect x={x} y={14} width={Math.max(0, W - A - x)} height={mid + low - 14} fill="var(--soft-primary)" />
        <text x={A} y={11} className="svg-text" fontSize={11}>{p.names[0]}</text>
        <text x={A} y={mid + low + 10} className="svg-text" fontSize={11}>{p.names[1]}</text>
        <line x1={A} x2={W - A} y1={mid} y2={mid} stroke="var(--edge)" strokeWidth={1.4} />
        {up.map((d, i) => { const ok = d.v >= s.bar; return <circle key={i} cx={d.x} cy={mid - 9 + d.y} r={4} fill={ok ? 'var(--plot-1)' : 'var(--surface)'} stroke="var(--plot-1)" strokeWidth={1.6} /> })}
        {down.map((d, i) => { const hit = d.v >= s.bar; return <rect key={i} x={d.x - 3.7} y={mid + 5.3 + d.y} width={7.4} height={7.4} fill={hit ? 'var(--plot-2)' : 'var(--surface)'} stroke="var(--plot-2)" strokeWidth={1.6} /> })}
        <line x1={x} x2={x} y1={14} y2={mid + low} stroke="var(--ink)" strokeWidth={2.6} />
        {[0, 50, 100].map((v) => <text key={v} x={A + (v * S) / 100} y={h - 3} textAnchor={v === 0 ? 'start' : v === 100 ? 'end' : 'middle'} className="svg-text" fontSize={10}>{v}</text>)}
        <text x={A + 0.75 * S} y={h - 3} textAnchor="middle" className="svg-text" fontSize={10}>score →</text>
      </svg>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />found <b>{out.tp}</b></span>
        <span><i style={{ background: 'var(--surface)', boxShadow: 'inset 0 0 0 2px var(--plot-1)' }} />missed <b>{out.fn}</b></span>
        <span><i style={{ background: 'var(--plot-2)' }} />false alarm <b>{out.fp}</b></span>
        <span><i style={{ background: 'var(--surface)', boxShadow: 'inset 0 0 0 2px var(--plot-2)' }} />rightly left <b>{out.tn}</b></span>
      </div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
