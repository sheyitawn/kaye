import { useMemo, useState } from 'react'
import { ghostAt, ghostSolved, type GhostSetup } from '../engine/steerPics'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type GhostParams = Omit<GhostSetup, 'sliders'> & { sliders: Slider[]; read: ('settle' | 'shake' | 'miss' | 'found' | 'end' | 'gains' | 'work')[] }
const [ON, TWO, DOT] = ['var(--plot-1)', 'var(--plot-2)', 'var(--ink-3)']

/** A boat, and its copy in the computer that listens to the receiver. */
export function Ghost({ params }: { params: GhostParams }) {
  const { panels, read } = params
  const [set, setSet] = useState(() => startValues(params.sliders))
  const [seed, setSeed] = useState(params.seed)
  const g = useMemo(() => ghostAt(params, set, seed), [params, set, seed])
  const [t, bar] = useFilm(params.T, Math.max(1, params.T / 10), 0)
  const now = g.run[Math.min(g.run.length - 1, Math.round((t / params.T) * (g.run.length - 1)))]
  const T: [number, number] = [0, params.T], thin = Math.max(1, Math.round(g.run.length / 300))
  const line = (f: (q: (typeof g.run)[0]) => number) => g.run.filter((_, i) => i % thin === 0).map((q): Pt => [q.t, f(q)])
  const range = (fs: ((q: (typeof g.run)[0]) => number)[], least: number): [number, number] => { const v = g.run.flatMap((q) => fs.map((f) => f(q))), lo = Math.min(...v, 0), hi = Math.max(...v, least); return [lo - (hi - lo) * 0.05, hi + (hi - lo) * 0.05] }
  const [lo, hi] = range([(q) => q.p, (q) => q.ep], 5), sx = (v: number) => 24 + ((v - lo) / (hi - lo)) * 292
  const cap = (v: number, m: number) => Math.max(-m, Math.min(m, v))
  const says = {
    settle: ['copy is right after', Number.isFinite(g.settle) ? `${num(g.settle, 1)} s` : '–'], shake: ['speed off by', `${num(g.shake * 100, 1)} cm/s`], miss: ['copy off by', `${num(g.miss, 2)} m`],
    found: ['push it found', `${num(g.found, 1)} N`], end: ['boat ends at', `${num(g.end, 1)} m`], gains: ['gains', g.L.map((l) => num(l, 2)).join(', ')], work: ['order shakes by', `${num(g.work, 1)} N`],
  }
  const noise = g.r > 0
  return (
    <div className="plot">
      <svg viewBox="0 0 340 74" role="img" aria-label={`Boat at ${num(now.p, 1)} metres, copy at ${num(now.ep, 1)} metres`}>
        <rect x={6} y={6} width={328} height={62} rx={8} fill="var(--plot-2)" fillOpacity={0.12} />
        <path d={`M${sx(now.p) - 15},18h21l9,7l-9,7h-21Z`} fill={ON} />
        <path d={`M${sx(now.ep) - 15},44h21l9,7l-9,7h-21Z`} fill="none" stroke={TWO} strokeWidth={2} strokeDasharray="4 3" />
        {noise && <circle cx={sx(now.z)} cy={38} r={3} fill={DOT} />}
      </svg>
      {bar}
      {panels.includes('place') && (
        <Graph x={T} y={[lo, hi]} h={136} yLabel="place, m" xLabel="s" label="Place of the boat and of the copy">
          {(f) => (<g fill="none">{noise && g.run.filter((_, i) => i % Math.max(4, thin * 2) === 0).map((q) => <circle key={q.t} cx={f.x(q.t)} cy={f.y(q.z)} r={1.6} fill={DOT} />)}{g.steer > 0.5 && <path d={f.path([[0, g.wish], [params.T, g.wish]])} stroke="var(--ink-3)" strokeDasharray="5 4" />}<path d={f.path(line((q) => q.p))} stroke={ON} strokeWidth={2.4} /><path d={f.path(line((q) => q.ep))} stroke={TWO} strokeWidth={2.2} strokeDasharray="6 4" /></g>)}
        </Graph>
      )}
      {panels.includes('speed') && (
        <Graph x={T} y={range([(q) => q.v, (q) => cap(q.ev, 3)], 1)} h={136} yLabel="speed, m/s" xLabel="s" label="Speed of the boat and of the copy">
          {(f) => (<g fill="none"><path d={f.path(line((q) => q.v))} stroke={ON} strokeWidth={2.4} /><path d={f.path(line((q) => q.ev))} stroke={TWO} strokeWidth={2} strokeDasharray="6 4" /></g>)}
        </Graph>
      )}
      {panels.includes('error') && (
        <Graph x={T} y={range([(q) => cap(q.ep - q.p, 6)], 0.5)} h={136} yLabel="copy minus boat, m" xLabel="s" label="Error of the copy">
          {(f) => <path d={f.path(line((q) => q.ep - q.p))} fill="none" stroke={TWO} strokeWidth={2.2} />}
        </Graph>
      )}
      {panels.includes('push') && (
        <Graph x={T} y={range([(q) => cap(q.ed, 60), () => g.d], 5)} h={126} yLabel="push, N" xLabel="s" label="The push the copy believes in">
          {(f) => (<g fill="none"><path d={f.path([[0, g.d], [params.T, g.d]])} stroke={ON} strokeWidth={2} /><path d={f.path(line((q) => q.ed))} stroke={TWO} strokeWidth={2.2} strokeDasharray="6 4" /></g>)}
        </Graph>
      )}
      {panels.includes('order') && (
        <Graph x={T} y={range([(q) => cap(q.u, 400)], 10)} h={126} yLabel="order, N" xLabel="s" label="The order to the motor">
          {(f) => <path d={f.path(line((q) => q.u))} fill="none" stroke="var(--plot-3)" strokeWidth={1.8} />}
        </Graph>
      )}
      <div className="plot-legend">
        <span><i style={{ background: ON }} />the boat</span>
        <span><i style={{ background: TWO }} />the copy (dashed)</span>
        {noise && <span><i style={{ background: DOT, borderRadius: 9, width: 7, height: 7 }} />receiver</span>}
      </div>
      <Sliders sliders={params.sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={ghostSolved(params, set, seed)} />
        <div>{read.map((r) => <span key={r}>{says[r][0]} <b>{says[r][1]}</b></span>)}</div>
      </div>
      {noise && <button type="button" className="btn small ghost" onClick={() => setSeed(seed + 1)}>Other noise</button>}
    </div>
  )
}
