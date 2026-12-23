import { useMemo, useState } from 'react'
import type { Pt } from '../engine/plotModels'
import { roam, TARGETS, traceSolved, worth, type TraceSetup } from '../engine/wander'
import { Goal } from './Goal'
import { Graph, trace } from './Graph'
import { num } from './Sliders'

export type TraceParams = TraceSetup & { what: string }
const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']
const BOXES = 32

/** The same wandering on a line, with steps as wide as you like. Above: where it is, step by step. Below: how often it was where. */
export function Trace({ params }: { params: TraceParams }) {
  const { widths, range, target } = params
  const [width, setWidth] = useState(params.width)
  const [s, setS] = useState({ path: [] as number[], taken: 0 })
  const n = s.path.length
  const go = (k: number) => { const got = roam(target, n ? s.path[n - 1] : params.first, width, k, Math.random); setS({ path: [...s.path, ...got.path].slice(-20000), taken: s.taken + got.taken }) }
  const good = useMemo(() => (n >= 100 ? worth(s.path.slice(-5000)) * (n / Math.min(n, 5000)) : 0), [s.path, n])
  const box = (range[1] - range[0]) / BOXES
  const count = useMemo(() => { const c = Array<number>(BOXES).fill(0); for (const x of s.path) { const i = Math.floor((x - range[0]) / box); if (i >= 0 && i < BOXES) c[i]++ } return c }, [s.path, range, box])
  const f = TARGETS[target]
  const high = Math.max(...trace(f, range[0], range[1], 200).map((p) => p[1]))
  const top = Math.max(high * 1.15, ...(n ? count.map((c) => c / n / box) : [0]).map((v) => Math.min(v, high * 2)))
  const tail = s.path.slice(-600)
  return (
    <div className="plot">
      <div className="small muted" style={{ marginBottom: 4 }}>Usual width of a step</div>
      <div className="segmented" role="group" style={{ marginBottom: 8 }}>
        {widths.map((w) => (
          <button key={w} type="button" aria-pressed={w === width} onClick={() => { setWidth(w); setS({ path: [], taken: 0 }) }}>
            {w}
          </button>
        ))}
      </div>
      <Graph whole x={[Math.max(0, n - 600), Math.max(100, n)]} y={range} h={150} xLabel="steps" yLabel={params.what} label={`Where the walker was in the last ${tail.length} steps`}>
        {(g) => <path d={g.path(tail.map((v, i): Pt => [n - tail.length + i, v]))} fill="none" stroke={ON} strokeWidth={1.3} strokeLinejoin="round" />}
      </Graph>
      <Graph x={range} y={[0, top]} h={130} xLabel={params.what} yLabel="how often" label="How often it was where, and how often it should be">
        {(g) => (
          <g>
            {n > 0 && count.map((c, i) => <path key={i} d={`M${g.x(range[0] + i * box) + 0.5},${g.y(0)}V${g.y(c / n / box)}H${g.x(range[0] + (i + 1) * box) - 0.5}V${g.y(0)}Z`} fill={ON} fillOpacity={0.55} />)}
            <path d={g.path(trace(f, range[0], range[1], 200))} fill="none" stroke={DOT} strokeWidth={2.4} />
          </g>
        )}
      </Graph>
      <div className="row center" style={{ gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
        {[100, 1000].map((k) => (
          <button key={k} type="button" className="btn small" onClick={() => go(k)}>
            {k} steps
          </button>
        ))}
        <button type="button" className="btn small ghost" onClick={() => setS({ path: [], taken: 0 })} disabled={!n}>
          Start again
        </button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={traceSolved(params, width, n, s.taken)} />
        <div>
          <span>
            steps <b>{n}</b>
          </span>
          {n > 0 && (
            <span>
              accepted <b>{num((100 * s.taken) / n, 0)}%</b>
            </span>
          )}
          {good > 0 && (
            <span>
              worth about <b style={{ color: ON }}>{num(good, 0)}</b> independent values
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
