import { useState } from 'react'
import { CURVES, hingeGap, hingeMore, hingeMove, hingesOf, type HingesSetup } from '../engine/netPics'
import type { P2 } from '../engine/machine'
import { Goal } from './Goal'
import { COLORS, Square, useDrag, X, Y } from './Square'
import { num } from './Sliders'

function Corner({ at, move, name }: { at: P2; move: (p: P2) => void; name: string }) {
  const drag = useDrag(at, 0.25, move)
  return <g {...drag} aria-label={`${name}. Arrow keys move it.`}><circle cx={X(at[0])} cy={Y(at[1])} r={22} fill="transparent" /><circle cx={X(at[0])} cy={Y(at[1])} r={7.5} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={2} /></g>
}

/** A curve made of straight pieces: every corner is one neuron with a ReLU. Drag the corners onto the curve. */
export function Hinges({ params: p }: { params: HingesSetup }) {
  const [knots, setKnots] = useState(p.knots), h = hingesOf(knots), gap = hingeGap(p, knots), f = CURVES[p.curve].f, most = Math.max(1, ...h.hinges.map((q) => Math.abs(q.turn) * (10 - q.knee)), Math.abs(h.slope) * 10), y = (v: number) => 45 - (38 * v) / most
  return (
    <div className="plot">
      <Square label={`${h.hinges.length} hinges, off by ${num(gap)} on average`}>
        <path d={Array.from({ length: 101 }, (_, i) => `${i ? 'L' : 'M'}${X(i / 10).toFixed(1)},${Y(f(i / 10)).toFixed(1)}`).join('')} fill="none" stroke="var(--plot-2)" strokeWidth={5} strokeOpacity={0.45} strokeLinecap="round" />
        <path d={knots.map((k, i) => `${i ? 'L' : 'M'}${X(k[0])},${Y(k[1])}`).join('')} fill="none" stroke="var(--plot-1)" strokeWidth={2.4} />
        {knots.map((k, i) => <Corner key={i} at={k} name={i === 0 ? 'Left end' : i === knots.length - 1 ? 'Right end' : `Corner ${i}`} move={(q) => setKnots(hingeMove(knots, i, q))} />)}
      </Square>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-2)' }} />{CURVES[p.curve].name}</span><span><i style={{ background: 'var(--plot-1)' }} />the network</span></div>
      <svg viewBox="0 0 340 106" role="img" aria-label="The pieces that are added up">
        <line x1={X(0)} x2={X(10)} y1={y(0)} y2={y(0)} stroke="var(--edge)" />
        <path d={`M${X(0)},${y(0)}L${X(10)},${y(h.slope * 10)}`} stroke="var(--ink-3)" strokeWidth={2} strokeDasharray="5 4" fill="none" />
        {h.hinges.map((q, i) => <path key={i} d={`M${X(0)},${y(0)}H${X(q.knee)}L${X(10)},${y(q.turn * (10 - q.knee))}`} fill="none" stroke={COLORS[(i + 2) % 8]} strokeWidth={2.4} />)}
        <text x={X(0)} y={102} className="svg-text" fontSize={11}>what is added up: a straight line and {h.hinges.length} hinge{h.hinges.length === 1 ? '' : 's'}</text>
      </svg>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn small primary" disabled={h.hinges.length >= p.most} onClick={() => setKnots(hingeMore(knots))}>One more hinge</button>
        <button type="button" className="btn small ghost" disabled={!h.hinges.length} onClick={() => setKnots([...knots.slice(0, -2), knots.at(-1)!])}>One fewer</button>
      </div>
      <div className="plot-read" aria-live="polite"><Goal goal={p.goal} solved={!!p.goal && gap <= p.goal.gap} /><div><span>hinges <b>{h.hinges.length} of {p.most}</b></span><span>off by <b>{num(gap)}</b></span></div></div>
    </div>
  )
}
