import { useState } from 'react'
import { fuseAt, fuseSolved, type FuseSetup } from '../engine/nearest'
import { num, Sliders, startValues } from './Sliders'
import { useWon } from './useWon'

export interface FuseParams extends FuseSetup {
  names: string[]
  range: [number, number]
  unit: string
}

const W = 340
const ROW = 40
const COLOR = ['var(--plot-1)', 'var(--plot-2)', 'var(--ink-2)']

/** Several measurements of the same thing, each with its typical error, and the best answer from all of them. */
export function Fuse({ params }: { params: FuseParams }) {
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [count, setCount] = useState(params.stream ? 1 : params.b.length)
  const b = params.b.map((x, i) => set[`b${i}`] ?? x)
  const s = params.s.map((x, i) => set[`s${i}`] ?? x)
  const now = fuseAt(params, set, count)
  const before = params.stream && count > 1 ? fuseAt(params, set, count - 1) : null
  const gain = now.share[count - 1]
  const solved = !params.stream && fuseSolved(params, set)
  useWon(solved)
  const [from, to] = params.range
  const X = (v: number) => 14 + ((v - from) / (to - from)) * (W - 28)
  const row = (y: number, name: string, at: number, spread: number, color: string, share?: number, strong = false) => (
    <g key={name}>
      <text x={14} y={y - 9} className="svg-text" fontSize={12} fontWeight={800}>
        {name}
        {share !== undefined && ` · counts ${Math.round(share * 100)}%`}
      </text>
      <line x1={Math.max(4, X(at - spread))} x2={Math.min(W - 4, X(at + spread))} y1={y + 4} y2={y + 4} stroke={color} strokeOpacity={0.45} strokeWidth={strong ? 14 : 10} strokeLinecap="round" />
      <circle cx={X(at)} cy={y + 4} r={strong ? 7 : 5.5} fill={color} stroke="var(--surface)" strokeWidth={2} />
    </g>
  )
  const H = (count + 1) * ROW + 26
  const base = (count + 1) * ROW + 6
  const marks = Array.from({ length: 5 }, (_, i) => from + ((to - from) * i) / 4)
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Best answer ${num(now.x, 1)} ${params.unit}, typical error ${num(now.spread, 2)}`}>
        {marks.map((v) => (
          <g key={v}>
            <line x1={X(v)} x2={X(v)} y1={4} y2={base} stroke="var(--edge)" strokeWidth={0.8} />
            <text x={X(v)} y={base + 15} textAnchor="middle" className="svg-text" fontSize={11}>
              {num(v, Number.isInteger(v) ? 0 : 1)}
            </text>
          </g>
        ))}
        {b.slice(0, count).map((x, i) => row(20 + i * ROW, params.names[i] ?? `Measurement ${i + 1}`, x, s[i], COLOR[i % 3], now.share[i]))}
        {row(20 + count * ROW, 'Best answer', now.x, now.spread, 'var(--plot-3)', undefined, true)}
      </svg>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{params.stream ? params.goal.text : solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        {before && (
          <div>
            <span>
              {num(before.x, 2)} + <b>{num(gain, 2)}</b> × ({num(b[count - 1], 1)} − {num(before.x, 2)}) = <b>{num(now.x, 2)}</b>
            </span>
          </div>
        )}
        <div>
          <span>
            best answer{' '}
            <b>
              {num(now.x, 2)} {params.unit}
            </b>
          </span>
          <span>
            typical error{' '}
            <b>
              {num(now.spread, 2)} {params.unit}
            </b>
          </span>
        </div>
      </div>
      {params.stream && (
        <button type="button" className="btn small" onClick={() => setCount(count < b.length ? count + 1 : 1)}>
          {count < b.length ? 'Take the next measurement' : 'Start again'}
        </button>
      )}
    </div>
  )
}
