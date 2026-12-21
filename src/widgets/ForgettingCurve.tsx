import { useMemo, useRef, useState } from 'react'

export interface ForgettingParams {
  reviews?: number[]
  horizon?: number
  interactive?: boolean
}

/** FSRS forgetting curve: R(t, S) = (1 + 19/81 · t/S)^-0.5 */
export function recall(t: number, S: number): number {
  return Math.pow(1 + (19 / 81) * (t / S), -0.5)
}

const S0 = 0.6

/**
 * Illustrative model: each review resets recall to 100% and multiplies stability, more so
 * when recall had dropped further (spacing effect). Not the full FSRS update.
 */
export function simulate(reviews: number[], horizon: number, steps = 240) {
  const sorted = [...reviews].filter((r) => r > 0 && r < horizon).sort((a, b) => a - b)
  const pts: { t: number; r: number }[] = []
  let S = S0
  let last = 0
  let k = 0
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * horizon
    while (k < sorted.length && sorted[k] <= t) {
      const rAt = recall(sorted[k] - last, S)
      pts.push({ t: sorted[k], r: rAt })
      S = S * (1.5 + 4 * (1 - rAt))
      last = sorted[k]
      pts.push({ t: sorted[k], r: 1 })
      k++
    }
    pts.push({ t, r: recall(t - last, S) })
  }
  return pts
}

export function ForgettingCurve({ params, interactive: forceInteractive }: { params: ForgettingParams; interactive?: boolean }) {
  const horizon = params.horizon ?? 30
  const interactive = forceInteractive ?? params.interactive ?? false
  const [reviews, setReviews] = useState<number[]>(params.reviews ?? [])
  const dragging = useRef<number | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const W = 340
  const H = 220
  const pad = { l: 34, r: 10, t: 12, b: 36 }
  const iw = W - pad.l - pad.r
  const ih = H - pad.t - pad.b
  const x = (t: number) => pad.l + (t / horizon) * iw
  const y = (r: number) => pad.t + (1 - r) * ih

  const withReviews = useMemo(() => simulate(reviews, horizon), [reviews, horizon])
  const without = useMemo(() => simulate([], horizon), [horizon])
  const toPath = (pts: { t: number; r: number }[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.r).toFixed(1)}`).join('')
  const endWith = withReviews[withReviews.length - 1].r
  const endWithout = without[without.length - 1].r

  const toDay = (clientX: number) => {
    const rect = svgRef.current!.getBoundingClientRect()
    const px = ((clientX - rect.left) / rect.width) * W
    return Math.round(Math.max(0.5, Math.min(horizon - 0.5, ((px - pad.l) / iw) * horizon)) * 2) / 2
  }
  const move = (i: number, day: number) => setReviews((rs) => rs.map((r, j) => (j === i ? day : r)))

  const ticks = horizon <= 30 ? [0, 7, 14, 21, 28].filter((t) => t <= horizon) : [0, horizon / 4, horizon / 2, (3 * horizon) / 4, horizon].map(Math.round)

  return (
    <div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Forgetting curve over ${horizon} days. Recall on day ${horizon}: ${Math.round(endWith * 100)}% with ${reviews.length} reviews, ${Math.round(endWithout * 100)}% with none.`}
        onPointerMove={(e) => {
          if (dragging.current !== null) move(dragging.current, toDay(e.clientX))
        }}
        onPointerUp={() => (dragging.current = null)}
        onPointerLeave={() => (dragging.current = null)}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((r) => (
          <g key={r}>
            <line x1={pad.l} x2={W - pad.r} y1={y(r)} y2={y(r)} stroke="var(--line)" strokeWidth={1} />
            <text x={pad.l - 6} y={y(r) + 4} textAnchor="end" className="svg-text" fontSize={10}>
              {r * 100}%
            </text>
          </g>
        ))}
        <line x1={pad.l} x2={W - pad.r} y1={y(0.9)} y2={y(0.9)} stroke="var(--accent)" strokeDasharray="4 4" strokeWidth={1.2} />
        <text x={W - pad.r} y={y(0.9) - 4} textAnchor="end" fontSize={10} fill="var(--accent)">
          90% target
        </text>
        {ticks.map((t) => (
          <text key={t} x={x(t)} y={H - pad.b + 16} textAnchor="middle" className="svg-text" fontSize={10}>
            {t === 0 ? 'day 0' : t}
          </text>
        ))}
        <path d={toPath(without)} fill="none" stroke="var(--ink-3)" strokeWidth={2} strokeDasharray="5 4" />
        {reviews.length > 0 && <path d={toPath(withReviews)} fill="none" stroke="var(--primary)" strokeWidth={2.6} />}
        {reviews.map((r, i) => (
          <g key={i}>
            <line x1={x(r)} x2={x(r)} y1={pad.t} y2={H - pad.b} stroke="var(--primary)" strokeOpacity={0.25} />
            {interactive ? (
              <circle
                cx={x(r)}
                cy={H - pad.b}
                r={11}
                fill="var(--primary)"
                stroke="var(--surface)"
                strokeWidth={3}
                style={{ cursor: 'ew-resize' }}
                tabIndex={0}
                role="slider"
                aria-label={`Review ${i + 1}`}
                aria-valuemin={0}
                aria-valuemax={horizon}
                aria-valuenow={r}
                aria-valuetext={`day ${r}`}
                onPointerDown={(e) => {
                  ;(e.target as Element).setPointerCapture?.(e.pointerId)
                  dragging.current = i
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') move(i, Math.max(0.5, r - 0.5))
                  if (e.key === 'ArrowRight') move(i, Math.min(horizon - 0.5, r + 0.5))
                }}
              />
            ) : (
              <circle cx={x(r)} cy={H - pad.b} r={5} fill="var(--primary)" />
            )}
          </g>
        ))}
      </svg>
      <div className="row wrap small" style={{ gap: 12, marginTop: 4 }}>
        <span>
          <span style={{ color: 'var(--ink-3)' }}>- - -</span> no review: <strong>{Math.round(endWithout * 100)}%</strong> on day {horizon}
        </span>
        {reviews.length > 0 && (
          <span>
            <span style={{ color: 'var(--primary)' }}>——</span> {reviews.length} review{reviews.length > 1 ? 's' : ''}:{' '}
            <strong>{Math.round(endWith * 100)}%</strong>
          </span>
        )}
      </div>
      {interactive && (
        <div className="row wrap" style={{ marginTop: 8 }}>
          <button
            className="btn small"
            disabled={reviews.length >= 6}
            onClick={() => {
              const last = Math.max(0, ...reviews)
              setReviews([...reviews, Math.min(horizon - 1, Math.max(1, Math.round(last * 2) || 1))])
            }}
          >
            Add review
          </button>
          <button className="btn small" disabled={!reviews.length} onClick={() => setReviews(reviews.slice(0, -1))}>
            Remove review
          </button>
          <span className="tiny muted">Drag the dots along the bottom, or use arrow keys.</span>
        </div>
      )}
    </div>
  )
}
