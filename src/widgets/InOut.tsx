import { useState } from 'react'
import { add, apply, dot, scale, size, sub, type Vec } from '../engine/plane'
import { inOutLines, inOutSolved, type InOutSetup } from '../engine/solve'
import { Arrow, Board, mapper, pair, SIZE } from './Board'
import { useWon } from './useWon'

export interface InOutParams extends InOutSetup {
  /** Draw the line of all inputs that end at zero. */
  nulls?: boolean
  /** Take the input apart: a part along the rows, and a part that is thrown away. */
  split?: boolean
  names?: [string, string]
}

const IN = 'var(--plot-1)'
const OUT = 'var(--plot-3)'
const GONE = 'var(--plot-2)'

/** A matrix as a machine: drag what goes in on the left, watch what comes out on the right. */
export function InOut({ params }: { params: InOutParams }) {
  const { m, goal } = params
  const r = params.r ?? 5
  const out = params.rOut ?? r
  const snap = params.snap ?? 1
  const [x, setX] = useState<Vec>(params.x ?? [2, 1])
  const [found, setFound] = useState<Vec[]>([])
  const y = apply(m, x)
  const { nullDir, rowDir, colDir } = inOutLines(m)
  const need = goal?.count ?? 1
  const move = (v: Vec) => {
    setX(v)
    if (goal && inOutSolved(goal, m, v) && !found.some((f) => size(sub(f, v)) < 0.01)) setFound([...found, v])
  }
  const solved = !!goal && found.length >= need
  useWon(solved)
  const line = (dir: Vec, k: number, from: Vec = [0, 0]) => {
    const p = mapper(k)
    const [a, b] = [sub(from, scale(3 * k, dir)), add(from, scale(3 * k, dir))]
    return `M${p.x(a[0])},${p.y(a[1])}L${p.x(b[0])},${p.y(b[1])}`
  }
  const row = rowDir ? scale(dot(x, rowDir), rowDir) : ([0, 0] as Vec)
  const [ni, no] = params.names ?? ['x', 'Ax']
  const ring = mapper(out)
  const spot = mapper(r)
  return (
    <div className="plot">
      <div className="inout">
        <div>
          <span className="small muted">In</span>
          <Board r={r} snap={snap} half handles={[{ name: ni, at: x, color: IN, move }]} label="What goes in">
            <clipPath id="inout-in">
              <rect x={8} y={8} width={SIZE - 16} height={SIZE - 16} />
            </clipPath>
            <g clipPath="url(#inout-in)">
              {params.nulls && nullDir && <path d={line(nullDir, r)} stroke={GONE} strokeWidth={9} strokeOpacity={0.35} />}
              {solved && nullDir && need > 1 && <path d={line(nullDir, r, found[0])} stroke={OUT} strokeWidth={5} strokeDasharray="12 9" />}
              {params.split && rowDir && <path d={line(rowDir, r)} stroke={IN} strokeWidth={9} strokeOpacity={0.25} />}
            </g>
            {params.split && nullDir && (
              <>
                <Arrow r={r} to={row} color={IN} dashed half />
                <Arrow r={r} from={row} to={x} color={GONE} dashed half />
              </>
            )}
            {found.map((f, i) => (
              <circle key={i} cx={spot.x(f[0])} cy={spot.y(f[1])} r={9} fill={OUT} />
            ))}
            <Arrow r={r} to={x} color={IN} name={ni} half />
          </Board>
        </div>
        <div>
          <span className="small muted">Out</span>
          <Board r={out} snap={snap} half handles={[]} label="What comes out">
            <clipPath id="inout-out">
              <rect x={8} y={8} width={SIZE - 16} height={SIZE - 16} />
            </clipPath>
            <g clipPath="url(#inout-out)">{colDir && <path d={line(colDir, out)} stroke={OUT} strokeWidth={9} strokeOpacity={0.3} />}</g>
            {goal && <circle cx={ring.x(goal.b[0])} cy={ring.y(goal.b[1])} r={18} fill="none" stroke="var(--ink)" strokeWidth={4} strokeDasharray="7 6" />}
            <circle cx={ring.x(y[0])} cy={ring.y(y[1])} r={9} fill={OUT} />
            <Arrow r={out} to={y} color={OUT} name={no} half />
          </Board>
        </div>
      </div>
      <div className="plot-read" aria-live="polite">
        {goal && (
          <div>
            <span className="hull-verdict">
              {solved ? `That’s it. ${goal.done ?? ''}` : goal.text}
              {need > 1 && !solved ? ` Found: ${found.length} of ${need}.` : ''}
            </span>
          </div>
        )}
        <div>
          <span>
            {ni} = <b>{pair(x)}</b>
          </span>
          <span>
            {no} = <b>{pair(y)}</b>
          </span>
        </div>
        {params.split && nullDir && (
          <div>
            <span>
              <i style={{ background: IN }} />
              counts <b>{pair(row)}</b>
            </span>
            <span>
              <i style={{ background: GONE }} />
              thrown away <b>{pair(sub(x, row))}</b>
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
