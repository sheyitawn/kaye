import { useMemo, useState } from 'react'
import { arrivalsSolved, arrive, gapsAfter, turnUp, type ArrivalsSetup } from '../engine/curves'
import { pmf } from '../engine/numbers'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph, trace } from './Graph'
import { num } from './Sliders'

export type ArrivalsParams = ArrivalsSetup & {
  /** One arrival: "bus". And several: "buses". */
  names: [string, string]
  /** The unit of time, one and several: "hour", "hours". */
  time: [string, string]
}

const [ON, DOT, THIRD] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']
const W = 340
const [L, R] = [10, 330]
const BOXES = 10

/** Arrivals on a line of time. Count them box by box, measure the gaps, or turn up at a random moment and wait. */
export function Arrivals({ params }: { params: ArrivalsParams }) {
  const { rate, show, names, time } = params
  const waiting = show === 'wait'
  // Counting needs boxes of one unit; otherwise the strip shows about ten arrivals.
  const long = show === 'counts' ? BOXES : 10 / rate
  const [table, setTable] = useState(!!params.timetable)
  const [strip, setStrip] = useState(() => arrive(rate, long, Math.random))
  const fresh = { n: 0, counts: Array<number>(30).fill(0), gaps: [] as number[], gap: 0, wait: 0, path: [] as { gap: Pt; wait: Pt }[], you: undefined as undefined | { at: number; from: number; to: number } }
  const [s, setS] = useState(fresh)
  const regular = useMemo(() => Array.from({ length: 11 }, (_, i) => (i + 0.35) / rate).filter((t) => t < long), [rate, long])
  const marks = table ? regular : strip
  const run = (n: number) => {
    const next = { ...s, n: s.n + n, counts: [...s.counts], gaps: [...s.gaps], path: [...s.path] }
    if (waiting) {
      const every = Math.max(1, Math.floor(n / 60))
      for (let i = 1; i <= n; i++) {
        const t = turnUp(rate, table, Math.random)
        next.gap += t.gap
        next.wait += t.wait
        if (i % every === 0) next.path.push({ gap: [s.n + i, next.gap / (s.n + i)], wait: [s.n + i, next.wait / (s.n + i)] })
      }
      if (next.path.length > 400) next.path = next.path.filter((_, i) => i % 2)
      // The strip shows one visit: a fresh line, and you somewhere on it.
      let line = regular
      if (!table) { do line = arrive(rate, long, Math.random); while (line.length < 3); setStrip(line) }
      const at = line[0] + Math.random() * (line[line.length - 1] - line[0])
      const i = line.findIndex((t) => t >= at)
      next.you = { at, from: line[i - 1], to: line[i] }
    } else {
      let last = strip
      for (let i = 0; i < n; i++) {
        last = arrive(rate, long, Math.random)
        if (show === 'counts') for (let k = 0; k < BOXES; k++) next.counts[Math.min(29, last.filter((t) => t >= k && t < k + 1).length)]++
        else next.gaps.push(...gapsAfter(last, rate, long, Math.random))
      }
      setStrip(last)
    }
    setS(next)
  }
  const X = (t: number) => L + (t / long) * (R - L)
  const boxed = s.n * BOXES
  const theory = useMemo(() => pmf('poisson', { mean: rate }, 29), [rate])
  const last = show === 'counts' ? theory.p.findLastIndex((p) => p > 0.002) : 0
  const reach = 5 / rate
  const width = reach / 20
  const heights = Array.from({ length: 20 }, (_, i) => (s.gaps.length ? s.gaps.filter((g) => g >= i * width && g < (i + 1) * width).length / s.gaps.length / width : 0))
  const roof = show === 'counts' ? Math.ceil(Math.max(...theory.p, ...s.counts.map((c) => (boxed ? c / boxed : 0))) * 10.5) / 10 : show === 'gaps' ? Math.max(rate, ...heights) * 1.1 : 3 / rate
  const truth = table ? { gap: 1 / rate, wait: 0.5 / rate } : { gap: 2 / rate, wait: 1 / rate }
  const end = Math.max(20, s.n)
  return (
    <div className="plot">
      {params.timetable && (
        <div className="segmented" style={{ marginBottom: 10 }}>
          {['by timetable', 'at random'].map((name, i) => (
            <button key={name} type="button" aria-pressed={table === !i} onClick={() => { setTable(!i); setS(fresh) }}>
              {name}
            </button>
          ))}
        </div>
      )}
      <svg viewBox={`0 0 ${W} 62`} role="img" aria-label={`${marks.length} ${names[1]} in ${num(long, 0)} ${time[1]}`}>
        {s.you && waiting && <rect x={X(s.you.from)} y={14} width={X(s.you.to) - X(s.you.from)} height={26} fill={THIRD} fillOpacity={0.35} />}
        <path d={`M${L},40H${R}`} stroke="var(--ink-3)" strokeWidth={1.4} />
        {show === 'counts' && Array.from({ length: BOXES + 1 }, (_, i) => <path key={i} d={`M${X(i)},14V44`} stroke="var(--line)" strokeWidth={1.4} />)}
        {marks.map((t, i) => <path key={i} d={`M${X(t)},20V40`} stroke={ON} strokeWidth={2.6} strokeLinecap="round" />)}
        {show === 'counts' &&
          Array.from({ length: BOXES }, (_, i) => (
            <text key={i} x={X(i + 0.5)} y={57} textAnchor="middle" className="svg-text" fontSize={12} fontWeight={800} style={{ fill: 'var(--ink)' }}>
              {strip.filter((t) => t >= i && t < i + 1).length}
            </text>
          ))}
        {s.you && waiting && (
          <g>
            <path d={`M${X(s.you.at)},8V44`} stroke={DOT} strokeWidth={2.6} />
            <text x={Math.max(L + 10, Math.min(R - 10, X(s.you.at)))} y={57} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={800} style={{ fill: DOT }}>
              you
            </text>
          </g>
        )}
        {!(s.you && waiting) && show !== 'counts' && (
          <text x={R} y={57} textAnchor="end" className="svg-text" fontSize={11}>
            {num(long, 0)} {time[1]}
          </text>
        )}
      </svg>
      <Graph whole={show !== 'gaps'} x={show === 'counts' ? [-0.7, last + 0.7] : show === 'gaps' ? [0, reach] : [0, end]} y={[0, roof]} h={176} yLabel={show === 'counts' ? `share of all ${time[1]}` : show === 'gaps' ? `share per ${time[0]}` : `average so far, ${time[1]}`} xLabel={waiting ? 'visits' : undefined} label="What piled up so far">
        {(g) => {
          if (show === 'counts') {
            const slot = g.x(1) - g.x(0)
            return (
              <g>
                {s.counts.slice(0, last + 1).map((c, k) => { const h = boxed ? c / boxed : 0; return <rect key={k} x={g.x(k) - slot * 0.38} y={g.y(h)} width={slot * 0.76} height={g.y(0) - g.y(h)} rx={3} fill={ON} fillOpacity={0.62} /> })}
                {theory.p.slice(0, last + 1).map((p, k) => <circle key={k} cx={g.x(k)} cy={g.y(p)} r={4} fill={DOT} stroke="var(--surface)" strokeWidth={1.2} />)}
              </g>
            )
          }
          if (show === 'gaps')
            return (
              <g>
                {heights.map((h, i) => <rect key={i} x={g.x(i * width) + 0.5} y={g.y(h)} width={g.x(width) - g.x(0) - 1} height={g.y(0) - g.y(h)} fill={ON} fillOpacity={0.62} />)}
                <path d={g.path(trace((t) => rate * Math.exp(-rate * t), 0, reach))} stroke={DOT} strokeWidth={2.2} fill="none" />
              </g>
            )
          return (
            <g fill="none">
              {(['gap', 'wait'] as const).map((k) => (
                <g key={k}>
                  <path d={g.path([[0, truth[k]], [end, truth[k]]])} stroke="var(--ink-3)" strokeWidth={1.3} strokeDasharray="5 4" />
                  <path d={g.path(s.path.map((p) => p[k]))} stroke={k === 'gap' ? THIRD : DOT} strokeWidth={2.4} strokeLinejoin="round" />
                </g>
              ))}
            </g>
          )
        }}
      </Graph>
      <p className="small center muted" style={{ margin: '0 0 8px' }}>
        {show === 'counts' ? `${names[1]} in one ${time[0]}` : show === 'gaps' ? `${time[1]} from one ${names[0]} to the next` : `On average one ${names[0]} every ${num(1 / rate, 0)} ${time[1]}`}
      </p>
      <div className="row center" style={{ gap: 8 }}>
        {[1, 100, 1000].map((n) => (
          <button key={n} type="button" className="btn small" onClick={() => run(n)}>
            {n === 1 ? 'Once' : `${n} times`}
          </button>
        ))}
      </div>
      <div className="plot-legend">
        {(waiting ? [[THIRD, 'the gap you land in'], [DOT, 'your wait']] : [[ON, 'your tries'], [DOT, 'the theory']]).map(([c, name]) => (
          <span key={name}>
            <i style={{ background: c }} />
            {name}
          </span>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={arrivalsSolved(params, s.n, table)} />
        <div>
          <span>
            {waiting ? `${s.n} visits` : show === 'counts' ? `${boxed} ${time[1]}` : `${s.gaps.length} gaps`}
          </span>
          {waiting && s.n > 0 && (
            <>
              <span>
                gap <b style={{ color: THIRD }}>{num(s.gap / s.n, 1)}</b>
              </span>
              <span>
                wait <b style={{ color: DOT }}>{num(s.wait / s.n, 1)}</b>
              </span>
            </>
          )}
          {show === 'gaps' && s.gaps.length > 0 && (
            <span>
              average <b style={{ color: ON }}>{num(s.gaps.reduce((a, b) => a + b, 0) / s.gaps.length, 2)}</b>
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
