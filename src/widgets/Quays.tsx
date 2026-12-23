import { HARBOURS, type HarbourName, type Pose } from '../engine/where'
import type { mapper } from './Board'

type Map = ReturnType<typeof mapper>

/** The land of a harbour, seen from above. */
export function Quays({ map, m, faint }: { map: HarbourName; m: Map; faint?: boolean }) {
  return HARBOURS[map].map(([a, b, c, d]: readonly number[], i) => <rect key={i} x={m.x(a)} y={m.y(d)} width={(c - a) * m.k} height={(d - b) * m.k} fill={faint ? 'none' : 'var(--edge)'} stroke="var(--ink-3)" strokeWidth={faint ? 1.4 : 0.8} strokeDasharray={faint ? '4 3' : undefined} />)
}

/** A boat from above. Its bow points where the pose says. */
export function Craft({ at: [e, n, h], m, color = 'var(--ink)', ghost, size = 1 }: { at: Pose; m: Map; color?: string; ghost?: boolean; size?: number }) {
  return <path d="M0,-11L6.5,7L0,3L-6.5,7Z" transform={`translate(${m.x(e).toFixed(1)} ${m.y(n).toFixed(1)}) rotate(${((h * 180) / Math.PI).toFixed(1)}) scale(${size})`} fill={ghost ? 'var(--surface)' : color} fillOpacity={ghost ? 0.7 : 1} stroke={ghost ? color : 'var(--surface)'} strokeWidth={ghost ? 1.8 : 1.4} strokeLinejoin="round" />
}

/** Guesses about a pose: a dot each, with a short line to where it heads. */
export function Guesses({ pts, m, r, color = 'var(--plot-1)', opacity = 0.5, tail = 6 }: { pts: Pose[]; m: Map; r: number; color?: string; opacity?: number; tail?: number }) {
  const seen = pts.filter((p) => Math.abs(p[0]) <= r && Math.abs(p[1]) <= r)
  return (
    <g opacity={opacity}>
      <path d={seen.map((p) => `M${m.x(p[0]).toFixed(1)},${m.y(p[1]).toFixed(1)}l${(tail * Math.sin(p[2])).toFixed(1)},${(-tail * Math.cos(p[2])).toFixed(1)}`).join('')} stroke={color} strokeWidth={0.9} />
      <path d={seen.map((p) => `M${m.x(p[0]).toFixed(1)},${m.y(p[1]).toFixed(1)}h0`).join('')} stroke={color} strokeWidth={4} strokeLinecap="round" />
    </g>
  )
}
