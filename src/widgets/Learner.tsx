import { useRef, useState } from 'react'
import { bestRoute, flatQ, LEARNER, trip, type LearnerSetup } from '../engine/seeMore'
import { seeded } from '../engine/filters'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type LearnerParams = Omit<LearnerSetup, 'sliders'> & { sliders?: Slider[] }

/** A boat that knows nothing and tries. After every move it corrects its opinion of the move before. */
export function Learner({ params: p }: { params: LearnerParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), [q, setQ] = useState(() => flatQ(p)), [n, setN] = useState(0), [path, setPath] = useState<[number, number][]>([]), [pay, setPay] = useState(0), dice = useRef(seeded(p.set?.seed ?? 1)), h = p.map.length, w = p.map[0].length, c = 330 / w, best = bestRoute(p, q), top = Math.max(1, ...q.flat()), low = Math.min(-1, ...q.map((r) => Math.max(...r)))
  const go = (m: number) => { let now = q, last: ReturnType<typeof trip> | undefined; for (let i = 0; i < m; i++) { last = trip(p, now, { ...LEARNER, ...p.set, ...vals }, dice.current); now = last.q } setQ(now); setN(n + m); setPath(last!.path); setPay(last!.pay) }
  const again = () => { setQ(flatQ(p)); setN(0); setPath([]); setPay(0); dice.current = seeded(p.set?.seed ?? 1) }, at = ([r, k]: [number, number]): [number, number] => [5 + (k + 0.5) * c, 5 + (r + 0.5) * c]
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${h * c + 10}`} role="img" aria-label={`After ${n} trips the best known way takes ${best.steps < 99 ? `${best.steps} moves` : 'too long'}`}>
        {p.map.flatMap((r, i) => [...r].map((ch, j) => { const k = i * w + j, v = q[k], m = Math.max(...v), a = v.indexOf(m), [x, y] = at([i, j]), known = v.some((z) => z !== 0); return <g key={k}>
          <rect x={5 + j * c} y={5 + i * c} width={c} height={c} fill={ch === '#' ? 'var(--ink-3)' : ch === 'G' ? 'var(--gold)' : ch === 'N' ? 'var(--red)' : m >= 0 ? 'var(--plot-1)' : 'var(--plot-2)'} fillOpacity={ch === '#' ? 0.6 : ch === 'G' || ch === 'N' ? 0.55 : known ? 0.06 + 0.4 * (m >= 0 ? m / top : m / low) : 0} stroke="var(--edge)" />
          {ch === 'G' && <text x={x} y={y + 5} textAnchor="middle" fontSize={13} fontWeight={800} style={{ fill: 'var(--ink)' }}>quay</text>}{ch === 'N' && <text x={x} y={y + 5} textAnchor="middle" fontSize={13} fontWeight={800} style={{ fill: 'var(--ink)' }}>nets</text>}{ch === 'S' && <text x={x} y={y - c * 0.28} textAnchor="middle" className="svg-text" fontSize={10}>start</text>}
          {(ch === '.' || ch === 'S') && known && <><path d="M-9,0H7M1,-6L8,0L1,6" transform={`translate(${x} ${y}) rotate(${[0, 90, 180, 270][a]})`} fill="none" stroke="var(--ink)" strokeWidth={2.4} /><text x={x} y={y + c * 0.38} textAnchor="middle" className="svg-text" fontSize={10}>{num(m, 1)}</text></>}
        </g> }))}
        {path.length > 1 && <path d={`M${path.map((s) => at(s).join(',')).join('L')}`} fill="none" stroke="var(--violet)" strokeWidth={3} strokeOpacity={0.6} strokeLinejoin="round" strokeLinecap="round" />}
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--violet)' }} />the last trip</span><span>arrow and number: the best move known, and what it promises</span></div>
      <Sliders sliders={p.sliders ?? []} values={vals} onChange={setVals} />
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>{[1, 10, 100].map((m) => <button key={m} type="button" className={`btn small ${m === 1 ? 'primary' : 'ghost'}`} onClick={() => go(m)}>{m === 1 ? 'One trip' : `${m} trips`}</button>)}<button type="button" className="btn small ghost" onClick={again}>Forget all</button></div>
      <div className="plot-read" aria-live="polite"><Goal goal={p.goal} solved={!!p.goal && best.steps <= p.goal.steps} /><div><span>trips <b>{n}</b></span><span>last trip <b>{n ? num(pay, 0) : '–'}</b> points</span><span>best way known <b>{best.steps < 99 ? `${best.steps} moves` : '–'}</b></span></div></div>
    </div>
  )
}
