import { useMemo, useState } from 'react'
import type { Pt } from '../engine/plotModels'
import { clumped, emptyCircle, fieldSolved, poisson, scatter, spaced, type FieldSetup } from '../engine/wander'
import { Goal } from './Goal'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type FieldParams = Omit<FieldSetup, 'sliders'> & { sliders?: Slider[] }
const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']
const W = 340
/** The same three maps every time, so that the answer stays the same. */
function fixed(seed: number) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

/** Things lying about at random on a map: does it look the way you expect chance to look, and how far is it to the next one? */
export function Field({ params }: { params: FieldParams }) {
  const { mode, rate, what, unit } = params
  const sliders = params.sliders ?? []
  const [set, setSet] = useState(() => startValues(sliders))
  const [pick, setPick] = useState<number>()
  const [map, setMap] = useState(() => scatter(poisson(rate * 100, Math.random), Math.random))
  const [s, setS] = useState({ maps: 0, empty: 0 })
  const three = useMemo(() => { const n = Math.round(rate * 100); return [spaced(n, 0.72 * Math.sqrt(100 / n), fixed(3)), scatter(n, fixed(21)), clumped(n, fixed(5))] }, [rate])
  const d = set.d ?? 1
  const away = (p: Pt) => Math.hypot(p[0] - 5, p[1] - 5)
  const next = (n: number) => { let [last, empty] = [map, s.empty]; for (let k = 0; k < n; k++) { last = scatter(poisson(rate * 100, Math.random), Math.random); if (last.every((p) => away(p) > d)) empty++ } setMap(last); setS({ maps: s.maps + n, empty }) }
  const solved = fieldSolved(params, set, pick, s.maps)
  if (mode === 'which') {
    const [w, gap] = [104, 11]
    return (
      <div className="plot">
        <svg viewBox={`0 0 ${W} 132`} role="group" aria-label={`Three maps of ${what}`}>
          {three.map((pts, i) => {
            const x0 = 3 + i * (w + gap)
            return (
              <g key={i} role="button" tabIndex={0} aria-pressed={pick === i} aria-label={`Map ${'ABC'[i]}`} style={{ cursor: 'pointer' }} onClick={() => setPick(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPick(i) } }}>
                <rect x={x0} y={3} width={w} height={w} rx={6} fill={ON} fillOpacity={pick === i ? 0.16 : 0.05} stroke={pick === i ? ON : 'var(--ink-3)'} strokeWidth={pick === i ? 3 : 1.4} />
                {pts.map((p, k) => (
                  <circle key={k} cx={x0 + 4 + (p[0] / 10) * (w - 8)} cy={7 + (p[1] / 10) * (w - 8)} r={2.3} fill={ON} />
                ))}
                <text x={x0 + w / 2} y={125} textAnchor="middle" className="svg-text" fontSize={13} fontWeight={800}>
                  {'ABC'[i]}
                </text>
              </g>
            )
          })}
        </svg>
        <div className="plot-read" aria-live="polite">
          <Goal goal={params.goal} solved={solved} />
          <div>
            <span>
              {what} per map: <b>{three[1].length}</b>
            </span>
            {pick !== undefined && (
              <span>
                your choice: <b>{'ABC'[pick]}</b>
              </span>
            )}
          </div>
        </div>
      </div>
    )
  }
  const size = 250
  const X = (v: number) => (W - size) / 2 + (v / 10) * size
  const Y = (v: number) => 4 + (v / 10) * size
  const inside = map.filter((p) => away(p) <= d).length
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${size + 8}`} role="img" aria-label={`${map.length} ${what}, ${inside} within ${num(d, 1)} ${unit}`}>
        <rect x={X(0)} y={Y(0)} width={size} height={size} rx={6} fill="none" stroke="var(--ink-3)" strokeWidth={1.4} />
        <circle cx={X(5)} cy={Y(5)} r={(d / 10) * size} fill={DOT} fillOpacity={0.13} stroke={DOT} strokeWidth={2.2} />
        {map.map((p, i) => (
          <circle key={i} cx={X(p[0])} cy={Y(p[1])} r={away(p) <= d ? 4.4 : 3} fill={away(p) <= d ? DOT : ON} />
        ))}
        <path d={`M${X(5)},${Y(5) - 8}l6,14h-12Z`} fill="var(--ink)" />
      </svg>
      <Sliders sliders={sliders} values={set} onChange={(v) => { setSet(v); setS({ maps: 0, empty: 0 }) }} />
      <div className="row center" style={{ gap: 8, flexWrap: 'wrap' }}>
        {[1, 100, 1000].map((n) => (
          <button key={n} type="button" className="btn small" onClick={() => next(n)}>
            {n === 1 ? 'New map' : `${n} maps`}
          </button>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>
            in the circle now <b style={{ color: DOT }}>{inside}</b>
          </span>
          <span>
            expected <b>{num(rate * Math.PI * d * d, 2)}</b>
          </span>
        </div>
        <div>
          <span>
            chance that it’s empty <b style={{ color: DOT }}>{num(emptyCircle(rate, d), 3)}</b>
          </span>
          {s.maps > 0 && (
            <span>
              empty in <b>{num(s.empty / s.maps, 3)}</b> of {s.maps} maps
            </span>
          )}
        </div>
        <div>
          <span>
            {what} per {unit}²: <b>{num(rate, 2)}</b>
          </span>
        </div>
      </div>
    </div>
  )
}
