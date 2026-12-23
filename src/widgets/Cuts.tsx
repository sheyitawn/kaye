import { useMemo, useState } from 'react'
import { cutPriceOf, cutsSolved, cutSpots, lost, messOf, roomsOf, type Cut, type CutsSetup } from '../engine/machinePics'
import { Goal } from './Goal'
import { COLORS, Mark, Square, X, Y } from './Square'
import { num, Sliders } from './Sliders'
import { share } from '../engine/machine'

export type CutsParams = CutsSetup & { /** Fixed cuts to look at, without buttons. */ look?: boolean }

/** Cut the picture into boxes, one straight cut after the other, until each box holds one kind. */
export function Cuts({ params: p }: { params: CutsParams }) {
  const [cuts, setCuts] = useState<Cut[]>(p.cuts ?? []), [on, setOn] = useState(0), [by, setBy] = useState<0 | 1>(0), [at, setAt] = useState(5)
  const list = useMemo(() => cutSpots(p), [p]), rooms = roomsOf(list, cuts), k = p.names.length, r = rooms[on] ?? rooms[0], [lo, hi] = by ? [r.y0, r.y1] : [r.x0, r.x1], here = Math.max(lo + 0.25, Math.min(hi - 0.25, at)), q = cutPriceOf(r, k, by, here), bad = rooms.reduce((s, x) => s + lost(x, k), 0), cost = rooms.reduce((s, x) => s + (x.spots.length * messOf(x, k)) / list.length, 0), most = p.goal?.cuts ?? 6
  const cut = () => { setCuts([...cuts, { on, by, at: here }]); const next = roomsOf(list, [...cuts, { on, by, at: here }]), worst = next.reduce((b, x, i) => (lost(x, k) > lost(next[b], k) ? i : b), 0); setOn(worst) }
  const back = () => { setCuts(cuts.slice(0, -1)); setOn(0) }, free = !p.look && cuts.length < most
  return (
    <div className="plot">
      <Square axes={p.axes} label={`${rooms.length} boxes, ${bad} patches in the wrong box`}>
        {rooms.map((x, i) => { const s = share(x.spots, k), c = s.indexOf(Math.max(...s)); return <rect key={i} x={X(x.x0)} y={Y(x.y1)} width={X(x.x1) - X(x.x0)} height={Y(x.y0) - Y(x.y1)} fill={COLORS[c]} fillOpacity={x.spots.length ? 0.05 + 0.24 * Math.max(0, 1 - 2 * messOf(x, k)) : 0} stroke={free && i === on && rooms.length > 1 ? 'var(--ink)' : 'var(--ink-3)'} strokeWidth={free && i === on && rooms.length > 1 ? 2.6 : 1.4} style={{ cursor: p.look ? undefined : 'pointer' }} onClick={() => !p.look && setOn(i)} /> })}
        <g style={{ pointerEvents: 'none' }}>
          {list.map((s, i) => <Mark key={i} x={s.x} y={s.y} c={s.c} />)}
          {!p.plain && rooms.map((x, i) => <text key={i} x={X(x.x0) + 5} y={Y(x.y1) + 14} className="svg-text halo" fontSize={11}>{num(messOf(x, k), 2)}</text>)}
          {free && <path d={by ? `M${X(r.x0)},${Y(here)}H${X(r.x1)}` : `M${X(here)},${Y(r.y0)}V${Y(r.y1)}`} stroke="var(--ink)" strokeWidth={2.4} strokeDasharray="6 4" />}
        </g>
      </Square>
      <div className="plot-legend">{p.names.map((n, i) => <span key={n}><i style={{ background: COLORS[i] }} />{n}</span>)}{free && rooms.length > 1 && <span>Tap a box to work on it.</span>}</div>
      {free && <>
        <div className="chips">{([0, 1] as const).map((b) => <button key={b} type="button" className="chip" aria-pressed={by === b} onClick={() => { setBy(b); setAt(b ? (r.y0 + r.y1) / 2 : (r.x0 + r.x1) / 2) }}>cut by {p.axes[b]}</button>)}</div>
        <Sliders sliders={[{ param: 'at', label: `${p.axes[by]} up to`, min: lo + 0.25, max: hi - 0.25, step: 0.25, value: 5 }]} values={{ at: here }} onChange={(v) => setAt(v.at)} />
        {!p.plain && <div className="plot-read"><div><span>mess on one side <b>{num(q.left, 2)}</b></span><span>on the other <b>{num(q.right, 2)}</b></span><span>price of this cut <b>{num(q.cost, 3)}</b></span></div></div>}
      </>}
      {!p.look && <div className="row" style={{ gap: 8 }}>{free && <button type="button" className="btn small primary" onClick={cut}>Cut here</button>}{cuts.length > (p.cuts?.length ?? 0) && <button type="button" className="btn small ghost" onClick={back}>Take back the last cut</button>}</div>}
      <div className="plot-read" aria-live="polite"><Goal goal={p.goal} solved={cutsSolved(p, cuts)} /><div><span>cuts <b>{cuts.length}{p.goal ? ` of ${most}` : ''}</b></span><span>in the wrong box <b>{bad}</b></span>{!p.plain && <span>mess left <b>{num(cost, 3)}</b></span>}</div></div>
    </div>
  )
}
