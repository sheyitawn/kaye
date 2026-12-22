import { useState } from 'react'
import { condition, fraction, solve, systemAt, systemKind, systemSolved, type SystemSetup } from '../engine/solve'
import { scale, add, type Vec } from '../engine/plane'
import { Arrow, Board, mapper, SIZE } from './Board'
import { num, Sliders, startValues, type Slider } from './Sliders'
import { useWon } from './useWon'

export interface SystemParams extends SystemSetup {
  sliders?: Slider[]
  /** rows: each equation is a line. columns: mix the two columns to reach b. */
  views?: ('rows' | 'columns')[]
  names?: [string, string]
  r?: number
  /** Each right-hand side may be off by this much: lines become bands. */
  wobble?: number
  /** Show the condition number. */
  trust?: boolean
}

const A = 'var(--plot-1)'
const B = 'var(--plot-2)'
const C = 'var(--plot-3)'
const KIND = { one: '', none: 'No solution: the lines never meet.', many: 'Endlessly many: both equations are the same line.' }
const short = (x: number) => num(x, [0, 1].find((d) => Math.abs(x * 10 ** d - Math.round(x * 10 ** d)) < 1e-6) ?? 2)

/** Two equations with two unknowns, as two lines or as a mix of two columns. */
export function System({ params }: { params: SystemParams }) {
  const r = params.r ?? 6
  const views = params.views ?? ['rows']
  const [view, setView] = useState(views[0])
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const { a, b } = systemAt(params, set)
  const [nx, ny] = params.names ?? ['x', 'y']
  const x = solve(a, b)
  const kind = systemKind(a, b)
  const solved = systemSolved(params, set)
  useWon(solved)
  const m = mapper(r)
  const w = params.wobble ?? 0
  const at = (p: Vec) => `${m.x(p[0]).toFixed(1)},${m.y(p[1]).toFixed(1)}`
  /** Two far points of the line a·(x, y) = c. */
  const ends = (row: number[], c: number): [Vec, Vec] | null => {
    const n = row[0] ** 2 + row[1] ** 2
    if (n < 1e-9) return null
    const foot: Vec = [(row[0] * c) / n, (row[1] * c) / n]
    const k = (4 * r) / Math.sqrt(n)
    return [add(foot, [-row[1] * k, row[0] * k]), add(foot, [row[1] * k, -row[0] * k])]
  }
  const corners = w ? ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Vec[]).map(([s, t]) => solve(a, [b[0] + s * w, b[1] + t * w]) as Vec | null) : []
  const spread = corners.every(Boolean) && corners.length ? [0, 1].map((k) => [Math.min(...corners.map((c) => c![k])), Math.max(...corners.map((c) => c![k]))]) : null
  const equation = (i: number) => {
    const [p, q] = a[i]
    const first = p === 0 ? '' : `${p === 1 ? '' : p === -1 ? '−' : short(p)}${nx}`
    const size = Math.abs(q) === 1 ? '' : short(Math.abs(q))
    const second = q === 0 ? '' : first ? ` ${q < 0 ? '−' : '+'} ${size}${ny}` : `${q < 0 ? '−' : ''}${size}${ny}`
    return `${first}${second}` || '0'
  }
  const cols: [Vec, Vec] = [[a[0][0], a[1][0]], [a[0][1], a[1][1]]]
  return (
    <div className="plot">
      {views.length > 1 && (
        <div className="segmented" role="group" aria-label="Which picture">
          {views.map((v) => (
            <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}>
              {v === 'rows' ? 'Lines' : 'Columns'}
            </button>
          ))}
        </div>
      )}
      <Board r={r} snap={1} handles={[]} label={view === 'rows' ? 'Each equation drawn as a line' : 'The columns, mixed to reach the right-hand side'}>
        <clipPath id="system">
          <rect x={8} y={8} width={SIZE - 16} height={SIZE - 16} />
        </clipPath>
        {view === 'rows' ? (
          <g clipPath="url(#system)">
            {a.map((row, i) => {
              const l = ends(row, b[i])
              if (!l) return null
              const lo = w ? ends(row, b[i] - w)! : null
              const hi = w ? ends(row, b[i] + w)! : null
              return (
                <g key={i} stroke={i ? B : A} fill={i ? B : A}>
                  {lo && hi && <path d={`M${[lo[0], lo[1], hi[1], hi[0]].map(at).join('L')}Z`} stroke="none" fillOpacity={0.2} />}
                  <path d={`M${l.map(at).join('L')}`} strokeWidth={3} strokeDasharray={kind === 'many' && i ? '10 10' : undefined} />
                </g>
              )
            })}
            {spread && <path d={`M${corners.map((c) => at(c!)).join('L')}Z`} fill={C} fillOpacity={0.55} stroke={C} strokeWidth={2} />}
            {x && <circle cx={m.x(x[0])} cy={m.y(x[1])} r={6} fill={C} stroke="var(--surface)" strokeWidth={2} />}
          </g>
        ) : (
          <>
            {x && (
              <>
                <Arrow r={r} to={scale(x[0], cols[0])} color={A} dashed />
                <Arrow r={r} from={scale(x[0], cols[0])} to={add(scale(x[0], cols[0]), scale(x[1], cols[1]))} color={B} dashed />
              </>
            )}
            <Arrow r={r} to={b as Vec} color={C} name="b" wide={4} />
            <Arrow r={r} to={cols[0]} color={A} />
            <Arrow r={r} to={cols[1]} color={B} />
          </>
        )}
      </Board>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        {params.goal?.text && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        {view === 'rows' ? (
          <div>
            {[0, 1].map((i) => (
              <span key={i}>
                <i style={{ background: i ? B : A }} />
                {equation(i)} = {short(b[i])}
              </span>
            ))}
          </div>
        ) : (
          <div>
            <span>
              {nx} × <b style={{ color: A }}>({cols[0].map(short).join(', ')})</b> + {ny} × <b style={{ color: B }}>({cols[1].map(short).join(', ')})</b> = <b style={{ color: C }}>({b.map(short).join(', ')})</b>
            </span>
          </div>
        )}
        <div>
          {x ? (
            <span>
              {nx} = <b>{fraction(x[0])}</b>, {ny} = <b>{fraction(x[1])}</b>
            </span>
          ) : (
            <span className="hull-verdict">{view === 'rows' ? KIND[kind] : kind === 'none' ? 'Both columns point along one line, and b isn’t on it.' : 'Both columns point along one line, and b is on it: many mixes work.'}</span>
          )}
          {spread && (
            <span>
              {nx} may be anywhere from <b>{num(spread[0][0], 1)}</b> to <b>{num(spread[0][1], 1)}</b>
            </span>
          )}
          {params.trust && (
            <span>
              condition number <b>{Number.isFinite(condition(a)) ? num(condition(a), condition(a) < 10 ? 1 : 0) : '∞'}</b>
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
