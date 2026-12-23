import { useMemo, useState } from 'react'
import { pilesAt, pilesSolved, type PilesSetup } from '../engine/machinePics'
import { Goal } from './Goal'
import { num } from './Sliders'

const PILES = ['learn', 'choose', 'exam', 'all three'], TINT = ['var(--plot-2)', 'var(--plot-3)', 'var(--gold)', 'var(--ink-3)']

/** Every trip goes onto one pile, or gets shuffled over all of them. What does the exam say then, and what does a new trip say? */
export function Piles({ params: p }: { params: PilesSetup }) {
  const [pile, setPile] = useState<number[]>(p.start ?? p.trips.map(() => 3)), q = useMemo(() => pilesAt(p, pile), [p, pile]), solved = pilesSolved(p, pile), short = (v: number) => (Number.isFinite(v) ? `${num(v, 0)}%` : '–')
  return (
    <div className="plot">
      <div className="plot-read"><Goal goal={p.goal} solved={solved} /></div>
      {p.trips.map((t, i) => (
        <div key={t.name} className="row between" style={{ gap: 8, padding: '6px 0', borderBottom: '1px solid var(--line)', flexWrap: 'wrap' }}>
          <span className="small"><b>{t.name}</b>, {t.tag}<br /><span className="muted">{t.n} pictures</span></span>
          <span className="chips" style={{ margin: 0 }}>{PILES.map((n, k) => <button key={n} type="button" className="chip" aria-pressed={pile[i] === k} aria-label={`${t.name}: ${n}`} onClick={() => setPile(pile.map((v, j) => (j === i ? k : v)))}>{n}</button>)}</span>
        </div>
      ))}
      <svg viewBox="0 0 340 30" role="img" aria-label={`Learn ${num(q.shares[0], 0)} percent, choose ${num(q.shares[1], 0)}, exam ${num(q.shares[2], 0)}`}>
        {q.shares.map((v, k) => <rect key={k} x={(340 * q.shares.slice(0, k).reduce((a, b) => a + b, 0)) / 100} y={3} width={Math.max(0, 3.4 * v - 2)} height={24} rx={5} fill={TINT[k]} />)}
      </svg>
      <div className="plot-legend">{q.shares.map((v, k) => <span key={k}><i style={{ background: TINT[k] }} />{PILES[k]} <b>{num(v, 0)}%</b></span>)}</div>
      <div className="plot-read" aria-live="polite">
        <div><span>right in your exam <b>{short(q.exam)}</b></span><span>right on 60 new trips <b>{short(q.real)}</b></span></div>
        <div><span>{q.leak ? `${q.leak} ${q.leak === 1 ? 'trip sits' : 'trips sit'} on several piles.` : 'No trip sits on two piles.'} {q.lacks[0].length || q.lacks[2 - 1].length ? [q.lacks[0].length ? `Nothing to learn from for: ${q.lacks[0].join(', ')}.` : '', q.lacks[1].length ? `Not in the exam: ${q.lacks[1].join(', ')}.` : ''].join(' ') : 'Every kind of day is in the learning pile and in the exam.'}</span></div>
      </div>
    </div>
  )
}
