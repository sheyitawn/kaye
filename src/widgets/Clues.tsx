import { useState } from 'react'
import { cluesAt, cluesSolved, type CluesSetup, type Seen } from '../engine/evidence'
import { Goal } from './Goal'
import { num } from './Sliders'

export type CluesParams = CluesSetup & { height?: number }
const W = 340
const [BOX, HALF, TIP] = [94, 23, 9]

/** Yes-or-no things joined by arrows. Tap one to say "I've seen it": yes, no, or not looked. Every belief follows. */
export function Clues({ params }: { params: CluesParams }) {
  const { nodes, shut = [], height = 230 } = params
  const [seen, setSeen] = useState<Seen>(params.start ?? {})
  const p = cluesAt(nodes, seen)
  const x = (n: { at: [number, number] }) => BOX / 2 + 3 + n.at[0] * (W - BOX - 6)
  const y = (n: { at: [number, number] }) => HALF + 3 + n.at[1] * (height - 2 * HALF - 6)
  const next = (id: string) => setSeen({ ...seen, [id]: seen[id] === undefined ? true : seen[id] ? false : undefined })
  const any = Object.values(seen).some((v) => v !== undefined)
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${height}`} role="group" aria-label={nodes.map((n) => `${n.name}: ${num(100 * p[n.id], 0)} percent`).join(', ')}>
        {nodes.flatMap((n) =>
          (n.from ?? []).map((id) => {
            const a = nodes.find((q) => q.id === id)!
            const [x1, y1, x2, y2] = [x(a), y(a), x(n), y(n)]
            // Stop at the edge of the box, whichever side the arrow meets first.
            const cut = (dx: number, dy: number) => Math.min(Math.abs(dx) > 1e-6 ? BOX / 2 / Math.abs(dx) : Infinity, Math.abs(dy) > 1e-6 ? HALF / Math.abs(dy) : Infinity)
            const t = cut(x2 - x1, y2 - y1)
            const long = Math.hypot(x2 - x1, y2 - y1)
            const [ux, uy] = [(x2 - x1) / long, (y2 - y1) / long]
            const [tx, ty] = [x2 - t * (x2 - x1) - 2 * ux, y2 - t * (y2 - y1) - 2 * uy]
            const [bx, by] = [tx - TIP * ux, ty - TIP * uy]
            return (
              <g key={id + n.id}>
                <path d={`M${x1 + t * (x2 - x1)},${y1 + t * (y2 - y1)}L${bx},${by}`} stroke="var(--ink-3)" strokeWidth={1.8} />
                <path d={`M${tx},${ty}L${bx - 4.5 * uy},${by + 4.5 * ux}L${bx + 4.5 * uy},${by - 4.5 * ux}Z`} fill="var(--ink-3)" />
              </g>
            )
          }),
        )}
        {nodes.map((n) => {
          const open = !shut.includes(n.id)
          const s = seen[n.id]
          const known = s !== undefined
          return (
            <g key={n.id} {...(open && { tabIndex: 0, role: 'button', className: 'board-handle', 'aria-label': `${n.name}: ${known ? (s ? 'seen, yes' : 'seen, no') : 'not looked'}`, onClick: () => next(n.id), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(n.id) } } })}>
              <rect x={x(n) - BOX / 2} y={y(n) - HALF} width={BOX} height={2 * HALF} rx={9} fill="var(--surface)" stroke={known ? 'var(--plot-3)' : open ? 'var(--plot-2)' : 'var(--line)'} strokeWidth={known ? 3 : 2} strokeDasharray={open || known ? undefined : '4 3'} />
              <rect x={x(n) - BOX / 2 + 7} y={y(n) + 11} width={BOX - 14} height={6} rx={3} fill="var(--line)" />
              <rect x={x(n) - BOX / 2 + 7} y={y(n) + 11} width={Math.max(0, (BOX - 14) * p[n.id])} height={6} rx={3} fill={known ? 'var(--plot-3)' : 'var(--plot-1)'} />
              <text x={x(n)} y={y(n) - 8} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={700}>{n.name}</text>
              <text x={x(n)} y={y(n) + 6} textAnchor="middle" className="svg-text" fontSize={10.5}>{known ? (s ? 'seen: yes' : 'seen: no') : `${num(100 * p[n.id], p[n.id] > 0.1 && p[n.id] < 0.9 ? 0 : 1)}%`}</text>
            </g>
          )
        })}
      </svg>
      <p className="small center muted" style={{ margin: '4px 0 6px' }}>Tap a box: seen yes, seen no, not looked.</p>
      <div className="row center">
        <button type="button" className="btn small ghost" disabled={!any} onClick={() => setSeen(params.start ?? {})}>Start again</button>
      </div>
      {params.goal && (
        <div className="plot-read" aria-live="polite">
          <Goal goal={params.goal} solved={cluesSolved(params, seen)} />
        </div>
      )}
    </div>
  )
}
