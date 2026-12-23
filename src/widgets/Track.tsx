import { useState } from 'react'
import { track, trackSolved, type TrackSetup } from '../engine/filters'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, withUnit, type Slider } from './Sliders'

type Read = 'error' | 'raw' | 'lag' | 'over' | 'inside' | 'gain' | 'spread'
export type TrackParams = Omit<TrackSetup, 'sliders'> & {
  sliders?: Slider[]
  /** What one reading stands for, and the unit of what is read: ["second", "m"]. */
  names: [string, string]
  y: [number, number]
  /** Two spreads of doubt around the filter's line. */
  band?: boolean
  panel?: 'gain' | 'doubt' | 'surprise'
  read: Read[]
}
const [ON, DOT, BAND] = ['var(--plot-1)', 'var(--ink-3)', 'var(--plot-1)']
const PANEL = { gain: 'gain', doubt: 'variance', surprise: 'surprise' }

/** Something moves, a sensor reads it badly, a filter follows. Sliders turn the filter's knobs. */
export function Track({ params }: { params: TrackParams }) {
  const { names, y, band, panel, read } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [seed, setSeed] = useState(params.seed)
  const t = track(params, set, seed)
  const at = (l: number[]) => l.map((v, k): Pt => [k + 1, v])
  const from = params.from ?? 1
  const unit = names[1]
  const say: Record<Read, [string, string]> = {
    error: ['filter is off by', withUnit(num(t.error, 2), unit)],
    raw: ['readings are off by', withUnit(num(t.raw, 2), unit)],
    lag: ['behind at the end', withUnit(num(t.lag, 1), unit)],
    over: ['swings past by', withUnit(num(t.over, 1), unit)],
    inside: ['surprises in the band', `${num(t.inside, 0)}%`],
    gain: ['gain at the end', num(t.gain.at(-1)!, 2)],
    spread: ['spread it claims', withUnit(num(Math.sqrt(t.P.at(-1)!), 2), unit)],
  }
  const second = panel === 'gain' ? t.gain : panel === 'doubt' ? t.P : t.surprise
  const room = panel === 'surprise' ? 1.1 * Math.max(...t.surprise.slice(from - 1).map(Math.abs), ...t.S.slice(from - 1).map((s) => 2 * Math.sqrt(s))) : 0
  return (
    <div className="plot">
      <Graph x={[0, params.n]} y={y} h={210} whole xLabel={names[0]} yLabel={unit} label={`The filter is off by ${num(t.error, 2)} ${unit}, the readings by ${num(t.raw, 2)}`}>
        {(g) => (
          <g fill="none" strokeLinejoin="round">
            {band && <path d={`${g.path(t.x.map((v, k): Pt => [k + 1, v + 2 * Math.sqrt(t.P[k])]))}${g.path(t.x.map((v, k): Pt => [k + 1, v - 2 * Math.sqrt(t.P[k])]).reverse()).replace('M', 'L')}Z`} fill={BAND} fillOpacity={0.18} />}
            {t.z.map((v, k) => <circle key={k} cx={g.x(k + 1)} cy={g.y(v)} r={2.4} fill={DOT} />)}
            <path d={g.path([[0, params.set.start ?? 0], ...at(t.truth)])} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="5 4" />
            <path d={g.path([[0, set.x0 ?? params.set.x0 ?? params.set.start ?? 0], ...at(t.x)])} stroke={ON} strokeWidth={2.4} />
          </g>
        )}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: DOT, borderRadius: 9, width: 7, height: 7 }} />readings</span>
        <span><i style={{ background: ON }} />filter</span>
        <span><i style={{ background: 'var(--ink)' }} />truth (dashed)</span>
      </div>
      {panel && (
        <Graph x={[0, params.n]} y={panel === 'gain' ? [0, 1] : panel === 'doubt' ? [0, 1.08 * Math.max(...t.P)] : [-room, room]} h={120} whole yLabel={PANEL[panel]} label={`${PANEL[panel]} at every reading`}>
          {(g) => (
            <g>
              {panel === 'surprise' ? (
                <>
                  <path d={`${g.path(t.S.map((s, k): Pt => [k + 1, 2 * Math.sqrt(s)]))}${g.path(t.S.map((s, k): Pt => [k + 1, -2 * Math.sqrt(s)]).reverse()).replace('M', 'L')}Z`} fill="var(--plot-2)" fillOpacity={0.2} />
                  {t.surprise.map((v, k) => <circle key={k} cx={g.x(k + 1)} cy={g.y(v)} r={2.8} fill={Math.abs(v) > 2 * Math.sqrt(t.S[k]) ? ON : 'var(--plot-2)'} />)}
                </>
              ) : (
                <path d={g.path(at(second))} stroke="var(--plot-2)" strokeWidth={2.2} fill="none" />
              )}
            </g>
          )}
        </Graph>
      )}
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={trackSolved(params, set, seed)} />
        <div>
          {read.map((r) => (
            <span key={r}>
              {say[r][0]} <b>{say[r][1]}</b>
            </span>
          ))}
        </div>
      </div>
      {!!(set.noise ?? params.set.noise) && (
        <button type="button" className="btn small ghost" onClick={() => setSeed(seed + 1)}>
          Other readings
        </button>
      )}
    </div>
  )
}
