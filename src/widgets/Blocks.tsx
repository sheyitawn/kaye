import { useState } from 'react'
import { blocksSolved, sizes, type BlocksSetup, type Equation } from '../engine/kalman'
import { Goal } from './Goal'
import { Sliders, startValues, type Slider } from './Sliders'

export type BlocksParams = Omit<BlocksSetup, 'sliders'> & { sliders: Slider[]; count?: ('gain' | 'flip' | 'doubt' | 'sees')[] }
type Part = string | [name: string, rows: 'n' | 'm' | 'k' | 1, cols: 'n' | 'm' | 'k' | 1, tone: 1 | 2 | 3]
const EQUATIONS: Record<Equation, Part[]> = {
  state: [['x', 'n', 1, 1], '=', ['F', 'n', 'n', 2], ['x', 'n', 1, 1], '+', ['B', 'n', 'k', 2], ['u', 'k', 1, 3]],
  doubt: [['P', 'n', 'n', 1], '=', ['F', 'n', 'n', 2], ['P', 'n', 'n', 1], ['Fᵀ', 'n', 'n', 2], '+', ['Q', 'n', 'n', 3]],
  surprise: [['y', 'm', 1, 3], '=', ['z', 'm', 1, 3], '−', ['H', 'm', 'n', 2], ['x', 'n', 1, 1]],
  spread: [['S', 'm', 'm', 3], '=', ['H', 'm', 'n', 2], ['P', 'n', 'n', 1], ['Hᵀ', 'n', 'm', 2], '+', ['R', 'm', 'm', 3]],
  gain: [['K', 'n', 'm', 2], '=', ['P', 'n', 'n', 1], ['Hᵀ', 'n', 'm', 2], ['S⁻¹', 'm', 'm', 3]],
  correct: [['x', 'n', 1, 1], '=', ['x', 'n', 1, 1], '+', ['K', 'n', 'm', 2], ['y', 'm', 1, 3]],
  less: [['P', 'n', 'n', 1], '=', ['P', 'n', 'n', 1], '−', ['K', 'n', 'm', 2], ['H', 'm', 'n', 2], ['P', 'n', 'n', 1]],
}
const W = 340
const TONE = { 1: 'var(--plot-1)', 2: 'var(--plot-2)', 3: 'var(--plot-3)' }

/** The filter's equations with every matrix drawn as large as it is. Neighbours must fit: columns on the left, rows on the right. */
export function Blocks({ params }: { params: BlocksParams }) {
  const [set, setSet] = useState(() => startValues(params.sliders))
  const s = sizes(params, set)
  const size = (v: 'n' | 'm' | 'k' | 1) => (v === 1 ? 1 : s[v])
  const [GAP, SIGN] = [7, 20]
  const wide = (e: Equation) => EQUATIONS[e].reduce((t, p) => (typeof p === 'string' ? { ...t, fixed: t.fixed + SIGN } : { cells: t.cells + size(p[2]), fixed: t.fixed + GAP }), { cells: 0, fixed: 0 })
  // One size of square for all lines, so that they can be compared.
  const c = Math.min(15, ...params.show.map((e) => { const w = wide(e); return (W - w.fixed) / w.cells }))
  const words = { gain: ['numbers in K', s.gain], flip: ['to turn round', `${s.flip} × ${s.flip}`], doubt: ['different numbers in P', s.doubt], sees: ['numbers in H', s.sees] } as const
  return (
    <div className="plot">
      {params.show.map((e) => {
        const parts = EQUATIONS[e]
        const h = Math.max(...parts.map((p) => (typeof p === 'string' ? 1 : size(p[1])))) * c
        const w = wide(e)
        let x = (W - w.cells * c - w.fixed) / 2 + GAP / 2
        return (
          <svg key={e} viewBox={`0 0 ${W} ${h + 26}`} role="img" aria-label={parts.map((p) => (typeof p === 'string' ? p : `${p[0]} ${size(p[1])} by ${size(p[2])}`)).join(' ')} style={{ display: 'block', marginBottom: 4 }}>
            {parts.map((p, i) => {
              if (typeof p === 'string') { x += SIGN; return <text key={i} x={x - SIGN / 2 - GAP / 2} y={h / 2 + 7} textAnchor="middle" className="svg-text" fontSize={16}>{p}</text> }
              const [name, rows, cols, tone] = [p[0], size(p[1]), size(p[2]), p[3]]
              const [left, top] = [x, (h - rows * c) / 2 + 2]
              x += cols * c + GAP
              return (
                <g key={i}>
                  {Array.from({ length: rows * cols }, (_, k) => <rect key={k} x={left + (k % cols) * c + 0.6} y={top + Math.floor(k / cols) * c + 0.6} width={c - 1.2} height={c - 1.2} rx={2} fill={TONE[tone]} fillOpacity={0.75} />)}
                  <text x={left + (cols * c) / 2} y={h + 18} textAnchor="middle" className="svg-text" fontSize={12} fontWeight={700}>{name}</text>
                </g>
              )
            })}
          </svg>
        )
      })}
      <Sliders sliders={params.sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={blocksSolved(params, set)} />
        {!!params.count?.length && <div>{params.count.map((k) => <span key={k}>{words[k][0]} <b>{words[k][1]}</b></span>)}</div>}
      </div>
    </div>
  )
}
