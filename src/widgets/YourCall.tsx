import { useState } from 'react'
import { blendRun, blendSolved, type BlendSetup } from '../engine/filters'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, withUnit } from './Sliders'

export type YourCallParams = BlendSetup & { names: [string, string]; y: [number, number] }
const [ON, READ, GUESS] = ['var(--plot-1)', 'var(--plot-3)', 'var(--plot-2)']

/** You are the filter: between a guess and a reading, you say where the thing is. The truth shows up at the end. */
export function YourCall({ params }: { params: YourCallParams }) {
  const { n, names, y } = params
  const [seed, setSeed] = useState(params.seed)
  const [shares, setShares] = useState<number[]>([])
  const [w, setW] = useState(50)
  const r = blendRun(params, shares, seed)
  const k = shares.length
  const over = k >= n
  const mine = over ? NaN : r.guess[k] + (w / 100) * (r.z[k] - r.guess[k])
  const start = params.set.x0 ?? params.set.start ?? 0
  const unit = (v: number, d = 1) => withUnit(num(v, d), names[1])
  return (
    <div className="plot">
      <Graph x={[0, n]} y={y} h={222} whole xLabel={names[0]} yLabel={names[1]} label={over ? `You were off by ${num(r.mine, 2)}, the readings by ${num(r.raw, 2)}` : `Guess ${num(r.guess[k], 1)}, reading ${num(r.z[k], 1)}, your answer ${num(mine, 1)}`}>
        {(g) => (
          <g fill="none" strokeLinejoin="round">
            {over && <path d={g.path([[0, params.set.start ?? 0], ...r.truth.map((v, i): Pt => [i + 1, v])])} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="5 4" />}
            {r.z.slice(0, k).map((v, i) => <circle key={i} cx={g.x(i + 1)} cy={g.y(v)} r={3} fill={READ} fillOpacity={0.6} />)}
            <path d={g.path([[0, start], ...r.x.map((v, i): Pt => [i + 1, v])])} stroke={ON} strokeWidth={2.4} />
            {!over && (
              <>
                <path d={g.path([[k, r.x.at(-1) ?? start], [k + 1, r.guess[k]]])} stroke={GUESS} strokeWidth={1.8} strokeDasharray="4 4" />
                <path d={g.path([[k + 1, r.guess[k]], [k + 1, r.z[k]]])} stroke="var(--ink-3)" strokeWidth={1.6} />
                <rect x={g.x(k + 1) - 5} y={g.y(r.guess[k]) - 5} width={10} height={10} rx={2} fill={GUESS} />
                <circle cx={g.x(k + 1)} cy={g.y(r.z[k])} r={5.5} fill={READ} />
                <circle cx={g.x(k + 1)} cy={g.y(mine)} r={7} fill={ON} stroke="var(--surface)" strokeWidth={2} />
              </>
            )}
          </g>
        )}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: GUESS, width: 8, height: 8 }} />guess</span>
        <span><i style={{ background: READ, borderRadius: 9, width: 8, height: 8 }} />reading</span>
        <span><i style={{ background: ON, borderRadius: 9, width: 8, height: 8 }} />your answer</span>
      </div>
      {over ? (
        <div className="row center" style={{ gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
          <button type="button" className="btn small" onClick={() => setShares([])}>Same readings again</button>
          <button type="button" className="btn small ghost" onClick={() => { setSeed(seed + 1); setShares([]) }}>New readings</button>
        </div>
      ) : (
        <>
          <Sliders sliders={[{ param: 'w', label: 'Trust in the reading', min: 0, max: 100, step: 5, value: 50, unit: '%' }]} values={{ w }} onChange={(v) => setW(v.w)} />
          <button type="button" className="btn small" onClick={() => setShares([...shares, w / 100])}>That’s my answer</button>
        </>
      )}
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={blendSolved(params, shares, seed)} />
        {over ? (
          <div>
            <span>you were off by <b>{unit(r.mine, 2)}</b></span>
            <span>the readings by <b>{unit(r.raw, 2)}</b></span>
            <span>the guesses alone by <b>{unit(r.blind, 2)}</b></span>
          </div>
        ) : (
          <div>
            <span>{names[0]} <b>{k + 1}</b> of {n}</span>
            <span>guess <b>{unit(r.guess[k])}</b></span>
            <span>reading <b>{unit(r.z[k])}</b></span>
            <span>answer <b>{unit(mine)}</b></span>
          </div>
        )}
      </div>
    </div>
  )
}
