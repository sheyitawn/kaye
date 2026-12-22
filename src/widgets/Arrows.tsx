import { useEffect, useRef, useState } from 'react'
import { add, angleBetween, area, arrowResult, arrowSolved, arrowStart, dot, scale, shadow, size, sub, type Vec } from '../engine/plane'
import { play } from '../ui/sound'
import { Arrow, Board, mapper, pair } from './Board'
import { num, Sliders } from './Sliders'

export interface ArrowsParams {
  /** add: head to tail. combine: c times v plus d times w. dot: the shadow of w on v. length: one arrow (or the gap between two). area: the parallelogram. */
  mode: 'add' | 'combine' | 'dot' | 'length' | 'area'
  v?: Vec
  w?: Vec
  /** Which tips can be dragged. All of them, unless it says so. */
  drag?: ('v' | 'w')[]
  /** The board shows −r to r. */
  r?: number
  snap?: number
  /** add: show v − w too. */
  minus?: boolean
  names?: [string, string]
  /** combine: the largest c and d on the sliders, and their step. */
  most?: number
  step?: number
  /** Solved when the result is there: a point for add and combine, a number for dot, length and area. */
  goal?: { text: string; at?: Vec; is?: number }
}

const V = 'var(--plot-1)'
const W = 'var(--plot-2)'
const SUM = 'var(--plot-3)'
const short = (x: number) => num(x, Number.isInteger(x) ? 0 : 2)

