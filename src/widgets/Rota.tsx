import { useState } from 'react'
import { rotaStart, rotaWrong, type RotaSetup } from '../engine/fuel'
import { Goal } from './Goal'

const TINT = ['var(--soft-gold)', 'var(--soft-blue)', 'color-mix(in srgb, var(--red) 24%, var(--surface))', 'var(--surface-2)'], EDGE = ['var(--gold)', 'var(--plot-1)', 'var(--red)', 'var(--ink-3)']
/** Who does what, and when: tap a cell until it says the right thing. */
export function Rota({ params: p }: { params: RotaSetup }) {
  const [cells, setCells] = useState(() => rotaStart(p)), [asked, setAsked] = useState(false), wrong = rotaWrong(p, cells), solved = !wrong.length, empty = cells.flat().some((v) => v < 0), first = p.rows[wrong[0]?.[0]]
  const tap = (i: number, c: number) => { setAsked(false); setCells(cells.map((r, k) => (k === i ? r.map((v, q) => (q === c ? (v + 1) % p.kinds.length : v)) : r))) }
  return (
    <div className="plot">
      <div style={{ display: 'grid', gridTemplateColumns: `minmax(76px, 1.1fr) repeat(${p.cols.length}, 1fr)`, gap: 6, alignItems: 'center' }}>
        <span />{p.cols.map((c) => <b key={c} className="small center">{c}</b>)}
        {p.rows.map((r, i) => [
          <b key={r.label} className="small">{r.label}</b>,
          ...cells[i].map((v, c) => {
            const given = r.given?.includes(c), bad = asked && !solved && !empty && wrong.some(([a, b]) => a === i && b === c)
            return <button key={`${r.label}${c}`} type="button" disabled={given || solved} aria-label={`${r.label}, ${p.cols[c]}: ${v < 0 ? 'empty' : p.kinds[v]}`} onClick={() => tap(i, c)} style={{ minHeight: 46, padding: '4px 2px', borderRadius: 12, fontSize: 13, fontWeight: 700, lineHeight: 1.15, color: 'var(--ink)', background: v < 0 ? 'var(--surface)' : TINT[v], border: `2px ${bad ? 'dashed' : 'solid'} ${bad ? 'var(--red)' : v < 0 ? 'var(--line)' : EDGE[v]}`, opacity: 1 }}>{v < 0 ? '?' : p.kinds[v]}</button>
          }),
        ])}
      </div>
      <div className="chips" style={{ margin: '10px 0' }}>{!solved && <button type="button" className="btn small" disabled={empty} onClick={() => setAsked(true)}>{empty ? 'Fill every cell first' : 'Check'}</button>}</div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        {asked && !solved && <div><span>Not right yet: <b>{wrong.length}</b>. {first?.label}: {first?.why}</span></div>}
        {solved && p.done && <div><span>{p.done}</span></div>}
      </div>
    </div>
  )
}
