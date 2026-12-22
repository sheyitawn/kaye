import { useEffect, useRef, useState } from 'react'
import { add, apply, blend, build, column, columns, det, gridSolved, I2, keeps, scale, times, type GridGoal, type Mat, type Vec } from '../engine/plane'
import { play } from '../ui/sound'
import { Arrow, Board, mapper, pair, SIZE } from './Board'
import { num, Sliders, startValues, type Slider } from './Sliders'

export interface GridParams {
  /** The matrix, as two rows. */
  m?: Mat
  /** Drag the two unit arrows to change it. */
  drag?: boolean
  /** Build the matrix from sliders instead: angle, sx, sy, slant. */
  sliders?: Slider[]
  /** A second matrix, done after the first, with a button that swaps the two. */
  then?: Mat
  /** What the two moves are called, for the slider. */
  names?: [string, string]
  /** Move everything by this much as well; its tip can be dragged too if drag is on. */
  shift?: Vec
  /** What rides along with the grid. The flag shows flips; the circle shows stretches. */
  show?: ('flag' | 'circle' | 'square' | 'lines')[]
  /** An arrow to follow, and whether its tip can be dragged. */
  v?: Vec
  follow?: boolean
  /** Start with the plane at rest and a slider that makes the move. On unless the matrix is dragged. */
  move?: boolean
  r?: number
  snap?: number
  goal?: GridGoal & { text: string }
}

const A = 'var(--plot-1)'
const B = 'var(--plot-2)'
const C = 'var(--plot-3)'
/** A little flag on a pole: it looks different when it's turned, flipped or slanted. */
const FLAG: Vec[] = [[0, 0], [0, 2], [1.5, 1.6], [0.25, 1.1], [0.25, 0]]

