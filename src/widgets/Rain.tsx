import { useMemo, useState } from 'react'
import { boxArea, pondEdge, PONDS, rainError, rainSolved, type RainSetup } from '../engine/longrun'
import { phi } from '../engine/curves'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { num, withUnit } from './Sliders'

export type RainParams = RainSetup & {
  /** Show the true area once this many drops have fallen. */
  reveal?: number
}
const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']
const [W, SHOWN] = [340, 1500]

/** Drops fall anywhere in a box. The share that lands inside a shape gives its area. */
export function Rain({ params }: { params: RainParams }) {
  const { box, in: inside, area } = PONDS[params.shape]
  const [x0, x1, y0, y1] = box
  const flat = params.shape === 'bell'
  const [w, h] = flat ? [320, 200] : [250, 250]
  const left = (W - w) / 2
  const X = (x: number) => left + ((x - x0) / (x1 - x0)) * w
  const Y = (y: number) => 6 + ((y1 - y) / (y1 - y0)) * h
  const scale = params.scale ?? 1
  const [s, setS] = useState({ n: 0, hits: 0, drops: [] as Pt[] })
  const rain = (more: number) => {
    let { hits } = s
    const drops = Array.from({ length: more }, (): Pt => [x0 + Math.random() * (x1 - x0), y0 + Math.random() * (y1 - y0)])
    for (const d of drops) if (inside(...d)) hits++
    setS({ n: s.n + more, hits, drops: [...s.drops, ...drops].slice(-SHOWN) })
  }
  const outline = useMemo(() => {
    const pts: Pt[] = params.shape === 'bell' ? [[0, 0], ...Array.from({ length: 61 }, (_, i): Pt => [i / 30, phi(i / 30)]), [2, 0]] : Array.from({ length: 181 }, (_, i): Pt => { const a = (i * Math.PI) / 90; const r = params.shape === 'pond' ? pondEdge(a) : 1; return [r * Math.cos(a), r * Math.sin(a)] })
    return pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('') + 'Z'
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.shape])
  const all = boxArea(params.shape) * scale
  const digits = all < 2 ? 4 : all < 20 ? 3 : 0
  const size = s.drops.length > 400 ? 1.7 : 2.6
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${h + 14}`} role="img" aria-label={`${s.n} drops, ${s.hits} of them inside`}>
        <rect x={left} y={6} width={w} height={h} rx={4} fill="none" stroke="var(--ink-3)" strokeWidth={1.4} />
        <path d={outline} fill={ON} fillOpacity={0.14} stroke={ON} strokeWidth={2.2} strokeLinejoin="round" />
        {s.drops.map((d, i) => (
          <circle key={i} cx={X(d[0])} cy={Y(d[1])} r={size} fill={inside(...d) ? ON : 'var(--ink-3)'} fillOpacity={inside(...d) ? 0.9 : 0.55} />
        ))}
      </svg>
      <div className="row center" style={{ gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
        {[10, 100, 1000].map((n) => (
          <button key={n} type="button" className="btn small" onClick={() => rain(n)}>
            {n} drops
          </button>
        ))}
        <button type="button" className="btn small ghost" onClick={() => setS({ n: 0, hits: 0, drops: [] })} disabled={!s.n}>
          Dry it
        </button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={rainSolved(params, s.n)} />
        <div>
          <span>
            drops <b>{s.n}</b>
          </span>
          <span>
            inside <b style={{ color: ON }}>{s.hits}</b>
          </span>
          <span>
            the box <b>{withUnit(num(all, all < 2 ? 1 : 0), params.unit)}</b>
          </span>
        </div>
        {s.n > 0 && (
          <div>
            <span>
              area, by the drops <b style={{ color: ON }}>{withUnit(num((s.hits / s.n) * all, digits), params.unit)}</b>
            </span>
            <span>
              usual error <b>{num(rainError(params.shape, s.n) * scale, digits)}</b>
            </span>
            {params.reveal !== undefined && s.n >= params.reveal && (
              <span>
                the truth <b style={{ color: DOT }}>{num(area * scale, digits)}</b>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
