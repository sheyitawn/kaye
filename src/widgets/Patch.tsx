import { useState } from 'react'
import { growing, patchSolved, ringPiece, type PatchSetup } from '../engine/calc'
import { tidy } from './Graph'
import { useWon } from './useWon'

const ONE = 'var(--plot-1)'
const TWO = 'var(--plot-2)'
const THREE = 'var(--plot-3)'

/** A small patch of area: a rectangle that grows on two sides, or a piece of a ring. */
export function Patch({ params }: { params: PatchSetup }) {
  const polar = params.kind === 'polar'
  const [v, setV] = useState(polar ? params.r : params.grow)
  const solved = patchSolved(params, v)
  useWon(solved)
  return (
    <div className="plot">
      {params.kind === 'polar' ? <Ring params={params} r={v} /> : <Growing params={params} g={v / 100} />}
      <label className="plot-slider">
        <span className="row between small">
          <span>{polar ? 'Distance r from the middle' : 'Both sides grow by'}</span>
          <strong>{polar ? tidy(v) : `${v}%`}</strong>
        </span>
        <input type="range" min={polar ? 0 : 1} max={polar ? 4 : 50} step={polar ? 0.05 : 1} value={v} onChange={(e) => setV(Number(e.target.value))} />
      </label>
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        {params.kind === 'polar' ? <RingWords params={params} r={v} /> : <GrowingWords params={params} g={v / 100} />}
      </div>
    </div>
  )
}

type Of<K> = Extract<PatchSetup, { kind: K }>

function Growing({ params: { u, v }, g }: { params: Of<'product'>; g: number }) {
  const k = Math.min(280 / (1.5 * u), 200 / (1.5 * v))
  const [x0, y0] = [(376 - 1.5 * u * k) / 2, 222]
  const [w, h] = [u * k, v * k]
  const [dw, dh] = [w * g, h * g]
  return (
    <svg viewBox="0 0 340 236" role="img" aria-label="A rectangle that grows to the right and to the top">
      <rect x={x0} y={y0 - h} width={w} height={h} fill="var(--ink-3)" fillOpacity={0.18} stroke="var(--ink-3)" strokeWidth={1.5} />
      <rect x={x0 + w} y={y0 - h} width={dw} height={h} fill={ONE} fillOpacity={0.55} />
      <rect x={x0} y={y0 - h - dh} width={w} height={dh} fill={TWO} fillOpacity={0.55} />
      <rect x={x0 + w} y={y0 - h - dh} width={dw} height={dh} fill={THREE} />
      <text x={x0 + w / 2} y={y0 - h / 2 + 4} textAnchor="middle" className="svg-text" fontSize={14} fontWeight={700}>
        u · v
      </text>
      <text x={x0 + w / 2} y={y0 + 12} textAnchor="middle" className="svg-text" fontSize={12}>
        u = {tidy(u)}
      </text>
      <text x={x0 - 6} y={y0 - h / 2 + 4} textAnchor="end" className="svg-text" fontSize={12}>
        v = {tidy(v)}
      </text>
    </svg>
  )
}
function GrowingWords({ params: { u, v }, g }: { params: Of<'product'>; g: number }) {
  const s = growing(u, v, g)
  const all = s.right + s.top + s.corner
  return (
    <>
      <div>
        <span>
          v·du <b style={{ color: ONE }}>{tidy(s.right, 3)}</b>
        </span>
        <span>
          u·dv <b style={{ color: TWO }}>{tidy(s.top, 3)}</b>
        </span>
        <span>
          corner <b style={{ color: THREE }}>{tidy(s.corner, 3)}</b>
        </span>
      </div>
      <div>
        <span>
          the corner is <b>{tidy((100 * s.corner) / all, 1)}%</b> of the growth
        </span>
      </div>
    </>
  )
}

function Ring({ params: { dr, angle }, r }: { params: Of<'polar'>; r: number }) {
  const k = 282 / 5
  const [x0, y0] = [24, 226]
  const at = (d: number, a: number) => `${(x0 + d * k * Math.cos((a * Math.PI) / 180)).toFixed(1)},${(y0 - d * k * Math.sin((a * Math.PI) / 180)).toFixed(1)}`
  const [a, b] = [12, 12 + angle]
  const arc = (d: number, from: number, to: number) => `A${d * k},${d * k} 0 0 ${to > from ? 0 : 1} ${at(d, to)}`
  return (
    <svg viewBox="0 0 340 236" role="img" aria-label="A piece of a ring between two distances and two angles">
      <g fill="none" stroke="var(--edge)" strokeWidth={1}>
        {[1, 2, 3, 4, 5].map((d) => (
          <path key={d} d={`M${at(d, 0)}${arc(d, 0, 48)}`} />
        ))}
        {[0, 12, 24, 36, 48].map((d) => (
          <path key={d} d={`M${at(0, d)}L${at(5.1, d)}`} />
        ))}
      </g>
      {[1, 2, 3, 4, 5].map((d) => (
        <text key={d} x={x0 + d * k} y={y0 + 10} textAnchor="middle" className="svg-text" fontSize={10}>
          {d}
        </text>
      ))}
      <path d={`M${at(r, a)}L${at(r + dr, a)}${arc(r + dr, a, b)}L${at(r, b)}${r ? arc(r, b, a) : ''}Z`} fill={ONE} fillOpacity={0.5} stroke={ONE} strokeWidth={2} />
      <path d={`M${at(r, a)}L${at(r + dr, a)}`} stroke={TWO} strokeWidth={4} />
      <path d={`M${at(r + dr / 2, a)}${arc(r + dr / 2, a, b)}`} fill="none" stroke={THREE} strokeWidth={3} strokeDasharray="5 3" />
    </svg>
  )
}
function RingWords({ params: { dr, angle }, r }: { params: Of<'polar'>; r: number }) {
  const mid = r + dr / 2
  const da = (angle * Math.PI) / 180
  return (
    <>
      <div>
        <span>
          dr = <b style={{ color: TWO }}>{tidy(dr)}</b>
        </span>
        <span>
          arc = r·dθ = <b style={{ color: THREE }}>{tidy(mid * da)}</b>
        </span>
      </div>
      <div>
        <span>
          area <b style={{ color: ONE }}>{tidy(ringPiece(r, dr, angle), 3)}</b>
        </span>
      </div>
    </>
  )
}
