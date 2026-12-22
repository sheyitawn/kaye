import { useState } from 'react'
import { caught, RULE_STEP, ruleSolved, type RuleSetup } from '../engine/calc'
import { num } from './Sliders'
import { useWon } from './useWon'

const UPPER = 'var(--plot-1)'
const LOWER = 'var(--plot-2)'
const MARKS = [...Array.from({ length: 10 }, (_, i) => 1 + i / 10), ...Array.from({ length: 15 }, (_, i) => 2 + i / 5), ...Array.from({ length: 11 }, (_, i) => 5 + i / 2)]

/** A slide rule: both scales are logarithms, so pushing one along the other multiplies. */
export function Rule({ params }: { params: RuleSetup }) {
  const [s, setS] = useState(params.start ?? 0)
  const solved = ruleSolved(params, s)
  useWon(solved)
  const k = 160
  const x = (v: number, shift = 0) => 10 + (Math.log10(v) + shift) * k
  const scale = (y: number, dir: 1 | -1, color: string, shift: number, decades: number) => (
    <g>
      <rect x={x(1, shift) - 6} y={dir > 0 ? y - 38 : y} width={decades * k + 12} height={38} rx={5} fill="var(--surface-2, var(--surface))" stroke={color} strokeWidth={1.6} />
      {(decades > 1 ? [...MARKS, ...MARKS.slice(1).map((v) => 10 * v)] : MARKS).map((v) => {
        const one = v > 10 ? v / 10 : v
        const whole = Math.abs(one - Math.round(one)) < 1e-9
        return <path key={v} d={`M${x(v, shift)},${y}v${-dir * (whole ? 14 : 7)}`} stroke={color} strokeWidth={whole ? 1.6 : 0.9} />
      })}
      {[1, 2, 3, 4, 5, 6, 8, 10, 20, 30, 40, 60, 100].filter((v) => v <= 10 ** decades).map((v) => (
        <text key={v} x={x(v, shift) - (v === 100 ? 5 : 0)} y={dir > 0 ? y - 20 : y + 29} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={700} style={{ fill: color }}>
          {v}
        </text>
      ))}
    </g>
  )
  const at = 10 ** s
  return (
    <div className="plot">
      <svg viewBox="0 0 340 112" role="img" aria-label="Two sliding scales whose lengths are logarithms">
        {scale(56, 1, UPPER, s, 1)}
        {scale(56, -1, LOWER, 0, 2)}
        <path d={`M${x(1, s)},40V72`} stroke="var(--ink)" strokeWidth={2.6} />
        <path d={`M${x(params.look, s)},40V72`} stroke="var(--ink)" strokeWidth={2.6} strokeDasharray="5 3" />
      </svg>
      <label className="plot-slider">
        <span className="row between small">
          <span>Push the upper scale along</span>
          <strong>{num(s, 3)}</strong>
        </span>
        <input type="range" min={0} max={1} step={RULE_STEP} value={s} onChange={(e) => setS(caught(Number(e.target.value)))} />
      </label>
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        <div>
          <span>
            upper <b style={{ color: UPPER }}>1</b> stands on lower <b style={{ color: LOWER }}>{num(at)}</b>
          </span>
        </div>
        <div>
          <span>
            upper <b style={{ color: UPPER }}>{params.look}</b> points to <b style={{ color: LOWER }}>{num(params.look * at)}</b>
          </span>
        </div>
      </div>
    </div>
  )
}
