export interface FlowParams {
  steps?: string[]
  loop?: boolean
}

/** Steps top to bottom with arrows; an optional loop arrow back to the start. */
export function Flow({ params }: { params: FlowParams }) {
  const steps = params.steps ?? []
  const W = 340
  const boxW = params.loop ? 250 : 300
  const boxH = 40
  const gap = 22
  const x0 = (W - boxW) / 2 - (params.loop ? 20 : 0)
  const H = steps.length * boxH + (steps.length - 1) * gap + 8
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${steps.join(', then ')}${params.loop ? ', then back to the start' : ''}`}>
      <defs>
        <marker id="flow-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--ink-3)" />
        </marker>
      </defs>
      {steps.map((s, i) => {
        const y = 4 + i * (boxH + gap)
        return (
          <g key={i}>
            <rect x={x0} y={y} width={boxW} height={boxH} rx={10} fill={i === 0 ? 'var(--primary-soft)' : 'var(--surface-2)'} stroke="var(--line)" />
            <text x={x0 + 14} y={y + 25} fontSize={13} className="svg-text" fontWeight={600}>
              {i + 1}. {s}
            </text>
            {i < steps.length - 1 && (
              <line x1={x0 + boxW / 2} x2={x0 + boxW / 2} y1={y + boxH} y2={y + boxH + gap - 2} stroke="var(--ink-3)" strokeWidth={1.6} markerEnd="url(#flow-arrow)" />
            )}
          </g>
        )
      })}
      {params.loop && steps.length > 1 && (
        <path
          d={`M${x0 + boxW},${H - 4 - boxH / 2} H${x0 + boxW + 30} V${4 + boxH / 2} H${x0 + boxW + 4}`}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={1.6}
          markerEnd="url(#flow-arrow)"
        />
      )}
    </svg>
  )
}
