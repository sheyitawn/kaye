import { useState } from 'react'
import { REGIONS, slicesSolved, swept, type SlicesSetup, type Way } from '../engine/calc'
import type { Pt } from '../engine/plotModels'
import { Graph, tidy } from './Graph'
import { useWon } from './useWon'

const EDGE = 'var(--plot-2)'
const DONE = 'var(--plot-1)'
const SLICE = 'var(--plot-3)'

/** A region of the plane, covered slice by slice: upright, or across. */
export function Slices({ params }: { params: SlicesSetup }) {
  const region = REGIONS[params.shape]
  const [way, setWay] = useState<Way>(params.way ?? 'upright')
  const [t, setT] = useState(0)
  const solved = slicesSolved(params, way, t)
  useWon(solved)
  const place = (s: number, v: number): Pt => (way === 'upright' ? [s, v] : [v, s])
  const outline = (to: number, w: Way) => {
    const at = Array.from({ length: 81 }, (_, i) => (to * i) / 80)
    const side = (k: 0 | 1) => at.map((s): Pt => { const v = region[w](s)[k]; return w === 'upright' ? [s, v] : [v, s] })
    return [...side(0), ...side(1).reverse()]
  }
  const [lo, hi] = region[way](t)
  const [outer, inner] = way === 'upright' ? ['x', 'y'] : ['y', 'x']
  const words = region.words[way]
  return (
    <div className="plot">
      <Graph x={[0, 2.4]} y={[0, 2.4]} h={300} xLabel="x" yLabel="y" label="A region, covered slice by slice">
        {(g) => (
          <g>
            <path d={`${g.path(outline(region.max, 'upright'))}Z`} fill={EDGE} fillOpacity={0.12} stroke={EDGE} strokeWidth={2.2} />
            {t > 0 && <path d={`${g.path(outline(t, way))}Z`} fill={DONE} fillOpacity={0.3} />}
            <path d={g.path([place(t, lo), place(t, hi)])} stroke={SLICE} strokeWidth={5} strokeLinecap="round" />
          </g>
        )}
      </Graph>
      <div className="row center">
        {(['upright', 'across'] as const).map((w) => (
          <button key={w} type="button" className="btn small" aria-pressed={way === w} disabled={way === w} onClick={() => { setWay(w); setT(0) }}>
            {w === 'upright' ? 'Upright slices' : 'Slices across'}
          </button>
        ))}
      </div>
      <label className="plot-slider">
        <span className="row between small">
          <span>Move the slice: {outer}</span>
          <strong>{tidy(t)}</strong>
        </span>
        <input type="range" min={0} max={region.max} step={0.05} value={t} onChange={(e) => setT(Number(e.target.value))} />
      </label>
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        <div>
          <span>
            on this slice {inner} runs from <b style={{ color: SLICE }}>{words[0]}{words[0] === tidy(lo) ? '' : ` = ${tidy(lo)}`}</b> to <b style={{ color: SLICE }}>{words[1]}{words[1] === tidy(hi) ? '' : ` = ${tidy(hi)}`}</b>
          </span>
        </div>
        <div>
          <span>
            covered <b style={{ color: DONE }}>{tidy(swept(params.shape, way, t))}</b> of {tidy(swept(params.shape, 'upright', region.max))}
          </span>
        </div>
      </div>
    </div>
  )
}
