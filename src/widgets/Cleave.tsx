import { useState } from 'react'
import { awake, cleaveAt, cleaveSolved, CUTTERS, type CleaveSetup } from '../engine/protein'
import { Goal } from './Goal'

const ROW = 8, W = 40, H = 34, WHO: Record<string, string> = { Phe: 'var(--plot-2)', Tyr: 'var(--plot-2)', Trp: 'var(--plot-2)', Leu: 'var(--gold)', Met: 'var(--gold)', Lys: 'var(--plot-3)', Arg: 'var(--plot-3)' }
/** A chain of amino acids and the cutters that work on it. Some of them sleep until another one wakes them. */
export function Cleave({ params: p }: { params: CleaveSetup }) {
  const [on, setOn] = useState(p.on), show = p.show ?? CUTTERS.map((_, k) => k), { out } = cleaveAt(p.chain, on), solved = cleaveSolved(p, on)
  const kinds = [['var(--plot-2)', 'Phe, Tyr, Trp'], ['var(--gold)', 'Leu, Met'], ['var(--plot-3)', 'Lys, Arg']].filter(([, t]) => p.chain.some((a) => t.includes(a)))
  // Rows run to and fro like a snake, so that neighbours in the chain stay neighbours in the picture.
  const spot = (i: number) => { const row = Math.floor(i / ROW), k = i % ROW; return [24 + (row % 2 ? ROW - 1 - k : k) * W + (340 - 48 - (ROW - 1) * W) / 2, 18 + row * H] as const }
  const draw = (have: number[], label: string) => { const { cut, pieces } = cleaveAt(p.chain, have), small = new Set(pieces.filter((g) => g.length <= 3).flat()); return (
    <svg viewBox={`0 0 340 ${Math.ceil(p.chain.length / ROW) * H + 4}`} role="img" aria-label={label}>
      {p.chain.slice(1).map((_, i) => { const [a, b] = [spot(i), spot(i + 1)]; return cut.has(i) ? null : <path key={i} d={`M${a}L${b}`} stroke="var(--ink)" strokeWidth={3} /> })}
      {p.chain.map((a, i) => { const [x, y] = spot(i), c = WHO[a] ?? 'var(--ink-3)'; return <g key={i}><rect x={x - 15} y={y - 11} width={30} height={22} rx={9} fill={small.has(i) ? 'var(--soft-gold)' : 'var(--surface)'} stroke={c} strokeWidth={2.4} style={{ transition: 'fill 0.3s' }} /><text x={x} y={y + 4} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={700}>{a}</text></g> })}
    </svg>
  ) }
  return (
    <div className="plot">
      {p.patient && <><div className="small center"><strong>In the patient’s gut</strong></div>{draw(p.patient, `The patient: ${cleaveAt(p.chain, p.patient).out.pieces} pieces`)}<div className="small center"><strong>With your settings</strong></div></>}
      {draw(on, `${out.pieces} pieces, the longest with ${out.longest} letters`)}
      <div className="plot-legend">{kinds.map(([c, t]) => <span key={t}><i style={{ background: c, width: 10, height: 10, borderRadius: 4 }} />{t}</span>)}<span>filled: small enough to take in</span></div>
      <div className="chips" style={{ margin: '10px 0' }} role="group" aria-label="What’s in the gut">{show.map((k) => <button key={k} type="button" className="chip" aria-pressed={!!on[k]} onClick={() => setOn(on.map((v, j) => (j === k ? 1 - v : v)))}>{awake(on, k) ? CUTTERS[k].awake : CUTTERS[k].name}{on[k] ? (awake(on, k) ? ': at work' : ': asleep') : ''}</button>)}</div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        <div><span>pieces <b>{out.pieces}</b></span><span>longest <b>{out.longest}</b></span><span>ready to take in <b>{Math.round(out.ready)}%</b></span></div>
        {solved && p.done && <div><span>{p.done}</span></div>}
      </div>
    </div>
  )
}
