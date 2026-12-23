import { useMemo, useState } from 'react'
import { pairsOf } from '../engine/net'
import { nudgeNext, nudgeSpots, nudgeStart, nudgeWrong, type NudgeSetup } from '../engine/netPics'
import { Goal } from './Goal'
import { COLORS, Mark, Square, X, Y } from './Square'
import { num } from './Sliders'

/** One neuron learns by looking at one picture after the other: right, nothing happens; wrong, its line moves. */
export function Nudge({ params: p }: { params: NudgeSetup }) {
  const list = useMemo(() => nudgeSpots(p), [p]), pts = useMemo(() => pairsOf(list), [list]), [s, setS] = useState(() => nudgeStart(p)), wrong = nudgeWrong(pts, s.line), [a, b, c] = s.line, n = 60, k = 10 / n
  const side = useMemo(() => Array.from({ length: n * n }, (_, i) => (a * (((i % n) + 0.5) * k - 5) / 2.5 + (b * ((Math.floor(i / n) + 0.5) * k - 5)) / 2.5 + c >= 0 ? 1 : 0)), [a, b, c, k])
  const run = (m: number) => { let q = s; for (let i = 0; i < m; i++) q = nudgeNext(pts, q); setS(q) }, last = s.last && list[s.last.i]
  return (
    <div className="plot">
      <Square axes={p.axes} label={`${wrong} of ${list.length} on the wrong side`}>
        {([0, 1] as const).map((w) => <path key={w} d={side.map((v, i) => (v === w ? `M${X((i % n) * k).toFixed(1)},${Y((Math.floor(i / n) + 1) * k).toFixed(1)}h${(X(k) - X(0) + 0.2).toFixed(1)}v${(Y(0) - Y(k) + 0.2).toFixed(1)}H${X((i % n) * k).toFixed(1)}z` : '')).join('')} fill={COLORS[w]} fillOpacity={0.16} />)}
        {list.map((q, i) => <Mark key={i} x={q.x} y={q.y} c={q.c} />)}
        {last && <circle cx={X(last.x)} cy={Y(last.y)} r={11} fill="none" stroke={s.last!.wrong ? 'var(--red)' : 'var(--ink)'} strokeWidth={2.4} />}
      </Square>
      <div className="plot-legend">{p.names.map((m, i) => <span key={m}><i style={{ background: COLORS[i] }} />{m}</span>)}{s.last && <span>{s.last.wrong ? <b>Wrong: the line moved.</b> : 'Right: nothing changes.'}</span>}</div>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn small primary" onClick={() => run(1)}>Next picture</button>
        <button type="button" className="btn small ghost" onClick={() => run(list.length)}>A whole round</button>
        <button type="button" className="btn small ghost" onClick={() => setS(nudgeStart(p))}>From the start</button>
      </div>
      <div className="plot-read" aria-live="polite"><Goal goal={p.goal} solved={!wrong} /><div><span>looked at <b>{s.seen}</b></span><span>moves <b>{s.moves}</b></span><span>wrong now <b>{wrong}</b></span></div><div><span>weights <b>{num(a, 1)}</b> and <b>{num(b, 1)}</b>, start <b>{num(c, 1)}</b></span></div></div>
    </div>
  )
}
