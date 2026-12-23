import { useMemo, useState } from 'react'
import { voyage, voyageSolved, type VoyageSetup } from '../engine/heading'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type VoyageParams = Omit<VoyageSetup, 'sliders'> & { sliders?: Slider[]; /** The chart: east from and to, north from and to. As wide as high. */ x: [number, number]; y: [number, number]; panel?: 'heading' | 'error'; top?: number; read: ('error' | 'head' | 'worst' | 'gap' | 'bias')[] }
const [ON, DOT] = ['var(--plot-1)', 'var(--ink-3)']

/** The boat’s own filter on a chart: satellites, compass and gyro together. */
export function Voyage({ params }: { params: VoyageParams }) {
  const { x, y, panel, top = 10, read, gap } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [seed, setSeed] = useState(params.seed)
  const v = useMemo(() => voyage(params, set, seed), [params, set, seed])
  const list = panel === 'error' ? v.off : v.head
  const say = { error: ['place is off by', `${num(v.error, 2)} m`], head: ['heading is off by', `${num(v.headerr, 1)}°`], worst: ['place at worst', `${num(v.worst, 1)} m`], gap: ['worst in the gap', `${num(v.gap, 1)} m`], bias: ['gyro bias found', `${num(v.bias, 2)} °/s`] } as const
  return (
    <div className="plot">
      <Graph x={x} y={y} square label={`The place is off by ${num(v.error, 1)} metres`} xLabel="east, metres" yLabel="north, metres">
        {(g) => (
          <g fill="none" strokeLinejoin="round">
            {v.fixes.map((q, i) => <circle key={i} cx={g.x(q[0])} cy={g.y(q[1])} r={1.9} fill={DOT} />)}
            {gap && <path d={g.path(v.truth.filter((_, i) => v.t[i] > gap[0] && v.t[i] <= gap[1]))} stroke="var(--line)" strokeWidth={14} strokeLinecap="round" />}
            <path d={g.path([[0, 0], ...v.truth])} stroke="var(--ink)" strokeWidth={1.6} strokeDasharray="5 4" />
            <path d={g.path(v.est)} stroke={ON} strokeWidth={2.4} />
          </g>
        )}
      </Graph>
      {panel && (
        <Graph x={[0, v.t.at(-1)!]} y={panel === 'error' ? [0, top] : [-top, top]} h={130} xLabel="s" yLabel={panel === 'error' ? 'place off by, metres' : 'heading off by, degrees'} label={panel === 'error' ? 'Error of the place' : 'Error of the heading'}>
          {(g) => (
            <g fill="none">
              {gap && <rect x={g.x(gap[0])} y={0} width={g.x(gap[1]) - g.x(gap[0])} height={140} fill="var(--line)" fillOpacity={0.6} />}
              {panel === 'error' && <path d={`${g.path(v.sd.map((s, i): Pt => [v.t[i], 2 * s]))}L${g.x(v.t.at(-1)!)},${g.y(0)}L${g.x(v.t[0])},${g.y(0)}Z`} fill={ON} fillOpacity={0.16} />}
              <path d={g.path(list.map((e, i): Pt => [v.t[i], e]))} stroke={ON} strokeWidth={2.2} />
            </g>
          )}
        </Graph>
      )}
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink)' }} />true path (dashed)</span>
        <span><i style={{ background: DOT, borderRadius: 9, width: 7, height: 7 }} />satellite fixes</span>
        <span><i style={{ background: ON }} />filter</span>
        {gap && <span><i style={{ background: 'var(--line)' }} />no satellites</span>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={voyageSolved(params, set, seed)} />
        <div>{read.map((r) => <span key={r}>{say[r][0]} <b>{say[r][1]}</b></span>)}</div>
      </div>
      <button type="button" className="btn small ghost" onClick={() => setSeed(seed + 1)}>Other noise</button>
    </div>
  )
}
