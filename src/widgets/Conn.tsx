import { useMemo, useState } from 'react'
import { beside, connRun, fold, MEETINGS, ORDERS, RAD, type ConnSetup, type Order, type Ship } from '../engine/road'
import type { Pt } from '../engine/plotModels'
import { Arrow, Board, mapper } from './Board'
import { Goal } from './Goal'
import { Horizon } from './Navlights'
import { Craft } from './Quays'
import { num } from './Sliders'
import { useFilm } from './useFilm'
import { play } from '../ui/sound'

export type ConnParams = ConnSetup & { goal?: { text: string } }

function Round({ p, i, on }: { p: ConnParams; i: number; on: (right: boolean) => void }) {
  const w = p.rounds[i], { r, at = [0, 0], own = [0, 0, 0, 1.5] as Ship } = p, [order, setOrder] = useState<Order | null>(null), q = useMemo(() => connRun(p, w, order ?? 'hold'), [p, w, order]), [t, controls, run] = useFilm(q.s.T, 8), m = mapper(r)
  const past = q.film.filter((f) => f.t <= t + 1e-9), now = order ? past.at(-1)! : q.film[0], X = (e: number) => m.x(e - at[0]), Y = (n: number) => m.y(n - at[1]), line = (who: 'a' | 'b') => q.film.filter((_, k) => k % 4 === 0).map((f, k) => `${k ? 'L' : 'M'}${X(f[who][0]).toFixed(1)},${Y(f[who][1]).toFixed(1)}`).join('')
  const right = order && w.right.includes(order), tip = (s: Ship): Pt => { const l = Math.min(0.4 * r, 0.16 * r + 0.03 * r * s[3]); return [s[0] - at[0] + l * Math.sin(s[2] * RAD), s[1] - at[1] + l * Math.cos(s[2] * RAD)] }
  const choose = (o: Order) => { setOrder(o); run(); const ok = w.right.includes(o); play(ok ? 'correct' : 'wrong'); on(ok) }
  return (
    <>
      <p className="small" style={{ margin: 0 }}><b>{i + 1} of {p.rounds.length}.</b> {w.text}</p>
      {p.night && <Horizon kind={w.kind ?? 0} turn={fold(180 - beside(w.her, own))} />}
      <Board r={r} snap={1} bare handles={[]} label={order ? `Closest ${num(q.out.d, 0)} metres` : 'The meeting, before you decide'}>
        {order && <><circle cx={X(now.a[0])} cy={Y(now.a[1])} r={q.s.safe * m.k} fill="var(--plot-3)" fillOpacity={0.12} stroke="var(--plot-3)" /><path d={line('a')} fill="none" stroke="var(--plot-1)" strokeWidth={2.2} strokeOpacity={0.6} /><path d={line('b')} fill="none" stroke="var(--plot-2)" strokeWidth={2.2} strokeOpacity={0.6} /></>}
        {!order && <><Arrow r={r} from={[own[0] - at[0], own[1] - at[1]]} to={tip(own)} color="var(--plot-1)" /><Arrow r={r} from={[w.her[0] - at[0], w.her[1] - at[1]]} to={tip(w.her)} color="var(--plot-2)" /></>}
        <Craft at={[now.b[0] - at[0], now.b[1] - at[1], now.b[2] * RAD]} m={m} color="var(--plot-2)" size={1.5} />
        <Craft at={[now.a[0] - at[0], now.a[1] - at[1], now.a[2] * RAD]} m={m} color="var(--plot-1)" />
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />you</span>
        <span><i style={{ background: 'var(--plot-2)' }} />the other, {num(w.her[3], 1)} m/s</span>
        {order && <span>By angles: <b>{MEETINGS[q.out.cls]}</b></span>}
      </div>
      {!order && <div className="choice-grid">{(Object.keys(ORDERS) as Order[]).map((o) => <button key={o} type="button" className="btn small" data-sound="none" onClick={() => choose(o)}>{ORDERS[o]}</button>)}</div>}
      {order && controls}
      {order && <div className="plot-read" aria-live="polite"><div><span><b>{right ? 'Right.' : `Not “${ORDERS[order].toLowerCase()}”.`}</b> {w.why}</span></div><div><span>closest <b>{num(q.out.d, 0)} m</b></span></div></div>}
    </>
  )
}

/** A row of meetings: decide, then watch what comes of it. */
export function Conn({ params }: { params: ConnParams }) {
  const [i, setI] = useState(0), [marks, setMarks] = useState<boolean[]>([]), [go, setGo] = useState(0), all = params.rounds.length, right = marks.filter(Boolean).length, over = marks.length === all, need = Math.ceil(0.75 * all)
  const again = () => { setI(0); setMarks([]); setGo(go + 1) }
  return (
    <div className="plot">
      <Round key={`${go} ${i}`} p={params} i={i} on={(ok) => setMarks([...marks, ok])} />
      {marks.length === i + 1 && <button type="button" className="btn small primary" onClick={over ? again : () => setI(i + 1)}>{over ? 'Once more' : 'Next'}</button>}
      <div className="plot-read"><Goal goal={params.goal ?? { text: `Get at least ${need} of ${all} right.` }} solved={over && right >= need} /><div><span>right so far <b>{right} of {marks.length}</b></span></div></div>
    </div>
  )
}
