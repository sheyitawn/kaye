import { useState } from 'react'
import { nearestTags, tagsAt, tagsSolved, type TagsSetup } from '../engine/swarm'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { num } from './Sliders'

export type TagsParams = TagsSetup

/** Spots from the sensor, buoys on the chart. Who is who? All spots may be shifted by the same amount. */
export function Tags({ params }: { params: TagsParams }) {
  const { r, marks, spots, unit } = params
  const [pick, setPick] = useState<(number | null)[]>(() => spots.map(() => null))
  const m = mapper(r), t = tagsAt(params, pick), done = t.full && !t.twice
  return (
    <div className="plot">
      <Board r={r} snap={1} handles={[]} label={t.full ? `The bill is ${num(t.bill, 1)}` : 'Choose a buoy for each spot'}>
        {spots.map((s, j) => pick[j] !== null && <path key={j} d={`M${m.x(s[0])},${m.y(s[1])}L${m.x(marks[pick[j]!].at[0])},${m.y(marks[pick[j]!].at[1])}`} stroke="var(--plot-1)" strokeWidth={2} strokeDasharray="5 4" />)}
        {marks.map((b, i) => (
          <g key={i}>
            <rect x={m.x(b.at[0]) - 7} y={m.y(b.at[1]) - 7} width={14} height={14} rx={2} fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.6} />
            <text x={m.x(b.at[0])} y={m.y(b.at[1]) + 21} textAnchor="middle" className="svg-text halo" fontSize={13} fontWeight={800}>{b.name}</text>
          </g>
        ))}
        {done && spots.map((s, j) => <circle key={j} cx={m.x(s[0] + t.shift[0])} cy={m.y(s[1] + t.shift[1])} r={9} fill="none" stroke="var(--plot-2)" strokeWidth={2.4} />)}
        {spots.map((s, j) => (
          <g key={j}>
            <circle cx={m.x(s[0])} cy={m.y(s[1])} r={9} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={1.8} />
            <text x={m.x(s[0])} y={m.y(s[1]) + 4} textAnchor="middle" fontSize={11} fontWeight={800} style={{ fill: 'var(--surface)' }}>{j + 1}</text>
          </g>
        ))}
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink)', width: 8, height: 8 }} />buoys on the chart</span>
        <span><i style={{ background: 'var(--plot-1)', borderRadius: 9, width: 8, height: 8 }} />seen by the sensor</span>
        {done && <span><i style={{ background: 'var(--plot-2)' }} />all shifted together (rings)</span>}
      </div>
      {spots.map((_, j) => (
        <div key={j} className="row center" style={{ gap: 6, margin: '4px 0' }} role="group" aria-label={`Spot ${j + 1} is`}>
          <span className="small" style={{ width: 54 }}>Spot {j + 1}</span>
          {marks.map((b, i) => <button key={i} type="button" className={`btn small${pick[j] === i ? '' : ' ghost'}`} aria-pressed={pick[j] === i} onClick={() => setPick(pick.map((v, k) => (k === j ? i : v)))}>{b.name}</button>)}
        </div>
      ))}
      <div className="row center" style={{ marginTop: 6 }}>
        <button type="button" className="btn small ghost" onClick={() => setPick(nearestTags(params))}>Each takes the nearest</button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={tagsSolved(params, pick)} />
        <div>
          <span>{t.twice ? 'Two spots can’t be the same buoy.' : <>bill <b>{num(t.bill, 1)}</b> squared spreads</>}</span>
          {done && <span>shift all by <b>{num(t.shift[0], 1)}</b> east, <b>{num(t.shift[1], 1)}</b> north ({unit})</span>}
        </div>
      </div>
    </div>
  )
}
