import { useState } from 'react'

type Item = [string, number]
interface Frame {
  label: string
  items: Item[]
  note?: string
}

export interface BarsParams {
  items?: Item[]
  unit?: string
  max?: number
  timeline?: Frame[]
}

/** Horizontal bars; with a timeline, a slider steps between moments (e.g. 5 minutes vs 1 week). */
export function Bars({ params }: { params: BarsParams }) {
  const frames: Frame[] = params.timeline?.length ? params.timeline : [{ label: '', items: params.items ?? [] }]
  const [idx, setIdx] = useState(0)
  const frame = frames[Math.min(idx, frames.length - 1)]
  const max = params.max ?? Math.max(...frames.flatMap((f) => f.items.map((i) => i[1])), 1)
  const labels = Array.from(new Set(frames.flatMap((f) => f.items.map((i) => i[0]))))
  const rowH = 46
  const W = 340
  const labelW = 118
  const barW = W - labelW - 52
  const H = labels.length * rowH + 8
  const colors = ['var(--ink-3)', 'var(--primary)', 'var(--accent)', 'var(--info)']

  return (
    <div>
      {frames.length > 1 && (
        <div style={{ marginBottom: 8 }}>
          <div className="row between small">
            <strong>{frame.label}</strong>
            <span className="muted">
              {idx + 1} of {frames.length}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={frames.length - 1}
            step={1}
            value={idx}
            onChange={(e) => setIdx(Number(e.target.value))}
            aria-label="Move through time"
            aria-valuetext={frame.label}
          />
          <div className="row between tiny muted">
            {frames.map((f) => (
              <span key={f.label}>{f.label}</span>
            ))}
          </div>
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${frame.label} ${frame.items.map(([l, v]) => `${l} ${v}`).join(', ')} ${params.unit ?? ''}`}>
        {labels.map((label, i) => {
          const item = frame.items.find((it) => it[0] === label)
          const v = item ? item[1] : 0
          const y = i * rowH + 8
          const w = (v / max) * barW
          return (
            <g key={label}>
              <text x={0} y={y + 20} className="svg-text" fontSize={13}>
                {label}
              </text>
              <rect x={labelW} y={y + 4} width={barW} height={24} rx={6} fill="var(--surface-2)" />
              <rect
                x={labelW}
                y={y + 4}
                width={Math.max(0, w)}
                height={24}
                rx={6}
                fill={(labels.length > 3 ? 'var(--primary)' : colors[(i % (colors.length - 1)) + 1])}
                style={{ transition: 'width 0.5s ease' }}
              />
              <text x={labelW + barW + 8} y={y + 21} className="svg-text" fontSize={14} fontWeight={700}>
                {item ? v : '–'}
                {item && params.unit?.startsWith('%') ? '%' : ''}
              </text>
            </g>
          )
        })}
      </svg>
      {params.unit && params.unit !== '%' && <div className="caption">{params.unit}</div>}
      {frame.note && <div className="caption">{frame.note}</div>}
    </div>
  )
}
