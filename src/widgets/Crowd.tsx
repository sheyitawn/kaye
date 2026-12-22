import { useState } from 'react'
import { crowdOf, crowdSolved, type CrowdSetup } from '../engine/chance'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type CrowdParams = CrowdSetup & {
  sliders?: Slider[]
  /** What each dot is: "jackets". */
  who: string
  /** What the alarm looks for, and what it is: "damaged", "red light". */
  names: { yes: string; no: string; alarm: string }
}

const W = 340
const COLORS = { hits: 'var(--plot-1)', misses: 'var(--plot-2)', falses: 'var(--plot-3)', quiet: 'var(--edge)' }

/** A thousand cases at once: how many alarms are real, and how many are false. */
export function Crowd({ params }: { params: CrowdParams }) {
  const sliders = params.sliders ?? []
  const [set, setSet] = useState(() => startValues(sliders))
  const [only, setOnly] = useState(false)
  const c = crowdOf(params, set)
  const { yes, no, alarm } = params.names
  const solved = crowdSolved(params, set, only)
  const [hits, misses, falses] = [Math.round(c.hits), Math.round(c.misses), Math.round(c.falses)]
  const kinds = [...Array<keyof typeof COLORS>(hits).fill('hits'), ...Array<keyof typeof COLORS>(misses).fill('misses'), ...Array<keyof typeof COLORS>(falses).fill('falses'), ...Array<keyof typeof COLORS>(Math.max(0, c.n - hits - misses - falses)).fill('quiet')]
  const shown = only ? kinds.filter((k) => k === 'hits' || k === 'falses') : kinds
  const rows = 20
  const cell = Math.min(W / Math.ceil(c.n / rows), 8.5)
  const step = only ? Math.min(17, Math.floor(Math.sqrt((W * rows * cell) / Math.max(1, shown.length)))) : cell
  const tall = Math.max(1, Math.floor((rows * cell) / step))
  const dots = (k: keyof typeof COLORS) => shown.map((s, i) => (s === k ? `M${((Math.floor(i / tall) + 0.5) * step).toFixed(1)},${(((i % tall) + 0.5) * step).toFixed(1)}h0` : '')).join('')
  return (
    <div className="plot">
      <div className="plot-legend">
        {([['hits', `${yes}, ${alarm}`], ['falses', `${no}, ${alarm}`], ...(only ? [] : [['misses', `${yes}, missed`]])] as [keyof typeof COLORS, string][]).map(([k, label]) => (
          <span key={k}>
            <i style={{ background: COLORS[k] }} />
            {label}
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${rows * cell}`} role="img" aria-label={`${c.n} ${params.who}: ${hits} ${yes} with ${alarm}, ${falses} ${no} with ${alarm}, ${misses} ${yes} but missed`}>
        {(Object.keys(COLORS) as (keyof typeof COLORS)[]).map((k) => (
          <path key={k} d={dots(k)} stroke={COLORS[k]} strokeWidth={step * 0.76} strokeLinecap="round" fill="none" />
        ))}
      </svg>
      <div className="segmented" role="group" aria-label="Which ones to show">
        <button type="button" aria-pressed={!only} onClick={() => setOnly(false)}>
          All {c.n}
        </button>
        <button type="button" aria-pressed={only} onClick={() => setOnly(true)}>
          Only {alarm}
        </button>
      </div>
      <Sliders sliders={sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>
            {alarm}: <b style={{ color: COLORS.hits }}>{hits}</b> {yes}, <b style={{ color: COLORS.falses }}>{falses}</b> {no}
          </span>
        </div>
        {only && (
          <div>
            <span>
              <b style={{ color: COLORS.hits }}>{num(100 * c.real, 1)}%</b> of them are {yes}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
