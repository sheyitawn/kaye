import { useMemo, useState } from 'react'
import { laneAt, laneSolved, type LaneSetup } from '../engine/steerPics'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type LaneParams = Omit<LaneSetup, 'sliders'> & { sliders: Slider[]; read: ('most' | 'jump' | 'top')[] }
const [ON, TWO, WILD] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']

/** A path planned beforehand, and the order that follows from it. */
export function Lane({ params }: { params: LaneParams }) {
  const side = params.mode === 'side'
  const [set, setSet] = useState(() => startValues(params.sliders))
  const l = useMemo(() => laneAt(params, set), [params, set])
  const [t, bar] = useFilm(l.T, Math.max(1, l.T / 6), 0)
  const now = l.run[Math.min(l.run.length - 1, Math.round((t / l.T) * (l.run.length - 1)))]
  const far = Math.max(l.run.at(-1)!.x, 1), k = 300 / far, high = side ? Math.max(70, l.go * k + 44) : 46
  const [X, Y] = [(v: number) => 20 + v * k, (v: number) => high - 20 - v * k]
  const most = Math.max(params.limit, l.most) * 1.12, unit = side ? '°/s' : 'N'
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${high}`} role="img" aria-label="The path from above">
        <rect x={4} y={4} width={332} height={high - 8} rx={8} fill={TWO} fillOpacity={0.12} />
        <path d={l.run.map((q, i) => `${i ? 'L' : 'M'}${X(q.x).toFixed(1)},${Y(q.y).toFixed(1)}`).join('')} fill="none" stroke={ON} strokeWidth={1.8} strokeDasharray="5 4" />
        <path d="M-12,-6H5L13,0L5,6H-12Z" fill={ON} transform={`translate(${X(now.x)} ${Y(now.y)}) rotate(${-now.turn})`} />
      </svg>
      {bar}
      <Graph x={[0, l.T]} y={[-most, most]} h={150} yLabel={side ? 'turn rate, °/s' : 'thrust, N'} xLabel="s" label="The order that follows from the path">
        {(g) => (
          <g fill="none">
            {[1, -1].map((s) => <path key={s} d={g.path([[0, s * params.limit], [l.T, s * params.limit]])} stroke={WILD} strokeWidth={1.6} strokeDasharray="5 4" />)}
            <path d={g.path(l.run.map((q): Pt => [q.t, q.order]))} stroke={ON} strokeWidth={2.4} />
            <path d={g.path([[t, -most], [t, most]])} stroke="var(--ink-3)" strokeDasharray="3 3" />
          </g>
        )}
      </Graph>
      <div className="plot-legend"><span><i style={{ background: ON }} />order from the plan</span><span><i style={{ background: WILD }} />limit</span></div>
      <Sliders sliders={params.sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={laneSolved(params, set)} />
        <div>
          {params.read.includes('most') && <span>largest order <b>{num(l.most, 1)} {unit}</b></span>}
          {params.read.includes('jump') && <span>jump at the start <b>{num(l.jump, 1)} {unit}</b></span>}
          {params.read.includes('top') && <span>{side ? 'turns up to' : 'fastest'} <b>{num(l.top, side ? 0 : 2)}{side ? '°' : ' m/s'}</b></span>}
        </div>
      </div>
    </div>
  )
}
