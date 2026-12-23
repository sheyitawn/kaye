import { useMemo, useState } from 'react'
import { askAt, askSolved, type AskSetup } from '../engine/bends'
import { axesOf, type Sym } from '../engine/evidence'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type AskParams = Omit<AskSetup, 'sliders'> & { sliders?: Slider[]; /** The first picture: both numbers going in. */ x: [number, number]; y: [number, number]; /** The second one: what comes out. As wide as high if it’s a place. */ X: [number, number]; Y: [number, number]; names: [string, string, string, string]; show?: ('ruler' | 'points')[] }
const [ON, TWO, ASK] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']
/** Two spreads around m, as a closed line: the axes of a graph may have different scales. */
const oval = (m: Pt, P: Sym): Pt[] => { const e = axesOf(P), c = Math.cos((e.turn * Math.PI) / 180), s = Math.sin((e.turn * Math.PI) / 180); return Array.from({ length: 61 }, (_, i): Pt => { const [a, b] = [2 * e.long * Math.cos((i * Math.PI) / 30), 2 * e.short * Math.sin((i * Math.PI) / 30)]; return [m[0] + a * c - b * s, m[1] + a * s + b * c] }) }

/** Two uncertain numbers go through a bent rule. Five chosen points go along, and their results say how it came out. */
export function Ask({ params }: { params: AskParams }) {
  const { x, y, X, Y, names, show = ['ruler', 'points'] } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const a = useMemo(() => askAt(params, set), [params, set])
  const place = params.rule === 'polar', unit = place ? ' m' : ''
  return (
    <div className="plot">
      <Graph x={x} y={y} h={170} square={!place} xLabel={names[0]} yLabel={names[1]} label="What goes in">
        {(g) => (
          <g>
            {a.cloud.map((q, i) => <circle key={i} cx={g.x(q[0])} cy={g.y(q[1])} r={1.8} fill="var(--ink-3)" fillOpacity={0.5} />)}
            <path d={g.path(oval(params.at, a.P))} fill="none" stroke="var(--ink-3)" strokeWidth={1.6} />
            {show.includes('points') && a.xs.map((q, i) => <rect key={i} x={g.x(q[0]) - 4.5} y={g.y(q[1]) - 4.5} width={9} height={9} fill={ASK} stroke="var(--surface)" strokeWidth={1.5} />)}
          </g>
        )}
      </Graph>
      <Graph x={X} y={Y} h={200} square={place} xLabel={names[2]} yLabel={names[3]} label="What comes out">
        {(g) => (
          <g fill="none">
            {a.out.map((q, i) => <circle key={i} cx={g.x(q[0])} cy={g.y(q[1])} r={1.9} fill={ON} fillOpacity={0.55} />)}
            {show.includes('ruler') && <><path d={g.path(oval(a.ruler.m, a.ruler.P))} stroke={TWO} strokeWidth={2.2} strokeDasharray="6 4" /><circle cx={g.x(a.ruler.m[0])} cy={g.y(a.ruler.m[1])} r={4} fill={TWO} /></>}
            {show.includes('points') && <><path d={g.path(oval(a.points.m, a.points.P))} stroke={ASK} strokeWidth={2.2} />{a.ys.map((q, i) => <rect key={i} x={g.x(q[0]) - 4} y={g.y(q[1]) - 4} width={8} height={8} fill={ASK} stroke="var(--surface)" strokeWidth={1.4} />)}</>}
            <path d={`M${g.x(a.real.m[0]) - 6},${g.y(a.real.m[1])}h12m-6,-6v12`} stroke="var(--ink)" strokeWidth={2.4} />
          </g>
        )}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: ON, borderRadius: 9, width: 8, height: 8 }} />really comes out, + its average</span>
        {show.includes('ruler') && <span><i style={{ background: TWO }} />ruler, two spreads</span>}
        {show.includes('points') && <span><i style={{ background: ASK, width: 8, height: 8 }} />asked points, two spreads</span>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={askSolved(params, set)} />
        <div>
          {show.includes('ruler') && <span>ruler’s centre is off by <b>{num(a.missRuler, 2)}{unit}</b>, holds <b>{num(a.inRuler, 0)}%</b></span>}
          {show.includes('points') && <span>points’ centre is off by <b>{num(a.missPoints, 2)}{unit}</b>, hold <b>{num(a.inPoints, 0)}%</b></span>}
          <span>a true bell: 86%</span>
        </div>
      </div>
    </div>
  )
}
