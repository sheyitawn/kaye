import { useState } from 'react'
import { convolve } from '../engine/signals'
import { play } from '../ui/sound'
import { num } from './Sliders'

export interface ConvolveParams {
  x: number[]
  h: number[]
  /** The weights are divided by this, so thirds can be shown as 1, 1, 1. */
  div?: number
  /** Tapping an input bar steps it through 0 to this. 0: fixed. */
  max?: number
  /** The values a weight steps through when tapped. Empty: fixed. */
  weights?: number[]
  /** Find the weights that give this output. */
  goal?: number[]
  presets?: { label: string; h: number[]; div?: number }[]
}

const W = 340
const show = (v: number) => num(v, Number.isInteger(Math.round(v * 1000) / 1000) ? 0 : 2)

/** Slide the weights along the signal, multiply, add up. The signal and the weights can be changed. */
export function Convolve({ params }: { params: ConvolveParams }) {
  const [x, setX] = useState(params.x)
  const [h, setH] = useState(params.h)
  const [div, setDiv] = useState(params.div ?? 1)
  const [n, setN] = useState(0)
  const y = convolve(x, h).map((v) => v / div)
  const M = h.length
  const cols = x.length + 2 * (M - 1)
  const cw = W / cols
  const at = (i: number) => (i + M - 1 + 0.5) * cw
  const top = Math.max(...x, params.max ?? 0, 1)
  const range = [...y, ...(params.goal ?? []), 0]
  const hi = Math.max(...range, 1)
  const lo = Math.min(...range, 0)
  const Y0 = 78
  const inH = (v: number) => (v / top) * 58
  const OUT = 148
  const outY = (v: number) => OUT + 10 + ((hi - v) / (hi - lo || 1)) * 62
  const same = !!params.goal && params.goal.length === y.length && params.goal.every((g, i) => Math.abs(g - y[i]) < 0.005)
  const terms = h.map((w, j) => ({ w, v: x[n - j] })).filter((t) => t.v !== undefined)
  const change = (next: number[], d = div) => {
    setH(next)
    setDiv(d)
    const out = convolve(x, next).map((v) => v / d)
    play(params.goal && params.goal.every((g, i) => Math.abs(g - out[i]) < 0.005) ? 'quest' : 'select')
  }
  const go = (by: number) => {
    setN(Math.max(0, Math.min(y.length - 1, n + by)))
    play('tap')
  }
  return (
    <div className="plot convolve">
      <svg viewBox={`0 0 ${W} 238`} role="group" aria-label={`Signal ${x.join(', ')}. Weights ${h.join(', ')}${div === 1 ? '' : `, divided by ${div}`}. Output ${y.map(show).join(', ')}.`}>
        <text x={2} y={12} className="svg-text" fontSize={11}>
          signal{params.max ? ' (tap a bar)' : ''}
        </text>
        <text x={2} y={OUT + 2} className="svg-text" fontSize={11}>
          output{params.goal ? ' (dashed: the goal)' : ''}
        </text>
        <rect x={at(n - M + 1) - cw / 2} y={18} width={cw * M} height={108} rx={8} fill="var(--plot-1)" opacity={0.12} className="convolve-slide" />
        {x.map((v, i) => {
          const tap = () => (setX(x.map((a, k) => (k === i ? (a >= params.max! ? 0 : a + 1) : a))), play('select'))
          return (
            <g key={i} {...(params.max ? { role: 'button', tabIndex: 0, 'aria-label': `Sample ${i}: ${v}`, onClick: tap, onKeyDown: (e: React.KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), tap()), style: { cursor: 'pointer' } } : {})}>
              <rect x={at(i) - cw / 2} y={16} width={cw} height={70} fill="transparent" />
              <rect x={at(i) - cw * 0.34} y={Y0 - Math.max(inH(v), 2)} width={cw * 0.68} height={Math.max(inH(v), 2)} rx={3} fill="var(--plot-2)" />
              <text x={at(i)} y={Y0 - Math.max(inH(v), 2) - 4} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={700}>
                {show(v)}
              </text>
            </g>
          )
        })}
        {h.map((w, j) => (
          <g key={j} className="convolve-slide" style={{ transform: `translate(${at(n - j)}px, 106px)` }}>
            <rect x={-cw * 0.42} y={-15} width={cw * 0.84} height={30} rx={7} fill="var(--surface)" stroke="var(--plot-1)" strokeWidth={2} />
            <text textAnchor="middle" y={5} className="svg-text" fontSize={13} fontWeight={800}>
              {show(w)}
            </text>
          </g>
        ))}
        <line x1={0} x2={W} y1={outY(0)} y2={outY(0)} stroke="var(--edge)" strokeWidth={1} />
        {y.map((v, i) => (
          <g key={i} opacity={params.goal || i <= n ? 1 : 0.16}>
            {params.goal && <rect x={at(i) - cw * 0.42} y={Math.min(outY(params.goal[i]), outY(0)) - 1} width={cw * 0.84} height={Math.abs(outY(params.goal[i]) - outY(0)) + 2} rx={3} fill="none" stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="4 3" />}
            <rect x={at(i) - cw * 0.3} y={Math.min(outY(v), outY(0))} width={cw * 0.6} height={Math.max(Math.abs(outY(v) - outY(0)), 1.5)} rx={3} fill="var(--plot-1)" stroke={i === n ? 'var(--ink)' : 'none'} strokeWidth={2} />
            <text x={at(i)} y={v < 0 ? outY(v) + 12 : outY(v) - 4} textAnchor="middle" className="svg-text" fontSize={cw < 26 ? 9 : 11} fontWeight={i === n ? 800 : 500}>
              {i <= n || params.goal ? show(v) : ''}
            </text>
          </g>
        ))}
      </svg>
      <div className="plot-read" aria-live="polite">
        <div>
          <span className={params.goal ? 'hull-verdict' : ''}>
            {params.goal ? (
              same ? (
                'That’s it!'
              ) : (
                'Tap the weights until the bars fill the dashes.'
              )
            ) : (
              <>
                <b>{show(y[n])}</b> = {div === 1 ? '' : '('}
                {terms.map((t, i) => `${i ? ' + ' : ''}${show(t.w)}×${show(t.v)}`).join('')}
                {div === 1 ? '' : `) ÷ ${div}`}
              </>
            )}
          </span>
        </div>
      </div>
      <div className="convolve-row">
        <button type="button" className="btn small" data-sound="none" onClick={() => go(-1)} disabled={n === 0} aria-label="Slide back">
          ◀
        </button>
        <button type="button" className="btn small" data-sound="none" onClick={() => go(1)} disabled={n === y.length - 1}>
          Slide ▶
        </button>
      </div>
      {params.weights && params.weights.length > 0 && (
        <div className="convolve-row" role="group" aria-label="Weights, first one first">
          <span className="small">Weights</span>
          {h.map((w, j) => (
            <button key={j} type="button" className="btn small" data-sound="none" aria-label={`Weight ${j}: ${show(w)}`} onClick={() => change(h.map((a, k) => (k === j ? params.weights![(params.weights!.indexOf(a) + 1) % params.weights!.length] : a)))}>
              {show(w)}
            </button>
          ))}
          {div !== 1 && <span className="small">÷ {div}</span>}
        </div>
      )}
      {params.presets && (
        <div className="convolve-row" role="group" aria-label="Ready-made weights">
          {params.presets.map((p) => (
            <button key={p.label} type="button" className="btn small" data-sound="none" aria-pressed={p.h.join() === h.join() && (p.div ?? 1) === div} onClick={() => (setN(Math.min(n, x.length + p.h.length - 2)), change(p.h, p.div ?? 1))}>
              {p.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