/** What a 2 by 2 matrix does to the whole plane. */
export function Grid({ params }: { params: GridParams }) {
  const r = params.r ?? 5
  const snap = params.snap ?? 0.5
  const show = params.show ?? ['flag', 'square']
  const sliders = params.sliders ?? []
  const [own, setOwn] = useState<Mat>(params.m ?? I2)
  const [shift, setShift] = useState<Vec>(params.shift ?? [0, 0])
  const [set, setSet] = useState(() => startValues(sliders))
  const [v, setV] = useState<Vec>(params.v ?? [2, 1])
  const [swapped, setSwapped] = useState(false)
  const moves = params.move ?? !(params.drag || sliders.length)
  const [t, setT] = useState(0)
  const first = sliders.length ? build(set) : own
  const pairOf: [Mat, Mat] | null = params.then ? (swapped ? [params.then, first] : [first, params.then]) : null
  const full = pairOf ? times(pairOf[1], pairOf[0]) : first
  const steps = pairOf ? 2 : 1
  // Half-way through a move the picture is a blend, so you can see where everything goes.
  const now = !moves ? full : pairOf && t > 1 ? times(blend(I2, pairOf[1], t - 1), pairOf[0]) : blend(I2, pairOf ? pairOf[0] : full, Math.min(1, t))
  const by = scale(moves ? Math.min(1, t) : 1, shift)
  const m = mapper(r)
  const to = (p: Vec) => add(apply(now, p), by)
  const at = (p: Vec) => `${m.x(p[0]).toFixed(1)},${m.y(p[1]).toFixed(1)}`
  const line = (pts: Vec[], close = false) => `M${pts.map(at).join('L')}${close ? 'Z' : ''}`
  const n = Math.min(14, Math.ceil(r * 1.6))
  const range = Array.from({ length: 2 * n + 1 }, (_, i) => i - n)
  const shown = moves ? now : full
  const d = det(shown)
  const still = show.includes('lines') ? keeps(full) : []
  const goal = params.goal
  const [one, other] = swapped ? [params.names?.[1], params.names?.[0]] : [params.names?.[0], params.names?.[1]]
  const image = apply(full, v)
  const solved = !!goal && gridSolved(goal, full, shift, v)
  const won = useRef(false)
  useEffect(() => {
    if (solved && !won.current) {
      won.current = true
      play('correct')
    }
  }, [solved])
  const handles = [
    ...(params.drag
      ? [
          { name: 'the first arrow', at: add(column(own, 0), shift), color: A, move: (p: Vec) => setOwn(columns([p[0] - shift[0], p[1] - shift[1]], column(own, 1))) },
          { name: 'the second arrow', at: add(column(own, 1), shift), color: B, move: (p: Vec) => setOwn(columns(column(own, 0), [p[0] - shift[0], p[1] - shift[1]])) },
          ...(params.shift ? [{ name: 'the shift', at: shift, color: C, move: setShift }] : []),
        ]
      : []),
    ...(params.follow ? [{ name: 'v', at: v, color: C, move: setV }] : []),
  ]
  const circle = Array.from({ length: 73 }, (_, i): Vec => [Math.cos((i / 36) * Math.PI), Math.sin((i / 36) * Math.PI)])
  const digits = (x: number) => num(x, Math.abs(x - Math.round(x)) < 0.005 ? 0 : 2)

  return (
    <div className="plot grid2">
      <Board r={r} snap={snap} handles={handles} label="A plane that a matrix moves">
        <clipPath id="board">
          <rect x={8} y={8} width={SIZE - 16} height={SIZE - 16} />
        </clipPath>
        <g clipPath="url(#board)">
          <g strokeWidth={1.1} strokeOpacity={0.5} fill="none">
            {range.map((k) => (
              <g key={k}>
                <path d={line([to([k, -n]), to([k, n])])} stroke={B} />
                <path d={line([to([-n, k]), to([n, k])])} stroke={A} />
              </g>
            ))}
          </g>
          {still.map(({ dir }, i) => (
            <path key={i} d={line([scale(-3 * r, dir), scale(3 * r, dir)])} stroke="var(--ink)" strokeWidth={2} strokeDasharray="7 5" />
          ))}
          {show.includes('square') && <path d={line([[0, 0], [1, 0], [1, 1], [0, 1]].map((p) => to(p as Vec)), true)} fill={det(now) < 0 ? B : A} fillOpacity={0.28} />}
          {show.includes('circle') && <path d={line(circle.map(to), true)} fill="none" stroke={C} strokeWidth={2.4} />}
          {goal?.m && !solved && <path d={line(FLAG.map((p) => add(apply(goal.m!, p), goal.shift ?? [0, 0])), true)} fill="none" stroke="var(--ink)" strokeWidth={2} strokeDasharray="5 4" />}
          {show.includes('flag') && <path d={line(FLAG.map(to), true)} fill={C} fillOpacity={0.75} stroke={C} strokeLinejoin="round" />}
        </g>
        <Arrow r={r} from={by} to={to([1, 0])} color={A} />
        <Arrow r={r} from={by} to={to([0, 1])} color={B} />
        {params.shift && <Arrow r={r} to={by} color={C} dashed />}
        {params.v && (
          <>
            <Arrow r={r} to={v} color="var(--ink-2)" dashed name="v" />
            <Arrow r={r} to={to(v)} color="var(--ink)" name={moves && t < steps ? undefined : 'Mv'} />
          </>
        )}
      </Board>
      {moves && (
        <Sliders sliders={[{ param: 't', label: pairOf ? (one ? `First the ${one}, then the ${other}` : 'Do the first, then the second') : 'Make the move', min: 0, max: steps, step: 0.02, value: 0, plain: true }]} values={{ t }} onChange={(x) => setT(x.t)} />
      )}
      {pairOf && (
        <button type="button" className="btn small" onClick={() => (setSwapped(!swapped), setT(0))}>
          {swapped ? 'Swap back' : 'Swap the order'}
        </button>
      )}
      <Sliders sliders={sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        {goal && (
          <div>
            <span className="hull-verdict">{solved ? `That’s it. ${goal.text}` : goal.text}</span>
          </div>
        )}
        <div className="grid2-read">
          <span className="matrix" aria-label={`Matrix with rows ${shown.map((row) => row.map(digits).join(' and ')).join('; ')}`}>
            <b style={{ color: A }}>{digits(shown[0][0])}</b>
            <b style={{ color: B }}>{digits(shown[0][1])}</b>
            <b style={{ color: A }}>{digits(shown[1][0])}</b>
            <b style={{ color: B }}>{digits(shown[1][1])}</b>
          </span>
          <span>
            {show.includes('square') && (
              <span>
                area × <b>{digits(Math.abs(d))}</b>
                {d < -0.005 ? ', flipped' : Math.abs(d) < 0.005 ? ': squashed flat' : ''}
              </span>
            )}
            {params.shift && (
              <span>
                shift <b>{pair(shift)}</b>
              </span>
            )}
            {params.v && (
              <span>
                v = <b>{pair(v)}</b> lands on <b>{pair(add(image, shift), 2)}</b>
              </span>
            )}
            {show.includes('lines') && (
              <span>
                {still.length ? (
                  <>
                    stretches its own lines by <b>{still.map((s) => digits(s.value)).join(' and ')}</b>
                  </>
                ) : (
                  'keeps no line'
                )}
              </span>
            )}
          </span>
        </div>
      </div>
    </div>
  )
}
