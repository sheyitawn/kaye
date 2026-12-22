import { useState } from 'react'
import { cut, filled, mosaicSolved, type MosaicSetup } from '../engine/chance'
import { tidy } from './Graph'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type MosaicParams = MosaicSetup & {
  sliders?: Slider[]
  /** What the filled part means: "late". */
  what: string
}

const W = 340
const H = 214
const TOP = 24
const LOW = 188
const COLORS = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)', 'var(--ink-3)']

/** Everything that can be the case, as a square of mass 1 cut into upright strips. The filled part is the event. */
export function Mosaic({ params }: { params: MosaicParams }) {
  const sliders = params.sliders ?? []
  const [set, setSet] = useState(() => startValues(sliders))
  const solved = mosaicSolved(params, set)
  const panels = params.panels.map((p) => cut(p.columns, set))
  const two = panels.length > 1
  const wide = two ? 146 : 306
  const y = (h: number) => LOW - h * (LOW - TOP)
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={panels.map((cols, k) => `${params.panels[k].name ?? ''} ${cols.map((c) => `${c.name}: ${num(100 * c.w, 0)}% of all, ${num(100 * c.h, 0)}% ${params.what}`).join('; ')}`).join('. ')}>
        {[0, 0.5, 1].map((v) => (
          <text key={v} x={27} y={y(v) + 3.5} textAnchor="end" className="svg-text" fontSize={10}>
            {v}
          </text>
        ))}
        {panels.map((cols, k) => {
          let x = 32 + k * (wide + 14)
          const from = x
          const mean = filled(cols)
          return (
            <g key={k}>
              {params.panels[k].name && (
                <text x={from + wide / 2} y={13} textAnchor="middle" className="svg-text" fontSize={12} fontWeight={800}>
                  {params.panels[k].name}
                </text>
              )}
              {cols.map((c, i) => {
                const w = c.w * wide
                const at = x
                x += w
                return (
                  <g key={c.name}>
                    <rect x={at + 0.8} y={TOP} width={Math.max(0, w - 1.6)} height={LOW - TOP} fill="var(--surface-2)" />
                    <rect x={at + 0.8} y={y(c.h)} width={Math.max(0, w - 1.6)} height={LOW - y(c.h)} fill={COLORS[i]} fillOpacity={0.62} />
                    {w > 27 && (
                      <text x={at + w / 2} y={c.h > 0.9 ? y(c.h) + 14 : y(c.h) - 5} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={800} style={{ fill: 'var(--ink)' }}>
                        {tidy(c.h)}
                      </text>
                    )}
                    {w > 6.2 * c.name.length - 6 && (
                      <text x={at + w / 2} y={LOW + 14} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={700} style={{ fill: COLORS[i] }}>
                        {c.name}
                      </text>
                    )}
                  </g>
                )
              })}
              <path d={`M${from},${y(mean)}H${from + wide}`} stroke="var(--ink)" strokeWidth={1.8} strokeDasharray="5 4" />
            </g>
          )
        })}
      </svg>
      {cutLegend(panels[0].map((c) => c.name))}
      <Sliders sliders={sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        {panels.map((cols, k) => (
          <div key={k}>
            <span>
              {two ? `${params.panels[k].name}: ` : ''}
              {params.what} in all <b>{num(filled(cols), 3)}</b>
              {params.back !== undefined && (
                <>
                  , of that <b style={{ color: COLORS[params.back] }}>{num((100 * cols[params.back].w * cols[params.back].h) / filled(cols), 1)}%</b> is {cols[params.back].name}
                </>
              )}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

const cutLegend = (names: string[]) => (
  <div className="plot-legend">
    {names.map((n, i) => (
      <span key={n}>
        <i style={{ background: COLORS[i] }} />
        {n}
      </span>
    ))}
  </div>
)
