import { useState } from 'react'
import { clear, forestAt, forestSolved, forestStart, type ForestSetup } from '../engine/studies'
import { Goal } from './Goal'
import { num, withUnit } from './Sliders'

const [A, B, ROW, TOP] = [96, 246, 25, 26]
/** Every study is a block with its interval; the diamond is all of them together. Tap a row to leave it out, or to pick it. */
export function Forest({ params: p }: { params: ForestSetup }) {
  const [on, setOn] = useState(() => forestStart(p)), f = forestAt(p, on), solved = forestSolved(p, on), go = p.ratio ? Math.log : (v: number) => v, [lo, hi] = p.range.map(go), X = (v: number) => A + ((B - A) * (Math.max(lo, Math.min(hi, go(v))) - lo)) / (hi - lo), d = p.ratio ? 2 : hi - lo > 50 ? 0 : 1, FLOOR = TOP + p.rows.length * ROW, H = FLOOR + (p.pool ? 62 : 36), show = (r: { est: number; lo: number; hi: number }) => [num(r.est, d), `${num(r.lo, d)} to ${num(r.hi, d)}`]
  const flip = (i: number) => setOn((o) => (o.includes(i) ? o.filter((k) => k !== i) : [...o, i].sort((a, b) => a - b))), wrong = p.pick ? on.filter((i) => !clear(p.rows[i], f.none)).length : 0
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${H}`} role="group" aria-label={p.pool && on.length ? `Together ${show(f).join(', ')}` : 'Studies'}>
        <text x={X(p.ratio ? 1 : 0) - 6} y={13} textAnchor="end" className="svg-text" fontSize={10.5}>← {p.left}</text>
        <text x={X(p.ratio ? 1 : 0) + 6} y={13} className="svg-text" fontSize={10.5}>{p.right} →</text>
        <path d={`M${X(f.none)},${TOP - 6}V${FLOOR + (p.pool ? 30 : 4)}`} stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="4 4" />
        {p.rows.map((r, i) => {
          const y = TOP + i * ROW + ROW / 2, used = on.includes(i), dim = !p.pick && !used, size = p.pool ? 4 + Math.sqrt(f.weight[i]) * 2 : 8, [t1, t2] = show(r), color = p.pick && used ? 'var(--plot-1)' : 'var(--plot-2)'
          return (
            <g key={r.name} tabIndex={0} role="button" className="board-handle" aria-pressed={used} aria-label={`${r.name}: ${t1}, ${t2}`} opacity={dim ? 0.32 : 1} onClick={() => flip(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(i) } }}>
              <rect x={2} y={y - ROW / 2 + 1} width={336} height={ROW - 2} rx={6} fill={p.pick && used ? 'var(--soft-blue)' : 'transparent'} />
              <text x={6} y={y + 4} className="svg-text" fontSize={11} fontWeight={700}>{r.name}</text>
              <path d={`M${X(r.lo)},${y}H${X(r.hi)}`} stroke={color} strokeWidth={2.2} strokeLinecap="round" />
              <rect x={X(r.est) - size / 2} y={y - size / 2} width={size} height={size} fill={color} />
              <text x={337} y={y - 1} textAnchor="end" className="svg-text" fontSize={10.5} fontWeight={800}>{t1}</text>
              <text x={337} y={y + 10} textAnchor="end" className="svg-text" fontSize={9.5}>{t2}</text>
            </g>
          )
        })}
        {p.pool && on.length > 0 && (() => { const y = FLOOR + 15, [t1, t2] = show(f); return <g><text x={6} y={y + 4} className="svg-text" fontSize={11.5} fontWeight={800}>all together</text><path d={`M${X(f.lo)},${y}L${X(f.est)},${y - 7}L${X(f.hi)},${y}L${X(f.est)},${y + 7}Z`} fill="var(--ink)" /><text x={337} y={y - 1} textAnchor="end" className="svg-text" fontSize={10.5} fontWeight={800}>{t1}</text><text x={337} y={y + 10} textAnchor="end" className="svg-text" fontSize={9.5}>{t2}</text></g> })()}
        <path d={`M${A},${H - 30}H${B}`} stroke="var(--edge)" />
        {p.ticks.map((v) => <text key={v} x={X(v)} y={H - 16} textAnchor="middle" className="svg-text" fontSize={10}>{v}</text>)}
        {p.unit && <text x={(A + B) / 2} y={H - 3} textAnchor="middle" className="svg-text" fontSize={10}>{p.unit}</text>}
      </svg>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        {p.read && !p.pick && <div>{p.read.map((r) => <span key={r.out}>{r.label} <b>{on.length ? withUnit(num(f.out[r.out], r.digits ?? 1), r.unit) : '–'}</b></span>)}</div>}
        {p.pick && <div><span>tapped <b>{on.length}</b></span>{wrong > 0 && <span>of these touch the dashed line <b>{wrong}</b></span>}</div>}
      </div>
    </div>
  )
}
