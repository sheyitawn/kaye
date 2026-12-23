import { useMemo, useState } from 'react'
import { policyAt, policySolved, type PolicySetup } from '../engine/drawmap'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type PolicyParams = Omit<PolicySetup, 'sliders'> & { sliders?: Slider[]; /** Writes the value into each square. */ values?: boolean }
const WORD = ['up', 'right', 'down', 'left']

/** A plan for every place: what each square is worth, and which way to go from there. */
export function Policy({ params }: { params: PolicyParams }) {
  const [set, setSet] = useState(() => startValues(params.sliders ?? [])), q = useMemo(() => policyAt(params, set), [params, set]), [pick, setPick] = useState<[number, number]>(params.start)
  const c = 332 / q.w, at = (x: number, y: number) => [4 + (x + 0.5) * c, 4 + (y + 0.5) * c], best = Math.max(params.pay.G, 1), four = q.act(...pick), water = (x: number, y: number) => params.rows[y][x] === '.'
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${q.h * c + 8}`} role="group" aria-label={`From the start the plan is worth ${num(q.value, 1)}`}>
        {params.rows.flatMap((row, y) => [...row].map((k, x) => {
          const [X, Y] = at(x, y), i = y * q.w + x, v = q.V[i], d = q.arrow[i], on = pick[0] === x && pick[1] === y
          return (
            <g key={i} role={k === '.' ? 'button' : undefined} tabIndex={k === '.' ? 0 : undefined} aria-label={k === '.' ? `Square worth ${num(v, 1)}${d >= 0 ? `, go ${WORD[d]}` : ''}` : undefined} style={{ cursor: k === '.' ? 'pointer' : undefined }} onClick={() => water(x, y) && setPick([x, y])} onKeyDown={(e) => { if (e.key === 'Enter' && water(x, y)) setPick([x, y]) }}>
              <rect x={X - c / 2 + 0.7} y={Y - c / 2 + 0.7} width={c - 1.4} height={c - 1.4} rx={4} fill={k === '#' ? 'var(--ink-3)' : k === 'X' ? 'var(--plot-3)' : k === 'G' ? 'var(--plot-1)' : v >= 0 ? 'var(--plot-2)' : 'var(--plot-3)'} fillOpacity={k === '#' ? 0.55 : k === '.' ? 0.05 + 0.5 * Math.min(1, Math.abs(v) / best) : 0.9} stroke={on ? 'var(--ink)' : 'none'} strokeWidth={2.2} />
              {k === '.' && d >= 0 && <path d="M0,-7L5,2H1.6V7H-1.6V2H-5Z" fill="var(--ink)" transform={`translate(${X} ${Y - (params.values ? 5 : 0)}) rotate(${d * 90}) scale(${Math.min(1.1, c / 34)})`} />}
              {k === '.' && params.values && <text x={X} y={Y + c / 2 - 4} textAnchor="middle" className="svg-text" fontSize={Math.min(11, c / 3.2)} fontWeight={700}>{num(v, 0)}</text>}
              {(k === 'G' || k === 'X') && <text x={X} y={Y + 4} textAnchor="middle" fontSize={Math.min(12, c / 2.8)} fontWeight={800} style={{ fill: 'var(--surface)' }}>{num(params.pay[k], 0)}</text>}
            </g>
          )
        }))}
        <path d={q.way.map(([x, y], i) => `${i ? 'L' : 'M'}${at(x, y).join()}`).join('')} fill="none" stroke="var(--plot-1)" strokeWidth={3} strokeOpacity={0.75} strokeLinejoin="round" pointerEvents="none" />
        <circle cx={at(...params.start)[0]} cy={at(...params.start)[1]} r={5.5} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={1.5} pointerEvents="none" />
      </svg>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />way from the start</span>
        <span><i style={{ background: 'var(--plot-2)', opacity: 0.55, width: 8, height: 8 }} />the stronger, the more it’s worth</span>
        <span><i style={{ background: 'var(--plot-3)', width: 8, height: 8 }} />rocks</span>
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={policySolved(params, set)} />
        <div>
          <span>worth at the start <b>{num(q.value, 1)}</b></span>
          <span>way <b>{q.there ? `${q.way.length - 1} squares` : '–'}</b></span>
          <span>marked square: {WORD.map((w, d) => <span key={w}>{w} <b>{num(four[d], 1)}</b>{d < 3 ? ', ' : ''}</span>)}</span>
        </div>
      </div>
    </div>
  )
}
