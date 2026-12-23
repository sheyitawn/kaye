import { useState } from 'react'
import { poolAt, type Grid, type PoolSetup } from '../engine/see'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type PoolParams = Omit<PoolSetup, 'sliders'> & { sliders?: Slider[] }

function Table({ m, x, size, block, was, label }: { m: Grid; x: number; size: number; block?: number; was?: Grid; label: string }) {
  const n = m.length, c = size / n
  return (
    <g>
      {m.map((r, i) => r.map((v, j) => <g key={`${i} ${j}`}><rect x={x + j * c} y={2 + i * c} width={c} height={c} fill="var(--plot-1)" fillOpacity={0.75 * Math.min(1, v / 9)} stroke="var(--edge)" strokeWidth={0.7} />{v > 0 && <text x={x + (j + 0.5) * c} y={2 + (i + 0.5) * c + 4} textAnchor="middle" fontSize={12} fontWeight={700} style={{ fill: 'var(--ink)' }}>{num(v, Number.isInteger(v) ? 0 : 1)}</text>}{was && Math.abs(was[i][j] - v) > 1e-9 && <rect x={x + j * c + 2} y={4 + i * c} width={c - 4} height={c - 4} fill="none" stroke="var(--red)" strokeWidth={2} />}</g>))}
      {block && Array.from({ length: Math.floor(n / block) ** 2 }, (_, q) => { const w = Math.floor(n / block); return <rect key={q} x={x + (q % w) * block * c} y={2 + Math.floor(q / w) * block * c} width={block * c} height={block * c} fill="none" stroke="var(--ink-3)" strokeWidth={1.8} /> })}
      <text x={x} y={size + 17} className="svg-text" fontSize={11}>{label}</text>
    </g>
  )
}

/** Every little block keeps only its strongest number, or its average. */
export function Pool({ params: p }: { params: PoolParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, moved, own, now, out } = poolAt(p, vals)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 216" role="img" aria-label={`${Math.round(out.after)} percent of the small map stays the same`}>
        <Table m={moved} x={2} size={196} block={s.size} label={s.shift ? `the map, moved by ${s.shift}` : 'the map'} />
        <Table m={now} x={214} size={122} was={s.shift ? own : undefined} label={s.mean ? 'averages' : 'the strongest'} />
        {s.shift > 0 && <text x={214} y={160} className="svg-text" fontSize={11}>framed: changed by the move</text>}
      </svg>
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
