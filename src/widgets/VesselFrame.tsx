import { useState } from 'react'
import { overGround, toNorthEast } from '../engine/vessel'
import { Sliders, num, startValues, type Slider } from './Sliders'

/** How the boat moves: heading, speed, current, toward. What it sees: heading, ahead, right. */
type Param = 'heading' | 'speed' | 'current' | 'toward' | 'ahead' | 'right'
export interface VesselFrameParams {
  /** current: heading against course. point: one thing seen in the boat's frame and in north-east. */
  view?: 'current' | 'point'
  set?: Partial<Record<Param, number>>
  sliders?: (Slider & { param: Param })[]
}

const W = 340
const H = 270
const C = { x: W / 2, y: H / 2 + 6 }
const START = { heading: 30, speed: 1.5, current: 0, toward: 90, ahead: 20, right: 0 }
const deg = (v: number) => `${num(v, 0)}°`
const compass = (v: number) => `${String(Math.round(v) % 360).padStart(3, '0')}°`

function Arrow({ from, to, color, dashed }: { from: [number, number]; to: [number, number]; color: string; dashed?: boolean }) {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  const len = Math.hypot(dx, dy)
  if (len < 4) return null
  const [ux, uy] = [dx / len, dy / len]
  const head = Math.min(9, len / 2)
  const base = [to[0] - ux * head, to[1] - uy * head]
  return (
    <g stroke={color} fill={color} strokeWidth={3} strokeLinecap="round">
      <line x1={from[0]} y1={from[1]} x2={base[0]} y2={base[1]} strokeDasharray={dashed ? '5 6' : undefined} />
      <path d={`M${to[0]},${to[1]}L${base[0] - uy * 5},${base[1] + ux * 5}L${base[0] + uy * 5},${base[1] - ux * 5}Z`} strokeWidth={1} strokeLinejoin="round" />
    </g>
  )
}

function Label({ at, children, color = 'var(--ink-2)' }: { at: [number, number]; children: string; color?: string }) {
  const x = Math.max(16, Math.min(W - 16, at[0]))
  const y = Math.max(12, Math.min(H - 6, at[1]))
  return (
    <text x={x} y={y} className="svg-text" fontSize={12} fontWeight={800} textAnchor="middle" style={{ fill: color }}>
      {children}
    </text>
  )
}

/** A boat from above: turn it, add a current, or move something it sees. */
export function VesselFrame({ params }: { params: VesselFrameParams }) {
  const sliders = params.sliders ?? []
  const [values, setValues] = useState<Record<string, number>>(() => startValues(sliders))
  const p = { ...START, ...params.set, ...values }
  const point = params.view === 'point'
  const g = overGround(p)
  const seen = toNorthEast(p.heading, p.ahead, p.right)
  // Fixed scales, so moving a slider moves the arrow and not the ruler.
  const most = (name: Param) => Math.max(Math.abs(p[name]), ...sliders.filter((s) => s.param === name).flatMap((s) => [Math.abs(s.min), Math.abs(s.max)]))
  const scale = point ? 104 / Math.hypot(most('ahead'), most('right')) : 104 / (most('speed') + most('current'))
  const at = (v: { north: number; east: number }, from: [number, number] = [C.x, C.y]): [number, number] => [from[0] + v.east * scale, from[1] - v.north * scale]
  const ray = (angle: number, r: number) => ((e) => [C.x + e.east * r, C.y - e.north * r] as [number, number])(toNorthEast(angle, 1, 0))

  const own = at(g.own)
  const ground = at(g)
  const goal = at(seen)
  const corner = at(toNorthEast(p.heading, p.ahead, 0))
  const summary = point
    ? `Boat heading ${deg(p.heading)}. It sees something ${num(p.ahead, 1)} m ahead and ${num(p.right, 1)} m to starboard, which is ${num(seen.north, 1)} m north and ${num(seen.east, 1)} m east.`
    : `Heading ${deg(p.heading)}, course ${deg(g.course)}, ${num(g.sog, 2)} m/s over the ground.`

  return (
    <div className="plot vessel">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary}>
        <g stroke="var(--line)" strokeWidth={2}>
          <line x1={C.x} y1={20} x2={C.x} y2={H - 6} />
          <line x1={34} y1={C.y} x2={W - 34} y2={C.y} />
        </g>
        <Label at={[C.x, 14]}>N</Label>
        <Label at={[W - 20, C.y + 4]}>E</Label>
        {point && (
          <>
            <line x1={C.x} y1={C.y} x2={ray(p.heading, 122)[0]} y2={ray(p.heading, 122)[1]} stroke="var(--plot-2)" strokeWidth={2} strokeDasharray="3 6" />
            <line x1={C.x} y1={C.y} x2={ray(p.heading + 90, 122)[0]} y2={ray(p.heading + 90, 122)[1]} stroke="var(--plot-2)" strokeWidth={2} strokeDasharray="3 6" />
            <Label at={ray(p.heading, 126)} color="var(--plot-2)">
              x
            </Label>
            <Label at={ray(p.heading + 90, 126)} color="var(--plot-2)">
              y
            </Label>
          </>
        )}
        <g transform={`translate(${C.x} ${C.y}) rotate(${p.heading})`}>
          <path d="M0,-24C8,-14 9,-4 9,18Q0,22 -9,18C-9,-4 -8,-14 0,-24Z" fill="var(--surface-2)" stroke="var(--ink-2)" strokeWidth={2.5} strokeLinejoin="round" />
        </g>
        {point ? (
          <>
            <path d={`M${C.x},${C.y}L${corner[0]},${corner[1]}L${goal[0]},${goal[1]}`} fill="none" stroke="var(--plot-2)" strokeWidth={3} strokeLinejoin="round" />
            <path d={`M${C.x},${C.y}L${C.x},${goal[1]}L${goal[0]},${goal[1]}`} fill="none" stroke="var(--plot-1)" strokeWidth={3} strokeLinejoin="round" />
            <circle cx={goal[0]} cy={goal[1]} r={7} fill="var(--plot-3)" stroke="var(--surface)" strokeWidth={2} />
          </>
        ) : (
          <>
            <Arrow from={[C.x, C.y]} to={own} color="var(--plot-2)" />
            <Arrow from={own} to={ground} color="var(--plot-3)" dashed />
            <Arrow from={[C.x, C.y]} to={ground} color="var(--plot-1)" />
          </>
        )}
      </svg>
      <div className="plot-legend">
        {(point
          ? [
              ['var(--plot-2)', 'boat frame'],
              ['var(--plot-1)', 'north and east'],
            ]
          : [
              ['var(--plot-2)', 'through the water'],
              ['var(--plot-3)', 'current'],
              ['var(--plot-1)', 'over the ground'],
            ]
        ).map(([color, name]) => (
          <span key={name}>
            <i style={{ background: color }} />
            {name}
          </span>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <div>
          {(point
            ? [
                [`${num(p.ahead, 1)}, ${num(p.right, 1)} m`, 'ahead, starboard'],
                [`${num(seen.north, 1)}, ${num(seen.east, 1)} m`, 'north, east'],
              ]
            : [
                [compass(p.heading), 'heading'],
                [compass(g.course), 'course'],
                [deg(g.crab), 'crab angle'],
                [`${num(g.sog)} m/s`, 'over the ground'],
              ]
          ).map(([value, name]) => (
            <span key={name}>
              <b>{value}</b> {name}
            </span>
          ))}
        </div>
      </div>
      <Sliders sliders={sliders} values={values} onChange={setValues} />
    </div>
  )
}
