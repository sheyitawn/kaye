import { useState } from 'react'
import { balanced, chancesAfter, resting, rows, walk, wanderSolved, type WanderSetup } from '../engine/wander'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { link, round } from './links'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type WanderParams = Omit<WanderSetup, 'sliders'> & {
  sliders?: Slider[]
  /** What one step is: ["day", "days"]. */
  step?: [string, string]
  /** Height of the picture. */
  h?: number
  /** No numbers on the arrows: every arrow out of a place is equally likely. */
  plain?: boolean
  /** Tell the shares in the long run. */
  truth?: boolean
}
const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']
const [W, R] = [340, 23]
/** 0.5, 0.25, 0.3 without empty zeros. */
const short = (v: number, digits = 2) => num(v, digits).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')

/** Places, and the chance of every step between them. Send one walker, a whole crowd, or look at what flows where. */
export function Wander({ params }: { params: WanderParams }) {
  const { names, view } = params
  const sliders = params.sliders ?? []
  const step = params.step ?? ['step', 'steps']
  const H = params.h ?? 210
  const [set, setSet] = useState(() => startValues(sliders))
  const [first, setFirst] = useState(params.first ?? 0)
  const [k, setK] = useState(0)
  const [here, setHere] = useState(params.first ?? 0)
  const [seen, setSeen] = useState(() => names.map(() => 0))
  const [last, setLast] = useState<number[]>([])
  const [pick, setPick] = useState<number[]>([])
  const q = rows(params, set)
  const rest = resting(q)
  const at = params.at.map((p): Pt => [40 + p[0] * (W - 80), 40 + (1 - p[1]) * (H - 80)])
  const mid: Pt = [at.reduce((s, p) => s + p[0], 0) / at.length, at.reduce((s, p) => s + p[1], 0) / at.length]
  const crowd = view === 'crowd' ? chancesAfter(q, first, k) : view === 'flows' ? (rest ?? names.map(() => 0)) : names.map((_, i) => (k ? seen[i] / k : 0))
  const again = () => { setK(0); setHere(first); setSeen(names.map(() => 0)); setLast([]) }
  const go = (n: number) => {
    if (view === 'walk') {
      const path = walk(q, here, n, Math.random)
      const count = [...seen]
      path.forEach((i) => count[i]++)
      setSeen(count)
      setHere(path[path.length - 1])
      setLast([...last, ...(n > 12 ? path.slice(-12) : path)].slice(-6))
    }
    setK(k + n)
  }
  const tap = view === 'pick' ? (i: number) => setPick(pick.includes(i) ? pick.filter((j) => j !== i) : [...pick, i]) : view === 'crowd' ? (i: number) => { setFirst(i); setK(0) } : undefined
  const solved = wanderSolved({ ...params, first }, set, { steps: k, pick })
  const arrows = q.flatMap((r, i) => r.map((v, j) => ({ i, j, v }))).filter((a) => a.v > 1e-9)
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Places: ${names.join(', ')}`}>
        {arrows.map(({ i, j, v }) => {
          const two = i !== j && q[j][i] > 1e-9
          const d = i === j ? round(at[i], R, names.length === 1 ? [0, -1] : Math.hypot(at[i][0] - mid[0], at[i][1] - mid[1]) < 12 ? [0, -1] : [at[i][0] - mid[0], at[i][1] - mid[1]]) : link(at[i], at[j], R, R, two ? 9 : 0)
          const flow = view === 'flows'
          const uneven = flow && rest && i !== j && Math.abs(rest[i] * v - rest[j] * q[j][i]) > 1e-9
          const color = uneven ? DOT : 'var(--ink-3)'
          const text = flow ? (i === j || !rest ? '' : `${short(100 * rest[i] * v, 1)}`) : params.plain ? '' : short(v)
          return (
            <g key={`${i}-${j}`}>
              <path d={d.line} fill="none" stroke={color} strokeWidth={flow && rest && i !== j ? 1 + 14 * rest[i] * v : 1.6} strokeOpacity={flow ? 0.7 : 1} />
              <path d={d.head} fill={color} />
              {text && (
                <text x={d.label[0]} y={d.label[1] + 4} textAnchor="middle" className="svg-text halo" fontSize={11}>
                  {text}
                </text>
              )}
            </g>
          )
        })}
        {names.map((n, i) => {
          const chosen = view === 'pick' && pick.includes(i)
          const body = (
            <>
              <circle cx={at[i][0]} cy={at[i][1]} r={R} fill="var(--surface)" stroke={chosen || (view === 'walk' && here === i) ? ON : 'var(--ink-3)'} strokeWidth={chosen || (view === 'walk' && here === i) ? 4 : 1.8} />
              {view === 'pick' ? chosen && <circle cx={at[i][0]} cy={at[i][1]} r={R - 3} fill={ON} fillOpacity={0.3} /> : <circle cx={at[i][0]} cy={at[i][1]} r={(R - 2) * Math.sqrt(Math.min(1, crowd[i]))} fill={ON} fillOpacity={0.4} />}
              <text x={at[i][0]} y={at[i][1] + 4} textAnchor="middle" className="svg-text" fontSize={n.length > 6 ? 9.5 : n.length > 2 ? 11 : 14} fontWeight={800}>
                {n}
              </text>
            </>
          )
          return tap ? (
            <g key={n} role="button" tabIndex={0} aria-pressed={view === 'pick' ? chosen : first === i} aria-label={view === 'pick' ? n : `Start at ${n}`} style={{ cursor: 'pointer' }} onClick={() => tap(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i) } }}>
              {body}
            </g>
          ) : (
            <g key={n}>{body}</g>
          )
        })}
      </svg>
      {(view === 'walk' || view === 'crowd') && (
        <div className="row center" style={{ gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
          {(view === 'walk' ? [1, 10, 1000] : [1, 10]).map((n) => (
            <button key={n} type="button" className="btn small" onClick={() => go(n)}>
              {n} {step[n === 1 ? 0 : 1]}
            </button>
          ))}
          <button type="button" className="btn small ghost" onClick={again} disabled={!k}>
            Start again
          </button>
        </div>
      )}
      {!!sliders.length && <Sliders sliders={sliders} values={set} onChange={(v) => { setSet(v); if (view === 'walk') again() }} />}
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        {view === 'walk' && last.length > 0 && (
          <div>
            <span>
              {k > 6 ? '… ' : ''}
              {last.map((i) => names[i]).join(' → ')}
            </span>
          </div>
        )}
        {(view === 'walk' || view === 'crowd') && (
          <div>
            <span>
              after {k} {step[k === 1 ? 0 : 1]}
            </span>
            {names.map((n, i) => (
              <span key={n}>
                {n} <b style={{ color: ON }}>{num(crowd[i], 3)}</b>
              </span>
            ))}
          </div>
        )}
        {(view === 'flows' || params.truth) && (
          <div>
            <span>in the long run</span>
            {rest ? names.map((n, i) => (
              <span key={n}>
                {n} <b style={{ color: DOT }}>{num(rest[i], 3)}</b>
              </span>
            )) : <span>it depends on the start</span>}
          </div>
        )}
        {view === 'flows' && rest && (
          <div>
            <span>{balanced(q) ? 'Between any two places, as many go there as come back.' : 'Somewhere more go one way than come back: they go round in circles.'}</span>
          </div>
        )}
        {view === 'pick' && (
          <div>
            <span>
              marked: <b>{pick.length ? [...pick].sort((a, b) => a - b).map((i) => names[i]).join(', ') : 'none'}</b>
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
