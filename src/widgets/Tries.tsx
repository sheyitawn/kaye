import { useState } from 'react'
import { EXPERIMENTS, repeat, type TriesSetup } from '../engine/chance'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num } from './Sliders'

const COLORS = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']

/** Do it once, or a thousand times, and watch the share settle. */
export function Tries({ params }: { params: TriesSetup }) {
  const names = params.labels ?? EXPERIMENTS[params.kind].events
  const zero = { n: 0, show: '', count: names.map(() => ({ hit: 0, of: 0 })), path: names.map((): Pt[] => []) }
  const [s, setS] = useState(zero)
  const solved = !!params.goal && s.n >= params.goal.n
  const run = (n: number) => {
    let now = s
    // In small bites, so the line shows how it wandered.
    const bites = Math.min(n, 50)
    for (let i = 0; i < bites; i++) {
      const size = Math.floor(((i + 1) * n) / bites) - Math.floor((i * n) / bites)
      const r = repeat(params.kind, Math.random, size, params.with)
      const count = now.count.map((c, k) => ({ hit: c.hit + r.count[k].hit, of: c.of + r.count[k].of }))
      const done = now.n + size
      now = { n: done, show: r.show, count, path: now.path.map((p, k) => (count[k].of ? [...p, [done, count[k].hit / count[k].of] as Pt] : p)) }
    }
    setS(now)
  }
  const truth = params.truth ? EXPERIMENTS[params.kind].truth(params.with ?? {}) : []
  const end = Math.max(20, s.n)
  return (
    <div className="plot">
      <Graph x={[0, end]} y={[0, 1]} h={190} xLabel="tries" yLabel="share so far" label="How often it happened, as a share of all tries">
        {(g) => (
          <g fill="none">
            {truth.map((t, k) => (
              <path key={k} d={g.path([[0, t], [end, t]])} stroke={COLORS[k]} strokeWidth={1.4} strokeDasharray="5 4" opacity={0.8} />
            ))}
            {s.path.map((p, k) => (
              <path key={k} d={g.path(p)} stroke={COLORS[k]} strokeWidth={2.4} strokeLinejoin="round" />
            ))}
            {s.path.map((p, k) => p.length > 0 && <circle key={k} cx={g.x(p.at(-1)![0])} cy={g.y(p.at(-1)![1])} r={4.5} fill={COLORS[k]} />)}
          </g>
        )}
      </Graph>
      <p className="small center muted" style={{ margin: '2px 0 8px', minHeight: '1.4em' }}>
        {s.show ? `Last try: ${s.show}` : 'Nothing tried yet.'}
      </p>
      <div className="row center" style={{ gap: 8 }}>
        {[1, 100, 1000].map((n) => (
          <button key={n} type="button" className="btn small" onClick={() => run(n)}>
            {n === 1 ? 'Once' : `${n} times`}
          </button>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        {names.map((name, k) => (
          <div key={name}>
            <span>
              <i style={{ background: COLORS[k] }} />
              {name}: <b style={{ color: COLORS[k] }}>{s.count[k].of ? num(s.count[k].hit / s.count[k].of, 3) : '?'}</b>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
