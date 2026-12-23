import { useState } from 'react'
import { pilot, pilotSolved, type PilotSetup } from '../engine/kalman'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, withUnit, type Slider } from './Sliders'

type Read = 'error' | 'raw' | 'speed' | 'speedend' | 'inside' | 'nis' | 'lean' | 'echo' | 'worst' | 'lag' | 'claim' | 'thrown' | 'gain'
export type PilotParams = Omit<PilotSetup, 'sliders'> & {
  sliders?: Slider[]
  /** The unit of time, of the place, and of the speed. */
  units: [string, string, string]
  y: [number, number]
  /** Two spreads of doubt around the filter's line. */
  band?: boolean
  panel?: 'speed' | 'surprise' | 'gain' | 'doubt'
  /** The range of the panel, and what the second number is called if it isn't the speed. */
  y2?: [number, number]
  second?: string
  read: Read[]
}
const [ON, DOT, TWO, WILD] = ['var(--plot-1)', 'var(--ink-3)', 'var(--plot-2)', 'var(--plot-3)']

/** A boat, a sensor and a Kalman filter with one, two or three numbers. Sliders turn what the filter is told, or the world. */
export function Pilot({ params }: { params: PilotParams }) {
  const { units, y, band, panel, read, dt, n, second = 'speed' } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [seed, setSeed] = useState(params.seed)
  const all: Record<string, number> = { ...params.set, ...set }
  const t = pilot(params, set, seed)
  const pts = (l: number[]) => l.map((v, k): Pt => [(k + 1) * dt, v])
  const from = params.from ?? 1
  const line = t.back ?? t.x, wide = t.sback ?? t.sx
  const around = (g: { path: (p: Pt[]) => string }, l: number[], s: number[]) => `${g.path(l.map((v, k): Pt => [(k + 1) * dt, v + 2 * s[k]]))}${g.path(l.map((v, k): Pt => [(k + 1) * dt, v - 2 * s[k]]).reverse()).replace('M', 'L')}Z`
  const say: Record<Read, [string, string]> = {
    error: ['off by', withUnit(num(t.error, 2), units[1])],
    raw: ['readings are off by', withUnit(num(t.raw, 2), units[1])],
    speed: [`${second} is off by`, withUnit(num(t.speed, 2), units[2])],
    speedend: [`${second} at the end`, `${num(t.v.at(-1)!, 2)} ± ${withUnit(num(t.sv.at(-1)!, 2), units[2])}`],
    inside: ['surprises in the band', `${num(t.inside, 0)}%`],
    nis: ['squared surprises, on average', num(t.nis, 2)],
    lean: ['surprises lean by', `${num(t.lean, 2)} spreads`],
    echo: ['link to the next surprise', num(t.echo, 2)],
    worst: ['worst error', withUnit(num(t.worst, 1), units[1])],
    lag: ['behind at the end', withUnit(num(t.lag, 1), units[1])],
    claim: ['spread it claims', withUnit(num(t.claim, 2), units[1])],
    thrown: ['readings thrown out', String(t.thrown)],
    gain: ['gain at the end', num(t.gain, 2)],
  }
  const X: [number, number] = [0, n * dt]
  const room = panel === 'surprise' ? 1.1 * Math.max(...t.S.slice(from - 1).map((s) => 2.2 * Math.sqrt(s ?? 0)), ...t.y.slice(from - 1).map((v, k) => (t.out[k + from - 1] ? 0 : Math.abs(v ?? 0)))) : 0
  const range: [number, number] = params.y2 ?? (panel === 'gain' ? [0, 1] : panel === 'doubt' ? [0, 1.1 * Math.max(...t.sx)] : panel === 'surprise' ? [-room, room] : [-1, 1])
  const kept = t.S.flatMap((s, k): Pt[] => (s === null ? [] : [[(k + 1) * dt, 2 * Math.sqrt(s)]]))
  return (
    <div className="plot">
      <Graph x={X} y={y} h={210} xLabel={units[0]} yLabel={units[1]} label={`The filter is off by ${num(t.error, 2)} ${units[1]}`}>
        {(g) => (
          <g fill="none" strokeLinejoin="round">
            {params.gap && <rect x={g.x((params.gap[0] - 0.5) * dt)} y={0} width={g.x((params.gap[1] + 0.5) * dt) - g.x((params.gap[0] - 0.5) * dt)} height={240} fill="var(--line)" fillOpacity={0.55} />}
            {band && <path d={around(g, line, wide)} fill={ON} fillOpacity={0.18} />}
            {all.kind2 !== 1 && t.z2.map((v, k) => v !== null && <rect key={k} x={g.x((k + 1) * dt) - 2.6} y={g.y(v) - 2.6} width={5.2} height={5.2} fill={TWO} />)}
            {t.z.map((v, k) => v !== null && (t.out[k] ? <path key={k} d={`M${g.x((k + 1) * dt) - 4},${g.y(v) - 4}l8,8m0,-8l-8,8`} stroke={WILD} strokeWidth={2} /> : <circle key={k} cx={g.x((k + 1) * dt)} cy={g.y(v)} r={2.4} fill={DOT} />))}
            <path d={g.path([[0, all.start ?? 0], ...pts(t.truth.map((q) => q[0]))])} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="5 4" />
            {t.back && <path d={g.path(pts(t.x))} stroke={TWO} strokeWidth={1.8} />}
            <path d={g.path([...(t.back ? [] : [[0, all.x0 ?? all.start ?? 0] as Pt]), ...pts(line)])} stroke={ON} strokeWidth={2.4} />
          </g>
        )}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: DOT, borderRadius: 9, width: 7, height: 7 }} />readings</span>
        {(all.noise2 ?? 0) > 0 && all.kind2 !== 1 && <span><i style={{ background: TWO, width: 7, height: 7 }} />second sensor</span>}
        {t.back ? <span><i style={{ background: TWO }} />filter</span> : null}
        <span><i style={{ background: ON }} />{t.back ? 'looking back' : 'filter'}</span>
        <span><i style={{ background: 'var(--ink)' }} />truth (dashed)</span>
        {t.thrown > 0 && <span><b style={{ color: WILD }}>×</b> thrown out</span>}
      </div>
      {panel && (
        <Graph x={X} y={range} h={126} yLabel={panel === 'speed' ? `${second}, ${units[2]}` : panel === 'surprise' ? `surprise, ${units[1]}` : panel === 'gain' ? 'gain' : `spread, ${units[1]}`} label={`${panel === 'speed' ? second : panel} over time`}>
          {(g) => (
            <g fill="none" strokeLinejoin="round">
              {panel === 'speed' && (
                <>
                  <path d={around(g, t.v, t.sv)} fill={ON} fillOpacity={0.18} />
                  <path d={g.path(pts(t.truth.map((q, k) => q[1] - (all.order === 1 ? 0 : t.told[k]))))} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="5 4" />
                  <path d={g.path(pts(t.v))} stroke={ON} strokeWidth={2.2} />
                </>
              )}
              {panel === 'surprise' && (
                <>
                  <path d={`${g.path(kept)}${g.path(kept.map(([a, b]): Pt => [a, -b]).reverse()).replace('M', 'L')}Z`} fill={TWO} fillOpacity={0.2} />
                  {t.y.map((v, k) => v !== null && !t.out[k] && <circle key={k} cx={g.x((k + 1) * dt)} cy={g.y(v)} r={2.8} fill={Math.abs(v) > 2 * Math.sqrt(t.S[k]!) ? ON : TWO} />)}
                </>
              )}
              {panel === 'gain' && <path d={g.path(t.K.flatMap((v, k): Pt[] => (t.y[k] === null ? [] : [[(k + 1) * dt, v]])))} stroke={TWO} strokeWidth={2.2} />}
              {panel === 'doubt' && <path d={g.path(pts(t.sx))} stroke={TWO} strokeWidth={2.2} />}
            </g>
          )}
        </Graph>
      )}
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={pilotSolved(params, set, seed)} />
        <div>
          {read.map((r) => (
            <span key={r}>
              {say[r][0]} <b>{say[r][1]}</b>
            </span>
          ))}
        </div>
      </div>
      <button type="button" className="btn small ghost" onClick={() => setSeed(seed + 1)}>
        Other noise
      </button>
    </div>
  )
}
