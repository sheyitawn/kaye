import { useMemo, useState } from 'react'
import type { Pt } from '../engine/plotModels'
import { bestLoad, cargoSolved, jiggle, loadOf, type CargoSetup } from '../engine/wander'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders } from './Sliders'

export type CargoParams = CargoSetup & { unit?: string }
const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']

/** What do you take along when not everything fits? Choose by hand, or let the computer swap at random, with more or less heat. */
export function Cargo({ params }: { params: CargoParams }) {
  const { items, limit } = params
  const none = items.map(() => false)
  const [on, setOn] = useState(none)
  const [heat, setHeat] = useState(20)
  const [s, setS] = useState({ n: 0, path: [] as Pt[], best: 0, load: none })
  const l = loadOf(params, on)
  const top = useMemo(() => bestLoad(params).worth, [params])
  const run = (moves: number, cool: boolean) => {
    let now = l.kg <= limit ? on : none
    let { best, load } = s
    const path = [...s.path]
    for (let k = 1; k <= moves; k++) {
      now = jiggle(params, now, cool ? 40 * (1 / 40) ** (k / moves) : heat, Math.random)
      const w = loadOf(params, now).worth
      if (w > best) { best = w; load = now }
      if (k % Math.ceil(moves / 200) === 0) path.push([s.n + k, w])
    }
    setOn(now)
    setS({ n: s.n + moves, path: path.slice(-600), best, load })
  }
  const end = Math.max(200, s.n)
  return (
    <div className="plot">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 6 }}>
        {items.map((x, i) => (
          <button key={x.name} type="button" className={`btn small ${on[i] ? '' : 'ghost'}`} aria-pressed={on[i]} style={{ padding: '6px 4px', lineHeight: 1.25, minHeight: 48 }} onClick={() => setOn(on.map((v, j) => (j === i ? !v : v)))}>
            <span>
              {x.name}
              <br />
              <span className="small">
                {x.kg} kg · {x.worth}
              </span>
            </span>
          </button>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={cargoSolved(params, on)} />
        <div>
          <span>
            loaded{' '}
            <b style={{ color: l.kg > limit ? 'var(--plot-3)' : undefined }}>
              {l.kg} of {limit} kg
            </b>
          </span>
          <span>{l.kg > limit ? <b style={{ color: 'var(--plot-3)' }}>too heavy</b> : <>worth <b style={{ color: ON }}>{l.worth}</b></>}</span>
        </div>
      </div>
      {s.n > 0 && (
        <Graph whole x={[Math.max(0, s.n - 3 * end), end]} y={[0, Math.ceil((top * 1.1) / 10) * 10]} h={130} xLabel="moves" yLabel="worth" label="What the load was worth, move by move">
          {(g) => (
            <g fill="none">
              <path d={g.path([[0, s.best], [end, s.best]])} stroke={DOT} strokeWidth={1.8} strokeDasharray="6 4" />
              <path d={g.path(s.path)} stroke={ON} strokeWidth={1.6} strokeLinejoin="round" />
            </g>
          )}
        </Graph>
      )}
      <Sliders sliders={[{ param: 'heat', label: 'Heat: how easily it accepts a worse load', min: 1, max: 60, step: 1, value: 20 }]} values={{ heat }} onChange={(v) => setHeat(v.heat)} />
      <div className="row center" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn small" onClick={() => run(200, false)}>
          200 moves
        </button>
        <button type="button" className="btn small" onClick={() => run(2000, true)}>
          Cool down slowly
        </button>
        <button type="button" className="btn small ghost" onClick={() => { setOn(none); setS({ n: 0, path: [], best: 0, load: none }) }}>
          Empty
        </button>
      </div>
      {s.n > 0 && (
        <div className="plot-read">
          <div>
            <span>
              best so far <b style={{ color: DOT }}>{num(s.best, 0)}</b>
            </span>
            <button type="button" className="btn small ghost" onClick={() => setOn(s.load)}>
              Load it
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
