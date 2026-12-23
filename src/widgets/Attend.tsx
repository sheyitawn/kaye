import { useState } from 'react'
import { attendAt, attendSolved, type AttendSetup } from '../engine/seeMore'
import type { Vec } from '../engine/plane'
import { Arrow, Board, mapper } from './Board'
import { Readout } from './Readout'
import { COLORS } from './Square'
import { num, startValues, withUnit, type Slider } from './Sliders'

export type AttendParams = Omit<AttendSetup, 'sliders'> & { sliders?: Slider[] }

/** Everybody wears a label, drawn as an arrow. A question is an arrow, too: whoever points the same way is listened to. */
export function Attend({ params: p }: { params: AttendParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), [q, setQ] = useState<Vec>(p.query), { scores, w, out } = attendAt(p, vals, q as [number, number]), r = 3.4, m = mapper(r)
  return (
    <div className="plot">
      <Board r={r} snap={0.5} bare label="The labels and the question" handles={p.drag ? [{ name: 'the question', at: q, color: 'var(--ink)', move: setQ }] : []}>
        {p.tokens.map((t, i) => <g key={t.name}><Arrow r={r} to={t.key} color={COLORS[i % 8]} wide={1.5 + 5 * w[i]} /><text x={Math.max(26, Math.min(314, m.x(t.key[0] * 1.16)))} y={Math.max(14, Math.min(332, m.y(t.key[1] * 1.16) + 4))} textAnchor="middle" fontSize={12} fontWeight={700} className="halo" style={{ fill: 'var(--ink)' }}>{t.name}</text></g>)}
        <Arrow r={r} to={q} color="var(--ink)" dashed />
      </Board>
      <div className="plot-legend"><span>dashed: {p.ask ?? 'the question'}</span></div>
      <svg viewBox={`0 0 340 ${p.tokens.length * 24 + 4}`} role="img" aria-label="Who is listened to how much">
        {p.tokens.map((t, i) => <g key={t.name}><text x={2} y={18 + i * 24} fontSize={12} fontWeight={700} style={{ fill: 'var(--ink)' }}>{t.name}</text><text x={132} y={18 + i * 24} textAnchor="end" className="svg-text" fontSize={11}>{num(scores[i], 1)}</text><rect x={140} y={5 + i * 24} width={Math.max(1.5, 150 * w[i])} height={16} rx={3} fill={COLORS[i % 8]} /><text x={146 + 150 * w[i]} y={18 + i * 24} fontSize={12} fontWeight={700} style={{ fill: 'var(--ink)' }}>{num(100 * w[i], 0)}%</text>{t.value !== undefined && <text x={338} y={18 + i * 24} textAnchor="end" className="svg-text halo" fontSize={11}>{withUnit(num(t.value, 0), p.unit)}</text>}</g>)}
      </svg>
      <Readout p={p} out={out} vals={vals} onVals={setVals} solved={p.goal ? attendSolved(p as AttendSetup, vals, q as [number, number]) : undefined} />
    </div>
  )
}
