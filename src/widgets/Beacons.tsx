import { useState } from 'react'
import { beaconsAt, beaconsSolved, type BeaconsSetup } from '../engine/evidence'
import type { Vec } from '../engine/plane'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { num } from './Sliders'

export type BeaconsParams = BeaconsSetup & { unit?: string }

/** Known points on the shore, one boat, and the smallest cloud that anyone could get from their distances (or bearings). */
export function Beacons({ params }: { params: BeaconsParams }) {
  const { r, snap, drag, zoom = 1, unit = 'm', kind } = params
  const [beacons, setBeacons] = useState<Vec[]>(params.beacons)
  const [boat, setBoat] = useState<Vec>(params.boat)
  const s = beaconsAt(params, beacons, boat)
  const m = mapper(r)
  const name = (i: number) => 'ABCD'[i]
  const cap = (v: number) => Math.min(v * zoom, 6 * r) * m.k
  const handles = [
    ...(drag === 'boat' ? [] : beacons.map((b, i) => ({ name: `beacon ${name(i)}`, at: b, color: 'var(--plot-2)', move: (v: Vec) => setBeacons(beacons.map((q, k) => (k === i ? v : q))) }))),
    ...(drag === 'beacons' ? [] : [{ name: 'the boat', at: boat, color: 'var(--plot-1)', move: setBoat }]),
  ]
  return (
    <div className="plot">
      <Board r={r} snap={snap} handles={handles} label={s.blind ? 'The place can’t be found from these' : `Longest spread ${num(s.long, 2)} ${unit}`}>
        {beacons.map((b, i) => <path key={i} d={`M${m.x(b[0])},${m.y(b[1])}L${m.x(boat[0])},${m.y(boat[1])}`} stroke="var(--ink-3)" strokeWidth={1.4} strokeDasharray="4 4" />)}
        {!s.blind && <ellipse cx={m.x(boat[0])} cy={m.y(boat[1])} rx={cap(s.long)} ry={Math.max(1, cap(s.short))} transform={`rotate(${-s.turn} ${m.x(boat[0])} ${m.y(boat[1])})`} fill="var(--plot-1)" fillOpacity={0.16} stroke="var(--plot-1)" strokeWidth={2.4} />}
        {drag === 'beacons' && <circle cx={m.x(boat[0])} cy={m.y(boat[1])} r={5} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={1.8} />}
        {beacons.map((b, i) => (
          <g key={i}>
            {drag === 'boat' && <rect x={m.x(b[0]) - 6} y={m.y(b[1]) - 6} width={12} height={12} rx={2} fill="var(--plot-2)" stroke="var(--surface)" strokeWidth={1.6} />}
            <text x={m.x(b[0]) + 11} y={m.y(b[1]) - 9} className="svg-text halo" fontSize={12} fontWeight={800}>{name(i)}</text>
          </g>
        ))}
      </Board>
      <p className="small center muted" style={{ margin: '2px 0 4px' }}>
        {kind === 'range' ? `Each beacon tells its distance, ±${num(params.sd, 1)} ${unit}.` : `Each beacon is seen at a bearing, ±${num(params.sd, 1)}°.`}{zoom > 1 && ` The cloud is drawn ${zoom} times as big.`}
      </p>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={beaconsSolved(params, beacons, boat)} />
        <div>
          {s.blind ? (
            <span>From here the place can’t be found: one direction stays open.</span>
          ) : (
            <>
              <span>longest spread <b>{num(s.long, 2)} {unit}</b></span>
              <span>shortest <b>{num(s.short, 2)} {unit}</b></span>
              <span>area of one spread <b>{num(Math.PI * s.long * s.short, 1)} {unit}²</b></span>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
