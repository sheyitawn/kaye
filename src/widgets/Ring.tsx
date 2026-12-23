import { useMemo, useState } from 'react'
import { ringAt, ringSolved, type RingSetup } from '../engine/where'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { Craft, Guesses } from './Quays'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type RingParams = Omit<RingSetup, 'sliders'> & { sliders?: Slider[] }
const deg = Math.PI / 180

/** All the places from which one mark is seen just so. */
export function Ring({ params }: { params: RingParams }) {
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const { r, marks } = params, m = mapper(r), s = useMemo(() => ringAt(params, set), [params, set]), first = marks[0]
  const shown = marks.slice(0, s.s.marks)
  return (
    <div className="plot">
      <Board r={r} snap={1} handles={[]} label={`The boat could be anywhere on a ring of ${num(s.first.d, 1)} metres around ${first.name}`}>
        <circle cx={m.x(first.at[0])} cy={m.y(first.at[1])} r={s.first.d * m.k} fill="none" stroke="var(--plot-1)" strokeWidth={s.dots.length ? 1 : 2.4} strokeOpacity={0.8} />
        {s.others.map((o) => <circle key={o.name} cx={m.x(o.at[0])} cy={m.y(o.at[1])} r={o.real.d * m.k} fill="none" stroke="var(--plot-2)" strokeWidth={2} strokeDasharray="5 4" />)}
        <Guesses pts={s.dots} m={m} r={r} tail={9} />
        {[first, ...s.others].map((k) => <path key={k.name} d={`M${m.x(s.at[0])},${m.y(s.at[1])}L${m.x(k.at[0])},${m.y(k.at[1])}`} stroke="var(--ink-3)" strokeWidth={1.4} strokeDasharray="3 3" />)}
        {shown.map((k) => (
          <g key={k.name}>
            <circle cx={m.x(k.at[0])} cy={m.y(k.at[1])} r={7} fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.6} />
            <text x={m.x(k.at[0]) + 10} y={m.y(k.at[1]) - 8} className="svg-text halo" fontSize={13} fontWeight={800}>{k.name}</text>
          </g>
        ))}
        <Craft at={s.at} m={m} color="var(--plot-1)" size={1.3} />
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />fits the reading of {first.name}</span>
        {s.others.map((o) => <span key={o.name}><i style={{ background: 'var(--plot-2)' }} />right distance from {o.name}</span>)}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={ringSolved(params, set)} />
        <div>
          <span>{first.name}: <b>{num(s.first.d, 1)} m, {num(s.first.b / deg, 0)}°</b></span>
          {s.others.map((o) => <span key={o.name}>{o.name} from here <b>{num(o.here.d, 1)} m, {num(o.here.b / deg, 0)}°</b>, measured <b>{num(o.real.d, 1)} m, {num(o.real.b / deg, 0)}°</b></span>)}
        </div>
      </div>
    </div>
  )
}
