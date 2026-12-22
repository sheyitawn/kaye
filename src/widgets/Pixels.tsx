import { useMemo, useState } from 'react'
import { fewest, held, pixels, rebuild, svd, type PixelsSetup } from '../engine/stay'
import type { Matrix } from '../engine/matrix'
import { num } from './Sliders'
import { useWon } from './useWon'

/** A picture is a matrix. Rebuild it from its strongest pieces, and count the numbers you have to send. */
export function Pixels({ params }: { params: PixelsSetup }) {
  const a = useMemo(() => pixels(params), [params])
  const d = useMemo(() => svd(a), [a])
  const [k, setK] = useState(1)
  const now = useMemo(() => rebuild(d, k), [d, k])
  const [rows, cols] = [a.length, a[0].length]
  const solved = !!params.goal && k === fewest(d.s, params.goal.hold)
  useWon(solved)
  const cost = k * (rows + cols + 1)
  return (
    <div className="plot">
      <div className="inout">
        <Shot m={a} name="the picture" />
        <Shot m={now} name={`${k} piece${k === 1 ? '' : 's'}`} />
      </div>
      <svg viewBox="0 0 340 74" role="img" aria-label="How strong each piece is">
        {d.s.map((s, i) => {
          const w = 320 / d.s.length
          const h = Math.max(1.5, (56 * s) / d.s[0])
          return <rect key={i} x={10 + i * w + 1} y={60 - h} width={w - 2} height={h} rx={2} fill={i < k ? 'var(--plot-1)' : 'var(--edge)'} />
        })}
        <text x={170} y={72} textAnchor="middle" className="svg-text" fontSize={10}>
          the singular values, largest first
        </text>
      </svg>
      <label className="plot-slider">
        <span className="row between small">
          <span>Pieces</span>
          <strong>{k}</strong>
        </span>
        <input type="range" min={1} max={d.s.length} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} />
      </label>
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        <div>
          <span>
            holds <b>{num(Math.floor(1000 * held(d.s, k) + 1e-6) / 10, 1)}%</b> of the squares
          </span>
        </div>
        <div>
          <span>
            <b>{cost}</b> numbers to send, instead of <b>{rows * cols}</b>
          </span>
        </div>
      </div>
    </div>
  )
}

function Shot({ m, name }: { m: Matrix; name: string }) {
  const [rows, cols] = [m.length, m[0].length]
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${cols} ${rows}`} role="img" aria-label={name} shapeRendering="crispEdges" style={{ borderRadius: 8 }}>
        {m.map((row, i) =>
          row.map((v, j) => {
            const g = Math.round((255 * Math.max(0, Math.min(9, v))) / 9)
            return <rect key={`${i}-${j}`} x={j} y={i} width={1.02} height={1.02} fill={`rgb(${g} ${g} ${g})`} />
          }),
        )}
      </svg>
      <figcaption className="small">{name}</figcaption>
    </figure>
  )
}
