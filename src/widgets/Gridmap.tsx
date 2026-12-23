import { useMemo, useState } from 'react'
import { chanceOf, gridmapAt, gridmapSolved, type GridmapSetup } from '../engine/drawmap'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { Craft, Quays } from './Quays'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type GridmapParams = Omit<GridmapSetup, 'sliders'> & { sliders?: Slider[]; /** Cells can be tapped, to read what the map believes there. */ tap?: boolean; read?: ('known' | 'wrong')[] }

/** A harbour drawn square by square: dark is land, light is water, grey is anybody's guess. */
export function Gridmap({ params }: { params: GridmapParams }) {
  const { cell, map, read = ['known', 'wrong'] } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? [])), [pick, setPick] = useState<number | null>(null)
  const q = useMemo(() => gridmapAt(params, set), [params, set]), m = mapper(30), w = cell * m.k
  const at = (c: number) => [m.x(-30 + (c % q.n) * cell), m.y(-30 + (Math.floor(c / q.n) + 1) * cell)]
  return (
    <div className="plot">
      <Board r={30} snap={1} bare handles={[]} label={`The map after ${q.poses.length} sweeps: ${num(q.known, 0)} percent of the water is known`}>
        <rect x={m.x(-30)} y={m.y(30)} width={60 * m.k} height={60 * m.k} fill="var(--surface)" />
        {Array.from(q.log, (l, c) => { const [x, y] = at(c), p = chanceOf(l); return p > 0.03 ? <rect key={c} x={x} y={y} width={w + 0.4} height={w + 0.4} fill="var(--ink)" fillOpacity={0.8 * p} /> : null })}
        {params.outline && <Quays map={map} m={m} faint />}
        {q.rays.map((r, i) => (i % 3 ? null : <path key={i} d={`M${m.x(q.at[0])},${m.y(q.at[1])}L${m.x(r.end[0])},${m.y(r.end[1])}`} stroke="var(--plot-1)" strokeWidth={0.8} strokeOpacity={0.55} />))}
        <path d={q.poses.map((p, i) => `${i ? 'L' : 'M'}${m.x(p[0]).toFixed(1)},${m.y(p[1]).toFixed(1)}`).join('')} fill="none" stroke="var(--plot-1)" strokeWidth={2} />
        {q.other && Math.abs(q.other[0]) < 30 && <circle cx={m.x(q.other[0])} cy={m.y(q.other[1])} r={6} fill="var(--plot-2)" stroke="var(--surface)" strokeWidth={1.4} />}
        <Craft at={q.at} m={m} color="var(--plot-1)" size={1.2} />
        {params.tap && <rect x={m.x(-30)} y={m.y(30)} width={60 * m.k} height={60 * m.k} fill="transparent" onPointerDown={(e) => { const box = e.currentTarget.getBoundingClientRect(); const [i, j] = [Math.floor(((e.clientX - box.left) / box.width) * q.n), Math.floor((1 - (e.clientY - box.top) / box.height) * q.n)]; if (i >= 0 && j >= 0 && i < q.n && j < q.n) setPick(j * q.n + i) }} />}
        {pick !== null && <rect x={at(pick)[0]} y={at(pick)[1]} width={w} height={w} fill="none" stroke="var(--plot-3)" strokeWidth={2.4} pointerEvents="none" />}
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink)', width: 8, height: 8 }} />land</span>
        <span><i style={{ background: 'var(--ink)', opacity: 0.4, width: 8, height: 8 }} />don’t know</span>
        <span><i style={{ background: 'var(--surface)', width: 8, height: 8, border: '1px solid var(--ink-3)' }} />water</span>
        {q.other && <span><i style={{ background: 'var(--plot-2)', borderRadius: 9, width: 8, height: 8 }} />another boat</span>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={gridmapSolved(params, set)} />
        <div>
          {read.includes('known') && <span>water it knows <b>{num(q.known, 0)}%</b></span>}
          {read.includes('wrong') && <span>squares drawn wrong <b>{q.wrongCells}</b></span>}
          {params.tap && <span>{pick === null ? 'Tap a square to read it.' : <>this square: land <b>{num(100 * chanceOf(q.log[pick]), 0)}%</b>, log odds <b>{num(q.log[pick], 1)}</b></>}</span>}
        </div>
      </div>
    </div>
  )
}