/** One or two arrows you can drag, and what you get from them. */
export function Arrows({ params }: { params: ArrowsParams }) {
  const { mode, goal } = params
  const r = params.r ?? 5
  const snap = params.snap ?? 0.5
  const [v, setV] = useState<Vec>(params.v ?? arrowStart(mode)[0])
  const [w, setW] = useState<Vec>(params.w ?? arrowStart(mode)[1])
  const [c, setC] = useState<Record<string, number>>({ c: 1, d: 0 })
  const [seen, setSeen] = useState<Vec[]>([])
  const two = mode !== 'length' || !!params.w
  const [nv, nw] = params.names ?? ['v', 'w']
  const m = mapper(r)
  const mix = add(scale(c.c, v), scale(c.d, w))
  const sum = add(v, w)
  const got = arrowResult(mode, v, w, two, c.c, c.d)
  const value = got.is ?? 0
  // An arrow of no length would solve many puzzles by accident.
  const solved = !!goal && arrowSolved(goal, got) && (!!goal.at || (size(v) > 0 && (!two || size(w) > 0)))
  const won = useRef(false)
  useEffect(() => {
    if (solved && !won.current) {
      won.current = true
      play('correct')
    }
  }, [solved])

  const can = params.drag ?? (mode === 'combine' ? [] : ['v', 'w'])
  const handles = [
    ...(can.includes('v') ? [{ name: nv, at: v, color: V, move: setV }] : []),
    ...(two && can.includes('w') ? [{ name: nw, at: w, color: W, move: setW }] : []),
  ]
  const seg = (a: Vec, b: Vec, stroke: string, dash?: string, width = 1.8) => <line x1={m.x(a[0])} y1={m.y(a[1])} x2={m.x(b[0])} y2={m.y(b[1])} stroke={stroke} strokeWidth={width} strokeDasharray={dash} />
  const poly = (pts: Vec[], fill: string) => <path d={`M${pts.map((p) => `${m.x(p[0])},${m.y(p[1])}`).join('L')}Z`} fill={fill} fillOpacity={0.18} />
  const cast = shadow(w, v)
  const angle = angleBetween(v, w)

  return (
    <div className="plot arrows">
      <Board r={r} snap={snap} handles={handles} label={`A plane with ${two ? 'two arrows' : 'an arrow'}`}>
        {mode === 'add' && (
          <>
            <Arrow r={r} from={v} to={sum} color={W} dashed />
            <Arrow r={r} from={w} to={sum} color={V} dashed />
            {params.minus && <Arrow r={r} from={w} to={v} color="var(--ink-2)" dashed name={`${nv} − ${nw}`} />}
            <Arrow r={r} to={sum} color={SUM} name={`${nv} + ${nw}`} />
          </>
        )}
        {mode === 'combine' && (
          <>
            {seen.map((p, i) => (
              <circle key={i} cx={m.x(p[0])} cy={m.y(p[1])} r={2.6} fill={SUM} fillOpacity={0.55} />
            ))}
            <Arrow r={r} to={scale(c.c, v)} color={V} />
            <Arrow r={r} from={scale(c.c, v)} to={mix} color={W} />
            <circle cx={m.x(mix[0])} cy={m.y(mix[1])} r={7} fill={SUM} stroke="var(--surface)" strokeWidth={2} />
          </>
        )}
        {mode === 'dot' && (
          <>
            {seg(scale(-9, v), scale(9, v), 'var(--edge)', '3 4')}
            {seg(w, cast, 'var(--ink-3)', '4 4')}
            {seg([0, 0], cast, SUM, undefined, 8)}
          </>
        )}
        {mode === 'length' &&
          (two ? (
            <Arrow r={r} from={v} to={w} color={SUM} name={`${nw} − ${nv}`} />
          ) : (
            <>
              {seg([0, 0], [v[0], 0], 'var(--ink-3)', '4 4', 2.4)}
              {seg([v[0], 0], v, 'var(--ink-3)', '4 4', 2.4)}
            </>
          ))}
        {mode === 'area' && poly([[0, 0], v, sum, w], area(v, w) < 0 ? W : V)}
        {goal?.at && !solved && <circle cx={m.x(goal.at[0])} cy={m.y(goal.at[1])} r={11} fill="none" stroke="var(--ink)" strokeWidth={2} strokeDasharray="4 3" />}
        {!(mode === 'combine' && c.c === 1) && <Arrow r={r} to={v} color={V} name={nv} wide={mode === 'combine' ? 1.6 : 3} />}
        {two && <Arrow r={r} to={w} color={W} name={nw} wide={mode === 'combine' ? 1.6 : 3} />}
        {mode === 'combine' && c.c === 1 && <Arrow r={r} to={v} color={V} name={nv} />}
      </Board>
      <div className="plot-read" aria-live="polite">
        {goal && (
          <div>
            <span className="hull-verdict">{solved ? `That’s it. ${goal.text}` : goal.text}</span>
          </div>
        )}
        <div>
          <span>
            {nv} = <b>{pair(v)}</b>
          </span>
          {two && (
            <span>
              {nw} = <b>{pair(w)}</b>
            </span>
          )}
        </div>
        <div>
          {mode === 'add' && (
            <span>
              {nv} + {nw} = <b>{pair(sum)}</b>
            </span>
          )}
          {mode === 'add' && params.minus && (
            <span>
              {nv} − {nw} = <b>{pair(sub(v, w))}</b>
            </span>
          )}
          {mode === 'combine' && (
            <span>
              {short(c.c)} {nv} + {short(c.d)} {nw} = <b>{pair(mix, 2)}</b>
            </span>
          )}
          {mode === 'dot' && (
            <>
              <span>
                {nv} · {nw} = <b>{num(dot(v, w), 2)}</b>
              </span>
              <span>
                angle <b>{Number.isNaN(angle) ? '?' : `${num(angle, 0)}°`}</b>
              </span>
              <span>
                shadow <b>{num(size(v) ? dot(v, w) / size(v) : 0, 2)}</b> long
              </span>
            </>
          )}
          {mode === 'length' && (
            <span>
              {two ? 'distance' : 'length'} <b>{num(value, 2)}</b>
            </span>
          )}
          {mode === 'area' && (
            <span>
              area <b>{num(value, 2)}</b> {value < 0 ? `(${nw} lies clockwise from ${nv})` : ''}
            </span>
          )}
        </div>
      </div>
      {mode === 'combine' && (
        <Sliders
          sliders={[
            { param: 'c', label: `c, how much ${nv}`, min: -(params.most ?? 3), max: params.most ?? 3, step: params.step ?? 0.25, value: 1 },
            { param: 'd', label: `d, how much ${nw}`, min: -(params.most ?? 3), max: params.most ?? 3, step: params.step ?? 0.25, value: 0 },
          ]}
          values={c}
          onChange={(next) => {
            setC(next)
            setSeen((s) => [...s.slice(-199), add(scale(next.c, v), scale(next.d, w))])
          }}
        />
      )}
    </div>
  )
}
