import { useState } from 'react'
import { rest, springsSolved, springsStart, type SpringsSetup } from '../engine/kalman'
import { Goal } from './Goal'
import { num, Sliders, startValues, withUnit, type Slider } from './Sliders'

export type SpringsParams = Omit<SpringsSetup, 'sliders'> & {
  sliders?: Slider[]
  /** A name for every spring. */
  names: string[]
  from: number
  to: number
  unit: string
}
const W = 340
const [CART, POST] = [62, 150]
/** With carts at the same place, the later ones ride on an upper rail. */
const [HIGH, LOW, DEEP] = [54, 108, 178]

/** A zigzag from one point to another. */
const zigzag = (x1: number, y1: number, x2: number, y2: number, turns = 7) => {
  const [dx, dy] = [x2 - x1, y2 - y1], long = Math.hypot(dx, dy) || 1, [ux, uy] = [dx / long, dy / long], wide = 5
  const pts = Array.from({ length: turns * 2 }, (_, i) => { const t = 0.14 + (0.72 * (i + 0.5)) / (turns * 2), s = i % 2 ? wide : -wide; return `${(x1 + dx * t - uy * s).toFixed(1)},${(y1 + dy * t + ux * s).toFixed(1)}` })
  return `M${x1},${y1}L${x1 + dx * 0.12},${y1 + dy * 0.12}L${pts.join('L')}L${x1 + dx * 0.88},${y1 + dy * 0.88}L${x2},${y2}`
}

/** A whole trip at once: places as carts, readings and steps as springs. They come to rest where the pull is least. */
export function Springs({ params }: { params: SpringsParams }) {
  const { springs, names, from, to, unit, places } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [on, setOn] = useState(() => springsStart(params))
  const r = rest(params, on, set)
  // While something can slide, the carts stand where all springs together would hold them.
  const x = r.x ?? rest(params, springs.map(() => true), set).x!
  const X = (v: number) => 22 + ((v - from) / (to - from)) * (W - 44)
  const upper = x.map((v, i) => x.some((w, k) => k < i && Math.abs(X(w) - X(v)) < 30))
  const two = upper.includes(true), post = two ? DEEP : POST
  const Y = (i: number) => (two ? (upper[i] ? HIGH : LOW) : CART)
  /** A spring between two carts leaves each on the side that faces the other. */
  const between = (a: number, b: number) => {
    const [xa, xb, ya, yb] = [X(x[a]), X(x[b]), Y(a), Y(b)], side = Math.sign(xb - xa) || 1, up = Math.sign(yb - ya)
    return Math.abs(xb - xa) < 30 ? zigzag(xa, ya + up * 12, xb, yb - up * 12, 3) : zigzag(xa + side * 13, ya, xb - side * 13, yb)
  }
  const flip = (i: number) => setOn(on.map((v, k) => (k === i ? !v : v)))
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${post + 28}`} role="group" aria-label={r.free ? 'Some carts can slide' : `The carts rest at ${x.map((v) => num(v, 1)).join(', ')}`}>
        <path d={`M10,${post + 6}H${W - 10}`} stroke="var(--ink-3)" strokeWidth={1.6} />
        {springs.map((s, i) => {
          if (!on[i]) return null
          const color = s.b === undefined ? 'var(--plot-2)' : 'var(--ink-3)'
          return s.b === undefined ? (
            <g key={i}>
              <path d={zigzag(X(s.z), post, X(x[s.a]), Y(s.a) + 13, 6)} fill="none" stroke={color} strokeWidth={1.8} />
              <path d={`M${X(s.z)},${post - 5}V${post + 6}`} stroke={color} strokeWidth={5} />
              <text x={X(s.z)} y={post + 21} textAnchor="middle" className="svg-text halo" fontSize={10.5}>{num(s.z, Number.isInteger(s.z) ? 0 : 1)}</text>
            </g>
          ) : (
            <path key={i} d={between(s.a, s.b)} fill="none" stroke={color} strokeWidth={1.8} />
          )
        })}
        {Array.from({ length: places }, (_, i) => {
          const y = Y(i), under = two && !upper[i], bar = under ? y + 22 : y - 32, wide = 2 * (r.sd?.[i] ?? 0), right = X(x[i]) > W - 70
          return (
          <g key={i}>
            {!r.free && <path d={`M${X(x[i] - wide)},${bar}H${X(x[i] + wide)}M${X(x[i] - wide)},${bar - 5}v10M${X(x[i] + wide)},${bar - 5}v10`} stroke="var(--plot-1)" strokeWidth={2.2} fill="none" />}
            <rect x={X(x[i]) - 13} y={y - 12} width={26} height={24} rx={6} fill={r.held[i] ? 'var(--plot-1)' : 'var(--surface)'} stroke={r.held[i] ? 'var(--plot-1)' : 'var(--plot-3)'} strokeWidth={2} strokeDasharray={r.held[i] ? undefined : '4 3'} />
            <text x={X(x[i])} y={y + 5} textAnchor="middle" fontSize={12} fontWeight={800} fill={r.held[i] ? 'var(--surface)' : 'var(--plot-3)'}>{i}</text>
            <text x={X(x[i]) + (under ? (right ? -10 : 10) : 0)} y={under ? y + 41 : y - 40} textAnchor={under ? (right ? 'end' : 'start') : 'middle'} className="svg-text halo" fontSize={11}>{r.held[i] ? num(x[i], 2) : '?'}</text>
          </g>
          )
        })}
      </svg>
      <div className="chips" style={{ justifyContent: 'center' }}>
        {springs.map((s, i) => !s.fixed && <button key={i} type="button" className="chip" aria-pressed={on[i]} onClick={() => flip(i)}>{names[i]}</button>)}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={springsSolved(params, on, set)} />
        <div>
          {r.free ? <span>a dashed cart can <b>slide freely</b></span> : (
            <>
              <span>pull in all springs <b>{num(r.energy, 2)}</b></span>
              <span>worst spread <b>{withUnit(num(Math.max(...r.sd!), 2), unit)}</b></span>
              {params.goal?.place !== undefined && <span>place {params.goal.place} <b>{num(x[params.goal.place], 2)} ± {withUnit(num(r.sd![params.goal.place], 2), unit)}</b></span>}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
