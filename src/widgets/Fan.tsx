import { useMemo, useState } from 'react'
import { fanAt, fanSolved, type FanSetup } from '../engine/bends'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type FanParams = Omit<FanSetup, 'sliders'> & { sliders?: Slider[]; /** The picture: from and to, ahead and to the left. As wide as high. */ x: [number, number]; y: [number, number]; show: ('ruler' | 'bent')[]; /** A second picture: the miss as one small motion, turn against sideways. */ flat?: [number, number] }
const [ON, TWO, BEND] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']

/** Many trips with the same plan. Where they end is a banana, and there are two ways to put a line around it. */
export function Fan({ params }: { params: FanParams }) {
  const { x, y, show, flat } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const f = useMemo(() => fanAt(params, set), [params, set])
  const e = f.axes
  return (
    <div className="plot">
      <Graph x={x} y={y} square label={`Straight rule: ${num(f.ruler, 0)} percent inside`} xLabel="metres">
        {(g) => {
          const k = g.x(1) - g.x(0), at: Pt = [f.mid[0], f.mid[1]]
          return (
            <g>
              {f.pts.map((p, i) => <circle key={i} cx={g.x(p[0])} cy={g.y(p[1])} r={2} fill={ON} fillOpacity={0.55} />)}
              <path d={g.path(f.path)} stroke="var(--ink)" strokeWidth={1.6} strokeDasharray="5 4" fill="none" />
              {show.includes('ruler') && <ellipse cx={g.x(at[0])} cy={g.y(at[1])} rx={2.146 * e.long * k} ry={Math.max(1.5, 2.146 * e.short * k)} transform={`rotate(${-e.turn} ${g.x(at[0])} ${g.y(at[1])})`} fill="none" stroke={TWO} strokeWidth={2.6} />}
              {show.includes('bent') && <path d={`${g.path(f.edge)}Z`} fill="none" stroke={BEND} strokeWidth={2.4} />}
              <path d="M0,-9L6,7L0,3L-6,7Z" transform={`translate(${g.x(0)},${g.y(0)}) rotate(90)`} fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.3} />
              <circle cx={g.x(at[0])} cy={g.y(at[1])} r={4.5} fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.6} />
            </g>
          )
        }}
      </Graph>
      {flat && (
        <Graph x={[-flat[0], flat[0]]} y={[-flat[1], flat[1]]} h={170} xLabel="turn, degrees" yLabel="metres" label="The same trips, each as one small motion">
          {(g) => f.gaps.map((q, i) => <circle key={i} cx={g.x((q[2] * 180) / Math.PI)} cy={g.y(q[1])} r={2} fill={ON} fillOpacity={0.55} />)}
        </Graph>
      )}
      <div className="plot-legend">
        <span><i style={{ background: ON }} />where the trips end{flat ? '; below: the same as one small motion' : ''}</span>
        {show.includes('ruler') && <span><i style={{ background: TWO }} />straight rule</span>}
        {show.includes('bent') && <span><i style={{ background: BEND }} />bell of small motions</span>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={fanSolved(params, set)} />
        <div>
          {show.includes('ruler') && <span>in the ellipse <b>{num(f.ruler, 0)}%</b></span>}
          {show.includes('bent') && <span>in the bell of small motions <b>{num(f.bent, 0)}%</b></span>}
          <span>both should hold 90%</span>
          <span>spread sideways <b>{num(f.across, 2)} m</b></span>
        </div>
      </div>
    </div>
  )
}
