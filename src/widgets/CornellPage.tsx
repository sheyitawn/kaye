export interface CornellParams {
  labels?: boolean
}

export const CORNELL_REGIONS = [
  { id: 'header', name: 'Top strip', label: 'Page ID · topic · date' },
  { id: 'cue', name: 'Left column', label: 'Cue questions' },
  { id: 'notes', name: 'Right column', label: 'Notes' },
  { id: 'summary', name: 'Bottom strip', label: '3-line summary from memory' },
] as const

export type RegionMark = 'selected' | 'correct' | 'wrong'

/** A Cornell notes page. With onRegion, regions become tappable (for the label step). */
export function CornellPage({
  params,
  onRegion,
  marks = {},
}: {
  params: CornellParams
  onRegion?: (id: string) => void
  marks?: Record<string, RegionMark>
}) {
  const showLabels = params.labels ?? true
  const W = 300
  const H = 380
  const rects: Record<string, { x: number; y: number; w: number; h: number }> = {
    header: { x: 10, y: 10, w: 280, h: 40 },
    cue: { x: 10, y: 50, w: 88, h: 250 },
    notes: { x: 98, y: 50, w: 192, h: 250 },
    summary: { x: 10, y: 300, w: 280, h: 70 },
  }
  const fill = (id: string) => {
    const m = marks[id]
    if (m === 'correct') return 'var(--good-soft)'
    if (m === 'wrong') return 'var(--bad-soft)'
    if (m === 'selected') return 'var(--info-soft)'
    return 'transparent'
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role={onRegion ? 'group' : 'img'} aria-label="Cornell notes page" style={{ maxWidth: 360, margin: '0 auto' }}>
      <rect x={4} y={4} width={W - 8} height={H - 8} rx={8} fill="var(--surface)" stroke="var(--line)" strokeWidth={2} />
      {Array.from({ length: 11 }, (_, i) => (
        <line key={i} x1={104} x2={284} y1={72 + i * 21} y2={72 + i * 21} stroke="var(--line)" strokeWidth={1} />
      ))}
      {CORNELL_REGIONS.map((r) => {
        const b = rects[r.id]
        return (
          <g key={r.id}>
            <rect
              x={b.x}
              y={b.y}
              width={b.w}
              height={b.h}
              fill={fill(r.id)}
              stroke={marks[r.id] ? 'var(--ink-3)' : 'none'}
              rx={4}
              tabIndex={onRegion ? 0 : undefined}
              role={onRegion ? 'button' : undefined}
              aria-label={onRegion ? r.name : undefined}
              style={{ cursor: onRegion ? 'pointer' : 'default' }}
              onClick={() => onRegion?.(r.id)}
              onKeyDown={(e) => {
                if (onRegion && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault()
                  onRegion(r.id)
                }
              }}
            />
          </g>
        )
      })}
      <line x1={10} x2={290} y1={50} y2={50} stroke="var(--ink-3)" strokeWidth={1.6} />
      <line x1={98} x2={98} y1={50} y2={300} stroke="var(--bad)" strokeWidth={1.6} />
      <line x1={10} x2={290} y1={300} y2={300} stroke="var(--ink-3)" strokeWidth={1.6} />
      {showLabels && (
        <g pointerEvents="none">
          <text x={150} y={35} textAnchor="middle" fontSize={12} className="svg-text" fontWeight={600}>
            A-12 · Kalman gain · 6 Jan
          </text>
          <text x={54} y={80} textAnchor="middle" fontSize={11} className="svg-text" fontWeight={700}>
            Cues
          </text>
          {['Why does', 'K shrink?', '', 'What is', 'P?'].map((t, i) => (
            <text key={i} x={18} y={104 + i * 16} fontSize={10} fill="var(--info)">
              {t}
            </text>
          ))}
          <text x={194} y={66} textAnchor="middle" fontSize={11} className="svg-text" fontWeight={700}>
            Notes
          </text>
          <text x={150} y={325} textAnchor="middle" fontSize={11} className="svg-text" fontWeight={700}>
            Summary, written from memory
          </text>
          {[0, 1, 2].map((i) => (
            <line key={i} x1={24} x2={276} y1={340 + i * 11} y2={340 + i * 11} stroke="var(--line)" />
          ))}
        </g>
      )}
      {!showLabels &&
        onRegion &&
        CORNELL_REGIONS.map((r) => {
          const b = rects[r.id]
          return (
            <text key={r.id} x={b.x + b.w / 2} y={b.y + b.h / 2 + 4} textAnchor="middle" fontSize={11} fill="var(--ink-3)" pointerEvents="none">
              {marks[r.id] ? '●' : '?'}
            </text>
          )
        })}
    </svg>
  )
}
