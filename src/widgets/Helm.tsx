import { useMemo, useState } from 'react'
import { helm, helmSolved, type HelmSetup } from '../engine/heading'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type HelmParams = Omit<HelmSetup, 'sliders'> & {
  sliders?: Slider[]
  panels: ('heading' | 'error' | 'bias')[]
  /** Largest error and bias in the picture, in degrees and degrees per second. */
  top: number
  most?: number
  /** Also draw the gyro alone, added up. */
  bare?: boolean
  read: ('error' | 'worst' | 'bias' | 'inside' | 'thrown')[]
}
const [ON, TWO, WILD, DOT] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)', 'var(--ink-3)']

/** Heading over time: a gyro carries it, a compass (and two antennas) pull it back. */
export function Helm({ params }: { params: HelmParams }) {
  const { panels, top, most = 1, bare, read, n, dt } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [seed, setSeed] = useState(params.seed)
  const h = useMemo(() => helm(params, set, seed), [params, set, seed])
  const T: [number, number] = [0, n * dt]
  const pts = (l: number[]) => l.map((v, i): Pt => [h.t[i], v])
  // Across north the line jumps from 360 to 0: lift the pen there.
  const pen = (path: (p: Pt[]) => string, l: number[]) => { const out: Pt[][] = [[]]; l.forEach((v, i) => { const a = ((v % 360) + 360) % 360, q = out.at(-1)!; if (q.length && Math.abs(q.at(-1)![1] - a) > 180) out.push([]); out.at(-1)!.push([h.t[i], a]) }); return out.map(path).join('') }
  const band = (path: (p: Pt[]) => string, l: number[], s: number[]) => `${path(l.map((v, i): Pt => [h.t[i], v + 2 * s[i]]))}${path(l.map((v, i): Pt => [h.t[i], v - 2 * s[i]]).reverse()).replace('M', 'L')}Z`
  const anyTwin = h.twin.some((v) => v !== null)
  const say = { error: ['heading is off by', `${num(h.error, 2)}°`], worst: ['at worst', `${num(h.worst, 1)}°`], bias: ['bias it found', `${num(h.b.at(-1)!, 2)} of ${num(h.real.at(-1)!, 2)} °/s`], inside: ['error in the band', `${num(h.inside, 0)}%`], thrown: ['compass readings thrown out', String(h.thrown)] } as const
  return (
    <div className="plot">
      {panels.includes('heading') && (
        <Graph x={T} y={[0, 360]} h={170} yLabel="heading, degrees" xLabel="s" label="Heading over time">
          {(g) => (
            <g fill="none">
              {h.compass.map((v, i) => v !== null && <circle key={i} cx={g.x(h.t[i])} cy={g.y(v)} r={2} fill={DOT} />)}
              <path d={pen(g.path, h.truth)} stroke="var(--ink)" strokeWidth={1.6} strokeDasharray="5 4" />
              <path d={pen(g.path, h.est)} stroke={ON} strokeWidth={2.4} />
            </g>
          )}
        </Graph>
      )}
      {panels.includes('error') && (
        <Graph x={T} y={[-top, top]} h={150} yLabel="error, degrees" xLabel="s" label={`The heading is off by ${num(h.error, 1)} degrees`}>
          {(g) => (
            <g fill="none">
              <path d={band(g.path, h.off.map(() => 0), h.sd)} fill={ON} fillOpacity={0.18} />
              {bare && <path d={g.path(pts(h.bare))} stroke={TWO} strokeWidth={2} strokeDasharray="6 4" />}
              {h.compass.map((v, i) => { if (v === null) return null; const e = v - h.truth[i], q = e - 360 * Math.round(e / 360); return h.out[i] ? <path key={i} d={`M${g.x(h.t[i]) - 3},${g.y(q) - 3}l6,6m0,-6l-6,6`} stroke={WILD} strokeWidth={1.8} /> : <circle key={i} cx={g.x(h.t[i])} cy={g.y(q)} r={1.8} fill={DOT} /> })}
              {h.twin.map((v, i) => { if (v === null) return null; const e = v - h.truth[i], q = e - 360 * Math.round(e / 360); return <rect key={i} x={g.x(h.t[i]) - 2} y={g.y(q) - 2} width={4} height={4} fill={TWO} /> })}
              <path d={g.path(pts(h.off))} stroke={ON} strokeWidth={2.2} />
            </g>
          )}
        </Graph>
      )}
      {panels.includes('bias') && (
        <Graph x={T} y={[-most, most]} h={126} yLabel="gyro bias, °/s" xLabel="s" label="The bias the filter believes in">
          {(g) => (
            <g fill="none">
              <path d={band(g.path, h.b, h.sb)} fill={ON} fillOpacity={0.18} />
              <path d={g.path(pts(h.real))} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="5 4" />
              <path d={g.path(pts(h.b))} stroke={ON} strokeWidth={2.2} />
            </g>
          )}
        </Graph>
      )}
      <div className="plot-legend">
        <span><i style={{ background: ON }} />filter</span>
        {h.compass.some((v) => v !== null) && <span><i style={{ background: DOT, borderRadius: 9, width: 7, height: 7 }} />compass</span>}
        {anyTwin && <span><i style={{ background: TWO, width: 7, height: 7 }} />two antennas</span>}
        {bare && <span><i style={{ background: TWO }} />gyro alone (dashed)</span>}
        {(panels.includes('heading') || panels.includes('bias')) && <span><i style={{ background: 'var(--ink)' }} />truth (dashed)</span>}
        {h.thrown > 0 && <span><b style={{ color: WILD }}>×</b> thrown out</span>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={helmSolved(params, set, seed)} />
        <div>{read.map((r) => <span key={r}>{say[r][0]} <b>{say[r][1]}</b></span>)}</div>
      </div>
      <button type="button" className="btn small ghost" onClick={() => setSeed(seed + 1)}>Other noise</button>
    </div>
  )
}
