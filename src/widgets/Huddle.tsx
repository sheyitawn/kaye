import { useMemo, useState } from 'react'
import { huddleSolved, huddleSpots, huddleStart, huddleStep, type Huddle as State, type HuddleSetup } from '../engine/machinePics'
import { inertia, type P2 } from '../engine/machine'
import { Goal } from './Goal'
import { COLORS, Square, useDrag, X, Y } from './Square'
import { num } from './Sliders'

const CELLS = 34

function Centre({ at, c, move }: { at: P2; c: number; move?: (p: P2) => void }) {
  const drag = useDrag(at, 0.5, move ?? (() => {})), look = <><circle cx={X(at[0])} cy={Y(at[1])} r={move ? 24 : 10} fill="transparent" /><path d={`M${X(at[0]) - 8},${Y(at[1])}h16M${X(at[0])},${Y(at[1]) - 8}v16`} stroke="var(--surface)" strokeWidth={8} strokeLinecap="round" /><path d={`M${X(at[0]) - 8},${Y(at[1])}h16M${X(at[0])},${Y(at[1]) - 8}v16`} stroke={COLORS[c]} strokeWidth={4.5} strokeLinecap="round" /></>
  return move ? <g {...drag} aria-label={`Centre ${c + 1}. Arrow keys move it.`}>{look}</g> : <g>{look}</g>
}

/** Groups that find themselves: everyone goes to the nearest centre, every centre goes to the middle of its people. */
export function Huddle({ params: p }: { params: HuddleSetup }) {
  const pts = useMemo(() => huddleSpots(p), [p]), [go, setGo] = useState(0), fresh = (k: number, n: number): State => ({ mids: n === 0 && p.start && k === p.k ? p.start : huddleStart(p, k, n), of: null, rounds: 0, still: false }), [h, setH] = useState<State>(() => fresh(p.k, 0)), k = h.mids.length, solved = huddleSolved(p, h)
  const restart = (n: number) => { setGo(go + 1); setH(fresh(n, go + 1)) }, run = () => { let q = h; for (let i = 0; i < 80 && !q.still; i++) q = huddleStep(pts, q); setH(q) }
  const tiles = useMemo(() => h.of && Array.from({ length: CELLS * CELLS }, (_, i) => { const [x, y] = [((i % CELLS) + 0.5) * (10 / CELLS), (Math.floor(i / CELLS) + 0.5) * (10 / CELLS)]; return h.mids.reduce((b, m, j) => ((m[0] - x) ** 2 + (m[1] - y) ** 2 < (h.mids[b][0] - x) ** 2 + (h.mids[b][1] - y) ** 2 ? j : b), 0) }), [h]), w = X(10 / CELLS) - X(0)
  return (
    <div className="plot">
      {p.choose && <div className="chips">{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <button key={n} type="button" className="chip" aria-pressed={k === n} onClick={() => restart(n)}>{n}</button>)}</div>}
      <Square axes={p.axes} label={`${pts.length} points, ${k} centres, ${h.rounds} rounds`}>
        {tiles?.map((c, i) => <rect key={i} x={X((i % CELLS) * (10 / CELLS))} y={Y((Math.floor(i / CELLS) + 1) * (10 / CELLS))} width={w} height={w} shapeRendering="crispEdges" fill={COLORS[c]} fillOpacity={0.13} />)}
        {pts.map((q, i) => <circle key={i} cx={X(q[0])} cy={Y(q[1])} r={4.2} fill={h.of ? COLORS[h.of[i]] : 'var(--ink-3)'} stroke="var(--surface)" strokeWidth={1} />)}
        {h.mids.map((m, c) => <Centre key={c} at={m} c={c} move={h.of || h.rounds ? undefined : (v) => setH({ ...h, mids: h.mids.map((q, j) => (j === c ? v : q)) })} />)}
      </Square>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn small primary" disabled={h.still} onClick={() => setH(huddleStep(pts, h))}>{h.of ? 'Move the centres' : 'Everyone to the nearest'}</button>
        <button type="button" className="btn small ghost" disabled={h.still} onClick={run}>Run to the end</button>
        <button type="button" className="btn small ghost" onClick={() => restart(k)}>New start</button>
      </div>
      <div className="plot-read" aria-live="polite"><Goal goal={p.goal} solved={solved} /><div><span>rounds <b>{h.rounds}</b></span>{!p.plain && <span>sum of squares <b>{h.of ? num(inertia(pts, h.mids), 0) : '–'}</b></span>}<span>{h.still ? 'Nothing moves any more.' : h.of ? 'Still moving.' : 'Drag the crosses if you like.'}</span></div></div>
    </div>
  )
}
