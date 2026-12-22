import { useState } from 'react'
import { allowed, corners, cornersSolved, type CornersSetup } from '../engine/nearest'
import { dot, size, type Vec } from '../engine/plane'
import { Board, mapper, pair } from './Board'
import { num } from './Sliders'
import { useWon } from './useWon'

export interface CornersParams extends CornersSetup {
  /** What the two numbers are, and what is made as large as possible. */
  names: [string, string]
  what: string
}

/** Limits cut out an allowed piece. Drag the point to where the value is best. */
export function Corners({ params }: { params: CornersParams }) {
  const r = params.r ?? 6
  const [q, setQ] = useState<Vec>(params.start)
  const ok = allowed(params, q)
  const solved = cornersSolved(params, q)
  useWon(solved)
  const m = mapper(r)
  const at = (p: Vec) => `${m.x(p[0]).toFixed(1)},${m.y(p[1]).toFixed(1)}`
  const [w, long] = [params.worth, size(params.worth)]
  // The line of all points that are worth just as much.
  const along: Vec = [(-w[1] / long) * 3 * r, (w[0] / long) * 3 * r]
  const color = ok ? 'var(--plot-1)' : 'var(--ink-3)'
  return (
    <div className="plot">
      <Board r={r} snap={params.snap ?? 0.5} label="The allowed piece of the plane" handles={[{ name: 'the point', at: q, color, move: setQ }]}>
        <polygon points={corners(params).map(at).join(' ')} fill="var(--plot-2)" fillOpacity={0.2} stroke="var(--plot-2)" strokeWidth={2} strokeLinejoin="round" />
        <path d={`M${at([q[0] - along[0], q[1] - along[1]])}L${at([q[0] + along[0], q[1] + along[1]])}`} stroke={color} strokeWidth={2} strokeDasharray="6 5" />
      </Board>
      <div className="plot-read" aria-live="polite">
        <div>
          <span className="hull-verdict">{solved ? 'That’s it. Further out, the dashed line leaves the allowed piece.' : params.goal.text}</span>
        </div>
        <div>
          <span>
            {params.names[0]}, {params.names[1]} = <b>{pair(q)}</b>
          </span>
          <span>
            {params.what} <b>{num(dot(q, w), 1)}</b>
          </span>
          {!ok && <span>not allowed</span>}
        </div>
      </div>
    </div>
  )
}
