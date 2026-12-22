import { useState } from 'react'
import { gram } from '../engine/nearest'
import { scale, type Vec } from '../engine/plane'
import { Arrow, Board, mapper, pair } from './Board'
import { num } from './Sliders'

/** Two decimals, or none for a whole number. */
const neat = (v: number) => num(v, Math.abs(v - Math.round(v)) < 0.005 ? 0 : 2)

export interface GramParams {
  a: Vec
  b: Vec
  drag?: boolean
  r?: number
}

const A = 'var(--plot-1)'
const B = 'var(--plot-2)'
const Q = 'var(--plot-3)'

/** Two arrows made square and one long, a step at a time. */
export function Gram({ params }: { params: GramParams }) {
  const r = params.r ?? 5
  const [a, setA] = useState<Vec>(params.a)
  const [b, setB] = useState<Vec>(params.b)
  const [step, setStep] = useState(0)
  const m = mapper(r)
  const ok = a[0] !== 0 || a[1] !== 0
  const g = gram(ok ? a : [1, 0], b)
  const cast = scale(g.r12, g.q1)
  const flat = g.r22 < 1e-9
  const says = [
    'Two arrows, slanted to each other. Drag them if you like.',
    `Shrink a to length 1: that’s q₁. Its length was ${neat(g.r11)}.`,
    `The shadow of b on q₁ is ${neat(g.r12)} long. That part of b is nothing new.`,
    flat ? 'Take the shadow away, and nothing is left. b said nothing new.' : 'Take the shadow away. What’s left stands square to q₁.',
    `Shrink it to length 1: that’s q₂. Its length was ${neat(g.r22)}.`,
  ]
  const last = flat ? 3 : 4
  const at = Math.min(step, last)
  const cell = (v: number, shown: boolean) => <span className="mul-cell">{shown ? neat(v) : '·'}</span>
  return (
    <div className="plot">
      <Board r={r} snap={0.5} label="Two arrows to make square" handles={params.drag === false ? [] : [{ name: 'a', at: a, color: A, move: setA }, { name: 'b', at: b, color: B, move: setB }]}>
        <Arrow r={r} to={a} color={A} name="a" />
        <Arrow r={r} to={b} color={B} name="b" />
        {at >= 2 && <line x1={m.x(0)} y1={m.y(0)} x2={m.x(cast[0])} y2={m.y(cast[1])} stroke={Q} strokeOpacity={0.45} strokeWidth={8} strokeLinecap="round" />}
        {at >= 2 && <Arrow r={r} from={cast} to={b} color="var(--ink-2)" dashed />}
        {at >= 3 && !flat && <Arrow r={r} to={g.rest} color="var(--ink-2)" />}
        {at >= 1 && <Arrow r={r} to={g.q1} color={Q} name="q₁" wide={4} />}
        {at >= 4 && <Arrow r={r} to={g.q2} color={Q} name="q₂" wide={4} />}
      </Board>
      <p className="mul-say" aria-live="polite">
        {says[at]}
      </p>
      <div className="row center" style={{ gap: 10, justifyContent: 'center' }}>
        <button type="button" className="btn small" onClick={() => setStep(at < last ? at + 1 : 0)}>
          {at < last ? 'Next step' : 'Start again'}
        </button>
      </div>
      <div className="plot-read">
        <div>
          {at >= 1 && (
            <span>
              q₁ = <b>{pair(g.q1, 2)}</b>
            </span>
          )}
          {at >= 4 && (
            <span>
              q₂ = <b>{pair(g.q2, 2)}</b>
            </span>
          )}
        </div>
        <div className="row" style={{ gap: 10, alignItems: 'center' }}>
          <span>R =</span>
          <div className="mul-table" style={{ gridTemplateColumns: 'repeat(2, minmax(46px, auto))' }}>
            {cell(g.r11, at >= 1)}
            {cell(g.r12, at >= 2)}
            <span className="mul-cell">0</span>
            {cell(g.r22, at >= 3)}
          </div>
        </div>
      </div>
    </div>
  )
}
