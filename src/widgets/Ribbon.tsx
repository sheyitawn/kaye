import { useMemo, useState } from 'react'
import { ribbonAt, ribbonSolved, type RibbonSetup } from '../engine/evidence'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, withUnit, type Slider } from './Sliders'

export type RibbonParams = Omit<RibbonSetup, 'sliders'> & { sliders?: Slider[]; x: string; y: string; unit?: string; range: [number, number]; /** Along which the places lie. */ along?: string }

/** A belief about a whole line. Measure somewhere: the band pinches there, and stays wide where you never looked. */
export function Ribbon({ params }: { params: RibbonParams }) {
  const { from, to, snap, most, unit = '' } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [at, setAt] = useState<number[]>(params.at ?? [])
  const [spot, setSpot] = useState(from + Math.round((to - from) / 2 / snap) * snap)
  const [truth, setTruth] = useState(false)
  const s = useMemo(() => ribbonAt(params, at, set), [at, set])
  const edge = (k: number) => s.mid.map((p, i): Pt => [p[0], p[1] + k * s.sd[i]])
  const here = s.mid.reduce((b, p, i) => (Math.abs(p[0] - spot) < Math.abs(s.mid[b][0] - spot) ? i : b), 0)
  return (
    <div className="plot">
      <Graph x={[from, to]} y={params.range} h={224} xLabel={params.x} yLabel={params.y} label={`${at.length} places measured. The band reaches at most ${num(s.band, 2)} to each side.`} handle={{ name: 'The place to measure', at: s.mid[here], color: 'var(--plot-3)', snap, move: setSpot }}>
        {(f) => (
          <>
            <path d={`${f.path(edge(2))}${f.path(edge(-2).reverse()).replace('M', 'L')}Z`} fill="var(--plot-1)" fillOpacity={0.2} />
            <path d={f.path(s.mid)} fill="none" stroke="var(--plot-1)" strokeWidth={2.6} />
            {truth && <path d={f.path(s.truth)} fill="none" stroke="var(--plot-3)" strokeWidth={2} strokeDasharray="6 4" />}
            {at.map((x, i) => <circle key={i} cx={f.x(x)} cy={f.y(s.ys[i])} r={4.5} fill="var(--plot-2)" stroke="var(--surface)" strokeWidth={1.5} />)}
          </>
        )}
      </Graph>
      <div className="row center" style={{ gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
        <button type="button" className="btn small" disabled={at.length >= most} onClick={() => setAt([...at, spot])}>Measure at {withUnit(num(spot, snap < 1 ? 1 : 0), params.along)}</button>
        <button type="button" className="btn small ghost" onClick={() => setTruth(!truth)}>{truth ? 'Hide the truth' : 'Show the truth'}</button>
        <button type="button" className="btn small ghost" disabled={at.length === (params.at ?? []).length} onClick={() => setAt(params.at ?? [])}>Start again</button>
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={ribbonSolved(params, at, set)} />
        <div>
          <span>measured <b>{at.length} of {most}</b></span>
          <span>widest: <b>±{withUnit(num(s.band, 2), unit)}</b></span>
          <span>here <b>{num(s.mid[here][1], 2)} ± {withUnit(num(2 * s.sd[here], 2), unit)}</b></span>
          {truth && <span>truth inside the band <b>{num(100 * s.hits, 0)}%</b></span>}
        </div>
      </div>
    </div>
  )
}
