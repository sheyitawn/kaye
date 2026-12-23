import { useState } from 'react'
import { shapesAt, type ShapesSetup } from '../engine/seeMore'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type ShapesParams = Omit<ShapesSetup, 'sliders'> & { sliders?: Slider[] }

/** Two boxes of numbers: do their shapes go together, and what comes out? */
export function Shapes({ params: p }: { params: ShapesParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { a, b, made, out } = shapesAt(p, vals), n = Math.max(a.length, b.length), names = p.names ?? ['A', 'B']
  // The sizes stand under each other, lined up from the right.
  const row = (l: number[], y: number, name: string, ink: string) => <g><text x={4} y={y + 22} fontSize={13} fontWeight={800} style={{ fill: 'var(--ink)' }}>{name}</text>{Array.from({ length: n }, (_, i) => { const v = l[l.length - n + i], x = 330 - (n - i) * 56, other = (l === a ? b : a), w = other[other.length - n + i], bad = p.op === '+' ? v !== undefined && w !== undefined && v !== w && v !== 1 && w !== 1 : (l === a && i === n - 1 && a.at(-1) !== b.at(-2)) || (l === b && i === n - 2 && a.at(-1) !== b.at(-2)); return <g key={i}><rect x={x} y={y} width={50} height={32} rx={7} fill={v === undefined ? 'none' : ink} fillOpacity={0.25} stroke={bad ? 'var(--red)' : v === undefined ? 'var(--edge)' : 'var(--ink-3)'} strokeWidth={bad ? 3 : 1.3} strokeDasharray={v === undefined ? '3 4' : undefined} /><text x={x + 25} y={y + 21} textAnchor="middle" fontSize={15} fontWeight={800} style={{ fill: v === undefined ? 'var(--ink-3)' : 'var(--ink)' }}>{v ?? '1'}</text></g> })}</g>
  const tile = (h: number, w: number, x: number, ink: string, name: string) => { const s = Math.min(15, 70 / Math.max(h, 1), 84 / Math.max(w, 1)); return <g>{Array.from({ length: h * w }, (_, q) => <rect key={q} x={x + (q % w) * s} y={132 + Math.floor(q / w) * s} width={s - 1} height={s - 1} rx={2} fill={ink} fillOpacity={0.6} />)}<text x={x} y={222} className="svg-text" fontSize={11}>{name}: {h} × {w}</text></g> }, small = (l: number[]): [number, number] => [l.at(-2) ?? 1, l.at(-1)!], draw = [a, b, made ?? [1]].every((l) => l.length <= 2 && l.every((v) => v <= 12))
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${draw ? 228 : 122}`} role="img" aria-label={made ? `They fit: ${made.join(' by ')}` : 'They do not fit'}>
        {row(a, 4, names[0], 'var(--plot-2)')}{row(b, 44, names[1], 'var(--plot-3)')}
        <text x={4} y={106} fontSize={13} fontWeight={800} style={{ fill: 'var(--ink)' }}>{names[0]} {p.op === '@' ? '@' : '+'} {names[1]}</text>
        <text x={330} y={106} textAnchor="end" fontSize={15} fontWeight={800} style={{ fill: made ? 'var(--ink)' : 'var(--red)' }}>{made ? `[${made.join(', ')}]` : 'error: the sizes don’t fit'}</text>
        {draw && <>{tile(...small(a), 4, 'var(--plot-2)', names[0])}{tile(...small(b), 122, 'var(--plot-3)', names[1])}{made && tile(...small(made), 240, 'var(--plot-1)', 'result')}</>}
      </svg>
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
