import { useMemo, useState } from 'react'
import { arrive } from '../engine/curves'
import { pmf } from '../engine/numbers'
import { streamsAt, streamsSolved, type StreamsSetup } from '../engine/wander'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type StreamsParams = Omit<StreamsSetup, 'sliders'> & { sliders?: Slider[]; what: string }
const COLORS = ['var(--plot-1)', 'var(--plot-2)']
const [W, L, R] = [340, 10, 330]
interface Hit { t: number; kind: 0 | 1 }

/** Arrivals on timelines: two streams laid on top of each other, one stream split by a coin, or a known number of arrivals. */
export function Streams({ params }: { params: StreamsParams }) {
  const { mode, names, long, unit } = params
  const sliders = params.sliders ?? []
  const [set, setSet] = useState(() => startValues(sliders))
  const s = streamsAt(params, set)
  const throwOne = (v = s): Hit[] => {
    if (mode === 'given') return Array.from({ length: v.n }, () => { const t = Math.random() * long; return { t, kind: (t < v.part ? 0 : 1) as 0 | 1 } })
    return [arrive(v.a, long, Math.random), arrive(v.b, long, Math.random)].flatMap((l, kind) => l.map((t) => ({ t, kind: kind as 0 | 1 }))).sort((a, b) => a.t - b.t)
  }
  const [hits, setHits] = useState<Hit[]>(() => throwOne())
  const [sum, setSum] = useState({ runs: 0, a: 0, b: 0, count: [] as number[] })
  const again = (n: number) => {
    let last = hits
    let { a, b } = sum
    const count = [...sum.count]
    for (let k = 0; k < n; k++) { last = throwOne(); const first = last.filter((h) => h.kind === 0).length; a += first; b += last.length - first; count[first] = (count[first] ?? 0) + 1 }
    setHits(last)
    setSum({ runs: sum.runs + n, a, b, count })
  }
  const change = (v: Record<string, number>) => { setSet(v); setHits(throwOne(streamsAt(params, v))); setSum({ runs: 0, a: 0, b: 0, count: [] }) }
  const x = (t: number) => L + (t / long) * (R - L)
  const rows: { name: string; of: Hit[] }[] = mode === 'given' ? [{ name: `${s.n} ${params.what}`, of: hits }] : [{ name: names[0], of: hits.filter((h) => !h.kind) }, { name: names[1], of: hits.filter((h) => h.kind) }]
  const both = { name: mode === 'split' ? `all ${params.what}` : 'both together', of: hits }
  const list = mode === 'given' ? rows : mode === 'split' ? [both, ...rows] : [...rows, both]
  const H = list.length * 46 + 24
  const exact = useMemo(() => (mode === 'given' ? pmf('binomial', { n: s.n, p: s.part / long }, s.n) : undefined), [mode, s.n, s.part, long])
  const share = Array.from({ length: s.n + 1 }, (_, i) => (sum.runs ? (sum.count[i] ?? 0) / sum.runs : 0))
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={list.map((r) => `${r.name}: ${r.of.length}`).join(', ')}>
        {mode === 'given' && <rect x={x(0)} y={16} width={x(s.part) - x(0)} height={30} rx={5} fill={COLORS[0]} fillOpacity={0.16} />}
        {list.map((r, i) => (
          <g key={r.name}>
            <text x={L} y={i * 46 + 12} className="svg-text" fontSize={11}>
              {r.name}: {r.of.length}
            </text>
            <path d={`M${L},${i * 46 + 32}H${R}`} stroke="var(--ink-3)" strokeWidth={1.4} />
            {r.of.map((h, k) => (
              <path key={k} d={`M${x(h.t)},${i * 46 + 22}v20`} stroke={COLORS[h.kind]} strokeWidth={3} strokeLinecap="round" />
            ))}
          </g>
        ))}
        {[0, long].map((t, i) => (
          <text key={t} x={i ? R : L} y={H - 8} textAnchor={i ? 'end' : 'start'} className="svg-text" fontSize={10}>
            {i ? `${long} ${unit}` : '0'}
          </text>
        ))}
      </svg>
      {exact && (
        <Graph whole x={[-0.6, s.n + 0.6]} y={[0, Math.min(1, Math.max(...exact.p, ...(sum.runs > 20 ? share : [])) * 1.15)]} h={140} yLabel="share of all tries" label="How many fall in the marked part">
          {(g) => (
            <g>
              {share.map((v, i) => (
                <rect key={i} x={g.x(i) - 9} y={g.y(v)} width={18} height={Math.max(0, g.y(0) - g.y(v))} rx={3} fill={COLORS[0]} fillOpacity={0.6} />
              ))}
              {exact.at.map((v, i) => (
                <circle key={v} cx={g.x(v)} cy={g.y(exact.p[i])} r={4} fill={COLORS[1]} stroke="var(--surface)" strokeWidth={1.2} />
              ))}
            </g>
          )}
        </Graph>
      )}
      {exact && <div className="plot-x">how many in the marked part</div>}
      <Sliders sliders={sliders} values={set} onChange={change} />
      <div className="row center" style={{ gap: 8, flexWrap: 'wrap' }}>
        {[1, 100, 1000].map((n) => (
          <button key={n} type="button" className="btn small" onClick={() => again(n)}>
            {n === 1 ? 'Again' : `${n} times`}
          </button>
        ))}
      </div>
      {exact && (
        <div className="plot-legend">
          {[[COLORS[0], 'your tries'], [COLORS[1], 'the theory']].map(([c, name]) => (
            <span key={name}>
              <i style={{ background: c }} />
              {name}
            </span>
          ))}
        </div>
      )}
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={streamsSolved(params, set, sum.runs)} />
        {mode !== 'given' && (
          <div>
            <span>
              expected per {unit.replace(/s$/, '')}: {names[0]} <b style={{ color: COLORS[0] }}>{num(s.a, 1)}</b>
            </span>
            <span>
              {names[1]} <b style={{ color: COLORS[1] }}>{num(s.b, 1)}</b>
            </span>
            <span>
              all <b>{num(s.total, 1)}</b>
            </span>
          </div>
        )}
        {sum.runs > 0 && (
          <div>
            <span>
              {sum.runs} {sum.runs === 1 ? 'try' : 'tries'}
            </span>
            <span>
              {mode === 'given' ? 'in the marked part' : `share of ${names[0]}`} <b style={{ color: COLORS[0] }}>{mode === 'given' ? num(sum.a / sum.runs, 2) : num(sum.a / Math.max(1, sum.a + sum.b), 3)}</b>
              {mode === 'given' ? ' on average' : ''}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
