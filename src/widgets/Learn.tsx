import { useMemo, useState } from 'react'
import { learnAt, learnPdf, learnSolved, middle, type LearnSetup } from '../engine/pairs'
import { Goal } from './Goal'
import { Graph, trace } from './Graph'
import { num } from './Sliders'

export type LearnParams = LearnSetup & {
  /** What the belief is about: "chance that a pick works". */
  what: string
  /** The two buttons: ["it worked", "it failed"], or ["one more arrival", "one more hour"]. */
  names: [string, string]
}
const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']
/** Arrivals in a stretch of time in which `mean` are expected. */
function arrivalsIn(mean: number) { let [k, p] = [0, Math.random()]; while (p > Math.exp(-mean)) { k++; p *= Math.random() } return k }

/** What you believe about a chance or a rate, as a curve. Every piece of news reshapes it. */
export function Learn({ params }: { params: LearnParams }) {
  const { kind, truth, names, what } = params
  const start = { a: params.a, b: params.b, n: 0 }
  const [s, setS] = useState(start)
  const [last, setLast] = useState<typeof start>()
  const to = kind === 'beta' ? 1 : (params.to ?? 10)
  const by = kind === 'beta' ? 1 : (params.time ?? 1)
  const now = learnAt(kind, s.a, s.b)
  const range = useMemo(() => middle(kind, s.a, s.b), [kind, s])
  const go = (f: (o: typeof start) => typeof start) => { setLast(s); setS(f(s)) }
  const draw = (times: number) => go((o) => {
    let { a, b } = o
    for (let i = 0; i < times; i++) { if (kind === 'beta') { if (Math.random() < truth!) a++; else b++ } else { a += arrivalsIn(truth! * by); b += by } }
    return { a, b, n: o.n + times }
  })
  const line = (q: typeof start) => trace((x) => learnPdf(kind, x, q.a, q.b), 0, to, 360)
  const high = (q: typeof start) => Math.max(...line(q).map((p) => p[1]))
  const top = Math.max(high(s), last ? Math.min(high(last), 3 * high(s)) : 0, kind === 'beta' ? 2 : 0) * 1.12
  const digits = kind === 'beta' ? 3 : 2
  return (
    <div className="plot">
      <Graph x={[0, to]} y={[0, top]} h={204} xLabel={what} yLabel="belief (density)" label={`Belief about ${what}: around ${num(now.mean, 2)}`}>
        {(g) => {
          const inside = line(s).filter((p) => p[0] >= range[0] && p[0] <= range[1])
          return (
            <g>
              {inside.length > 1 && <path d={`${g.path([[inside[0][0], 0], ...inside, [inside[inside.length - 1][0], 0]])}Z`} fill={ON} fillOpacity={0.22} />}
              {last && <path d={g.path(line(last))} stroke="var(--ink-3)" strokeWidth={1.8} strokeDasharray="5 4" fill="none" />}
              <path d={g.path(line(s))} stroke={ON} strokeWidth={2.6} fill="none" strokeLinejoin="round" />
              {truth !== undefined && <path d={`M${g.x(truth)},${g.y(0)}V${g.y(top)}`} stroke={DOT} strokeWidth={2} strokeDasharray="3 4" />}
            </g>
          )
        }}
      </Graph>
      <div className="row center" style={{ gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
        {truth === undefined ? (
          <>
            <button type="button" className="btn small" onClick={() => go((o) => ({ a: o.a + 1, b: o.b, n: o.n + 1 }))}>
              {names[0]}
            </button>
            <button type="button" className="btn small" onClick={() => go((o) => ({ a: o.a, b: o.b + by, n: o.n + 1 }))}>
              {names[1]}
            </button>
          </>
        ) : (
          [1, 10, 100].map((k) => (
            <button key={k} type="button" className="btn small" onClick={() => draw(k)}>
              {k === 1 ? names[0] : `${k} times`}
            </button>
          ))
        )}
        <button type="button" className="btn small ghost" onClick={() => { setS(start); setLast(undefined) }}>
          Start again
        </button>
      </div>
      <div className="plot-legend">
        {[[ON, 'now'], ...(last ? [['var(--ink-3)', 'before']] : []), ...(truth !== undefined ? [[DOT, 'the truth']] : [])].map(([c, name]) => (
          <span key={name}>
            <i style={{ background: c }} />
            {name}
          </span>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={learnSolved(params, s.a, s.b, s.n)} />
        <div>
          <span>
            a <b>{num(s.a, 0)}</b>
          </span>
          <span>
            b <b>{num(s.b, Number.isInteger(s.b) ? 0 : 1)}</b>
          </span>
          <span>
            average <b style={{ color: ON }}>{num(now.mean, digits)}</b>
          </span>
          <span>
            spread <b>{num(now.sd, digits)}</b>
          </span>
        </div>
        <div>
          <span>
            95 in 100 of the belief: <b>{num(range[0], digits - 1)}</b> to <b>{num(range[1], digits - 1)}</b>
          </span>
        </div>
      </div>
    </div>
  )
}
