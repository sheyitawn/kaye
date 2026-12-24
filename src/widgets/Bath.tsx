import { useState } from 'react'
import { CELL, bathAt, bathFits, bathSolved, type BathSetup } from '../engine/water'
import { Goal } from './Goal'
import { num } from './Sliders'

/** Dots spread evenly over a box, without a pattern the eye would catch. */
const spots = (n: number, x: number, y: number, w: number, h: number, keep: (x: number, y: number) => boolean) => { const out: [number, number][] = []; for (let i = 1; out.length < n && i < 900; i++) { const px = x + w * ((i * 0.7548777) % 1), py = y + h * ((i * 0.5698403) % 1); if (keep(px, py)) out.push([px, py]) } return out }
const CX = 170, CY = 98
/** One cell in a bath: stir something in, and watch which way the water goes. */
export function Bath({ params: p }: { params: BathSetup }) {
  const [which, setWhich] = useState(p.which ?? 0), [g, setG] = useState(p.g), [got, setGot] = useState<number[]>([])
  const s = bathAt(p, which, g), fits = bathFits(p, which, g), solved = bathSolved(p, which, g, got), r = 46 * Math.cbrt(s.size) ** 1.6, still = Math.abs(s.pull) < 12, into = s.pull < 0
  const keep = () => { if (fits && !got.includes(which)) setGot([...got, which]) }
  const out = spots(Math.min(150, Math.round(s.pieces / 5)), 16, 14, 308, 168, (x, y) => Math.hypot(x - CX, y - CY) > r + 9), inside = spots(24, CX - r, CY - r, 2 * r, 2 * r, (x, y) => Math.hypot(x - CX, y - CY) < r - 9)
  return (
    <div className="plot">
      {p.solutes.length > 1 && <div className="chips" style={{ marginBottom: 8 }}>{p.solutes.map((q, i) => <button key={q.name} type="button" className="chip" aria-pressed={i === which} onClick={() => { keep(); setWhich(i) }}>{q.name}{p.goal.all && (got.includes(i) || (i === which && fits)) ? ' ✓' : ''}</button>)}</div>}
      <svg viewBox="0 0 340 196" role="img" aria-label={`The cell has ${num(100 * s.size, 0)} percent of its size. ${still ? 'As much water goes in as out.' : into ? 'Water goes into the cell.' : 'Water leaves the cell.'}`}>
        <rect x={6} y={6} width={328} height={184} rx={14} fill="var(--soft-blue)" stroke="var(--edge)" strokeWidth={2} />
        {out.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3} fill="var(--gold)" />)}
        <circle cx={CX} cy={CY} r={46} fill="none" stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="4 5" />
        <circle cx={CX} cy={CY} r={r} fill="color-mix(in srgb, var(--red) 26%, var(--surface))" stroke="var(--red)" strokeWidth={3} style={{ transition: 'r 0.4s' }} />
        {inside.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3} fill="var(--plot-2)" />)}
        {!still && [0, 90, 180, 270].map((a) => <g key={a} transform={`translate(${CX} ${CY}) rotate(${a})`}><path d={into ? `M${r + 28},0H${r + 9}m7,-6l-7,6l7,6` : `M${r + 6},0H${r + 27}m-7,-6l7,6l-7,6`} stroke="var(--plot-1)" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>)}
        <text x={16} y={26} className="svg-text halo" fontSize={12.5} fontWeight={700}>the bath</text>
        <text x={CX} y={CY + 4} textAnchor="middle" className="svg-text halo" fontSize={12.5} fontWeight={700}>the cell</text>
      </svg>
      <label className="plot-slider"><span className="row between small"><span>{p.solutes[which].name}, grams in a litre of water</span><strong>{num(g, p.step < 1 ? 1 : 0)} g</strong></span><input type="range" min={0} max={p.max} step={p.step} value={g} onChange={(e) => { keep(); setG(Number(e.target.value)) }} /></label>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        <div><span>Pieces outside <b>{num(s.pieces, 0)}</b></span><span>inside <b>{CELL}</b></span><span>Cell <b>{num(100 * s.size, 0)}%</b></span></div>
        {solved && p.done && <div><span>{p.done}</span></div>}
      </div>
    </div>
  )
}
