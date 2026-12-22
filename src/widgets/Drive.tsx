import { useState } from 'react'
import { MOVES, parked, roll, type Move, type Pose, type Vehicle } from '../engine/drive'
import { play } from '../ui/sound'
import { num } from './Sliders'

export interface DriveParams {
  vehicle?: Vehicle
  /** Where it should end: metres ahead and to the left of the start, and degrees anticlockwise. */
  goal?: { x: number; y: number; turn?: number }
  /** The fewest taps that do it. A test checks this number. */
  best?: number
}

const W = 340
const H = 250
const START: Pose = { x: 0, y: 0, phi: 0 }

function MoveIcon({ id }: { id: Move['id'] }) {
  const spin = id === 'left' || id === 'right'
  const angle = { ahead: 0, 'ahead-left': -45, 'ahead-right': 45, back: 180, 'back-left': -135, 'back-right': 135 }[id as string] ?? 0
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {spin ? (
        <g transform={id === 'right' ? 'translate(24 0) scale(-1 1)' : undefined}>
          <path d="M6,9A7.5,7.5 0 1 1 5.2,15M5.4,4.4L5.8,9.4L10.8,9" />
        </g>
      ) : (
        <path d="M12,20V5M5.5,11L12,4.5L18.5,11" transform={`rotate(${angle} 12 12)`} />
      )}
    </svg>
  )
}

/** A robot from above that you drive with buttons, and an outline to park it in. */
export function Drive({ params }: { params: DriveParams }) {
  const vehicle = params.vehicle ?? 'diff'
  const [path, setPath] = useState<{ move: Move; to: Pose }[]>([])
  const goal: Pose | null = params.goal ? { x: params.goal.x, y: params.goal.y, phi: ((params.goal.turn ?? 0) * Math.PI) / 180 } : null
  const now = path.at(-1)?.to ?? START
  const done = !!goal && parked(now, goal)

  // Ahead is up, like the buttons. Everything so far, plus the start and the goal, stays in view.
  const trail = path.flatMap(({ move }, i) => {
    const from = path[i - 1]?.to ?? START
    return Array.from({ length: 9 }, (_, k) => roll(from, (move.d * k) / 8, (move.turn * k) / 8))
  })
  const all = [START, ...(goal ? [goal] : []), ...trail]
  const [x0, x1] = [Math.min(-1.1, ...all.map((p) => p.x - 0.5)), Math.max(1.7, ...all.map((p) => p.x + 0.5))]
  const [y0, y1] = [Math.min(-1.5, ...all.map((p) => p.y - 0.5)), Math.max(1.5, ...all.map((p) => p.y + 0.5))]
  const scale = Math.min(W / (y1 - y0), H / (x1 - x0))
  const across = (y: number) => W / 2 - (y - (y0 + y1) / 2) * scale
  const down = (x: number) => H / 2 - (x - (x0 + x1) / 2) * scale
  const place = (p: Pose) => ({ transform: `translate(${across(p.y)}px, ${down(p.x)}px) rotate(${-90 - (p.phi * 180) / Math.PI}deg) scale(${scale})` })
  const body = <path d="M-0.26,-0.17H0.16L0.32,0L0.16,0.17H-0.26Z" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />

  const go = (move: Move) => {
    const to = roll(now, move.d, move.turn)
    setPath([...path, { move, to }])
    play(goal && parked(to, goal) ? 'quest' : 'select')
  }
  const said = `${num(now.x, 1)} m ahead, ${num(now.y, 1)} m left, turned ${num(((now.phi * 180) / Math.PI) % 360, 0)}°`
  const metres = (a: number, b: number) => Array.from({ length: Math.floor(b) - Math.ceil(a) + 1 }, (_, i) => Math.ceil(a) + i)

  return (
    <div className="plot drive">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Robot from above: ${said}`}>
        <g stroke="var(--line)" strokeWidth={1.5}>
          {metres(y0 - 2, y1 + 2).map((y) => <line key={`y${y}`} x1={across(y)} x2={across(y)} y1={0} y2={H} />)}
          {metres(x0 - 2, x1 + 2).map((x) => <line key={`x${x}`} y1={down(x)} y2={down(x)} x1={0} x2={W} />)}
        </g>
        {goal && (
          <g style={place(goal)} className="drive-goal" data-done={done || undefined}>
            {body}
          </g>
        )}
        <polyline points={trail.map((p) => `${across(p.y)},${down(p.x)}`).join(' ')} fill="none" stroke="var(--plot-1)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        <g style={place(now)} className="drive-robot">
          {body}
        </g>
      </svg>
      <div className={`drive-pad ${vehicle}`}>
        {MOVES[vehicle].map((m) => (
          <button key={m.id} type="button" className="btn small" aria-label={m.label} title={m.label} disabled={path.length >= 60} onClick={() => go(m)}>
            <MoveIcon id={m.id} />
          </button>
        ))}
      </div>
      <div className="plot-read drive-read" aria-live="polite">
        <div className="between">
          <span>
            <b>{path.length}</b> {path.length === 1 ? 'tap' : 'taps'}
            {done && (params.best && path.length <= params.best ? '. Parked, and it can’t be done in fewer.' : `. Parked!${params.best ? ` It can be done in ${params.best}.` : ''}`)}
          </span>
          <span className="row">
            <button type="button" className="btn small ghost" disabled={!path.length} onClick={() => setPath(path.slice(0, -1))}>
              Undo
            </button>
            <button type="button" className="btn small ghost" disabled={!path.length} onClick={() => setPath([])}>
              Start again
            </button>
          </span>
        </div>
      </div>
    </div>
  )
}
