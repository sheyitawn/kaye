import { useState } from 'react'
import { DRAWS, settleSolved, type SettleSetup, type SettleView } from '../engine/longrun'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num } from './Sliders'

export type SettleParams = SettleSetup & {
  /** What one step is: "toss". */
  step: [string, string]
  /** Names of the two views: ["share of heads", "lead of heads"]. */
  names: Partial<Record<SettleView, string>>
}
const COLORS = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)', 'var(--ink-3)', 'var(--plot-1)', 'var(--plot-2)']
interface Run { sum: number; path: Pt[] }

/** Several people do the same thing again and again. Their averages meet; what they are ahead or behind does not. */
export function Settle({ params }: { params: SettleParams }) {
  const runs = params.runs ?? 6
  const d = DRAWS[params.kind]
  const fresh = () => ({ n: 0, all: Array.from({ length: runs }, (): Run => ({ sum: 0, path: [] })) })
  const [s, setS] = useState(fresh)
  const [view, setView] = useState<SettleView>(params.views[0])
  const [seen, setSeen] = useState<SettleView[]>([params.views[0]])
  const go = (more: number) => {
    // Keep every 1st, 2nd, 4th, 8th … point: thinning the old ones again never empties the line.
    const every = 2 ** Math.max(0, Math.ceil(Math.log2((s.n + more) / 320)))
    setS({
      n: s.n + more,
      all: s.all.map((run) => {
        let { sum } = run
        const path = run.path.filter((p) => p[0] % every === 0 || p[0] <= 5)
        for (let i = 1; i <= more; i++) { sum += d.one(Math.random); const n = s.n + i; if (n % every === 0 || i === more || n <= 5) path.push([n, sum]) }
        return { sum, path }
      }),
    })
  }
  const end = Math.max(20, s.n)
  const known = Number.isFinite(d.mean)
  const value = ([n, sum]: Pt) => (view === 'share' ? sum / n : sum - n * d.mean)
  // How far the leads spread. At least a bit of room at the start.
  const room = view === 'lead' ? Math.max(3, 1.15 * Math.max(3.2 * (d.sd || 1) * Math.sqrt(end) * 0.8, ...s.all.flatMap((r) => r.path.map((p) => Math.abs(value(p)))))) : 0
  const y: [number, number] = view === 'share' ? params.y : [-room, room]
  const funnel = (side: number) => Array.from({ length: 100 }, (_, i): Pt => { const n = Math.max(1, (end * (i + 1)) / 100); return [n, view === 'share' ? d.mean + (side * 2 * d.sd) / Math.sqrt(n) : side * 2 * d.sd * Math.sqrt(n)] })
  const last = s.all.map((r) => (s.n ? value([s.n, r.sum]) : NaN))
  const digits = view === 'share' ? 3 : Number.isInteger(d.mean * 2) ? 1 : 0
  return (
    <div className="plot">
      {params.views.length > 1 && (
        <div className="segmented" role="group" style={{ marginBottom: 8 }}>
          {params.views.map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => { setView(v); setSeen(seen.includes(v) ? seen : [...seen, v]) }}>
              {params.names[v]}
            </button>
          ))}
        </div>
      )}
      <Graph x={[0, end]} y={y} h={212} whole xLabel={params.step[1]} yLabel={params.names[view]} label={`${params.names[view]} of ${runs} runs after ${s.n} ${params.step[1]}`}>
        {(g) => (
          <g fill="none" strokeLinejoin="round">
            {known && <path d={g.path([[0, view === 'share' ? d.mean : 0], [end, view === 'share' ? d.mean : 0]])} stroke="var(--ink)" strokeWidth={1.4} strokeDasharray="5 4" />}
            {params.funnel && known && [-1, 1].map((side) => <path key={side} d={g.path(funnel(side))} stroke="var(--ink-3)" strokeWidth={1.4} strokeDasharray="2 4" />)}
            {s.all.map((r, i) => (
              <path key={i} d={g.path(r.path.map((p): Pt => [p[0], value(p)]))} stroke={COLORS[i % 6]} strokeWidth={1.8} strokeOpacity={i > 2 ? 0.55 : 0.95} />
            ))}
          </g>
        )}
      </Graph>
      <div className="row center" style={{ gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
        {[10, 100, 1000].map((n) => (
          <button key={n} type="button" className="btn small" onClick={() => go(n)}>
            {n} {params.step[1]}
          </button>
        ))}
        <button type="button" className="btn small ghost" onClick={() => setS(fresh())} disabled={!s.n}>
          Start again
        </button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={settleSolved(params, s.n, seen)} />
        <div>
          <span>
            {params.step[1]} <b>{s.n}</b>
          </span>
          {s.n > 0 && (
            <span>
              {runs} runs: from <b>{num(Math.min(...last), digits)}</b> to <b>{num(Math.max(...last), digits)}</b>
            </span>
          )}
        </div>
        {params.funnel && known && s.n > 0 && (
          <div>
            <span>
              usual distance {view === 'share' ? 'from the truth' : 'from 0'} <b>{num(view === 'share' ? d.sd / Math.sqrt(s.n) : d.sd * Math.sqrt(s.n), view === 'share' ? 3 : 1)}</b>
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
