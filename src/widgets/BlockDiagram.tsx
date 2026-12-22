import { useState, type ReactNode } from 'react'
import type { RegionMark } from './CornellPage'
import { Inline } from '../ui/Rich'

interface Node {
  id: string
  /** Use \n for a second line. */
  label: string
  /** Centre, in a drawing 340 wide. */
  x: number
  y: number
  w?: number
  h?: number
  /** block: a box; sum: a circle where signals add; signal: text at the end of an arrow. */
  kind?: 'block' | 'sum' | 'signal'
  /** What to call it in answers, if the label doesn't say. */
  name?: string
  loop?: boolean
}
interface Edge {
  id?: string
  from: string
  to: string
  label?: string
  name?: string
  /** Corners on the way. */
  via?: [number, number][]
  /** Where the label goes, if not the middle of the longest stretch. */
  labelAt?: [number, number]
  /** Sign at a summing point. */
  sign?: '+' | '−'
  /** Part of the feedback path: gone when the loop is opened. */
  loop?: boolean
}
export interface BlockDiagramParams {
  height?: number
  nodes?: Node[]
  edges?: Edge[]
  /** Adds an open/closed switch, with a line on what each means. */
  toggle?: { closed: string; open: string }
  /** Walks through the diagram one part at a time. */
  trace?: { at: string[]; note: string }[]
}

/** Region ID → readable name, for label steps. */
export function regionNames(params: Record<string, unknown>): Record<string, string> {
  const p = params as BlockDiagramParams
  return Object.fromEntries([
    ...(p.nodes ?? []).map((n) => [n.id, n.name ?? n.label.replace(/\n/g, ' ')]),
    ...(p.edges ?? []).filter((e) => e.id).map((e) => [e.id!, e.name ?? e.label ?? e.id!]),
  ])
}

const size = (n: Node) => (n.kind === 'sum' ? { w: 26, h: 26 } : n.kind === 'signal' ? { w: n.w ?? 26, h: 20 } : { w: n.w ?? 72, h: n.h ?? 42 })

/** Where a line towards (tx, ty) leaves the node, square to its side. */
function exit(n: Node, tx: number, ty: number): [number, number] {
  const { w, h } = size(n)
  const dx = tx - n.x
  const dy = ty - n.y
  if (Math.abs(dy) < h / 2 && dx !== 0) return [n.x + Math.sign(dx) * (w / 2), ty]
  if (Math.abs(dx) < w / 2) return [tx, n.y + Math.sign(dy) * (h / 2)]
  return Math.abs(dx) >= Math.abs(dy) ? [n.x + Math.sign(dx) * (w / 2), n.y] : [n.x, n.y + Math.sign(dy) * (h / 2)]
}

function route(e: Edge, nodes: Map<string, Node>): [number, number][] {
  const a = nodes.get(e.from)
  const b = nodes.get(e.to)
  if (!a || !b) return []
  const via = e.via ?? []
  const first = via[0] ?? [b.x, b.y]
  const last = via[via.length - 1] ?? [a.x, a.y]
  return [exit(a, first[0], first[1]), ...via, exit(b, last[0], last[1])]
}

function middle(pts: [number, number][]): { x: number; y: number; flat: boolean } {
  let best = { x: 0, y: 0, flat: true, len: -1 }
  for (let i = 1; i < pts.length; i++) {
    const [p, q] = [pts[i - 1], pts[i]]
    const len = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (len > best.len) best = { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, flat: Math.abs(q[1] - p[1]) < 1, len }
  }
  return best
}

/** Boxes and arrows for control loops: open and close the loop, trace a signal, or tap to label. */
export function BlockDiagram({ params, onRegion, marks = {} }: { params: BlockDiagramParams; onRegion?: (id: string) => void; marks?: Record<string, RegionMark> }) {
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(-1)
  const nodes = params.nodes ?? []
  const edges = params.edges ?? []
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const H = params.height ?? 160
  const trace = params.trace ?? []
  const lit = new Set(at >= 0 ? trace[at].at : [])
  const names = regionNames(params as Record<string, unknown>)

  const look = (id: string | undefined, loop?: boolean) => {
    const m = id ? marks[id] : undefined
    const on = !!id && lit.has(id)
    return {
      fill: m === 'correct' ? 'var(--good-soft)' : m === 'wrong' ? 'var(--bad-soft)' : m === 'selected' ? 'var(--info-soft)' : on ? 'var(--primary-soft)' : 'var(--surface-2)',
      stroke: m === 'correct' ? 'var(--good)' : m === 'wrong' ? 'var(--bad)' : m === 'selected' ? 'var(--info)' : on ? 'var(--primary)' : 'var(--edge)',
      line: on ? 'var(--primary)' : 'var(--ink-3)',
      opacity: loop && open ? 0.18 : 1,
    }
  }
  const tap = (id: string, children: ReactNode, box: { x: number; y: number; w: number; h: number }) =>
    onRegion ? (
      <g
        role="button"
        tabIndex={0}
        aria-label={names[id]}
        style={{ cursor: 'pointer' }}
        onClick={() => onRegion(id)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          e.preventDefault()
          e.stopPropagation()
          onRegion(id)
        }}
      >
        {children}
        <rect x={box.x - box.w / 2} y={box.y - box.h / 2} width={box.w} height={box.h} fill="transparent" />
      </g>
    ) : (
      children
    )

  return (
    <div className="block-diagram">
      {params.toggle && (
        <div className="segmented" role="group" aria-label="Loop">
          <button aria-pressed={!open} onClick={() => setOpen(false)}>
            Closed loop
          </button>
          <button aria-pressed={open} onClick={() => setOpen(true)}>
            Open loop
          </button>
        </div>
      )}
      <svg viewBox={`0 0 340 ${H}`} role={onRegion ? 'group' : 'img'} aria-label={`Diagram: ${edges.map((e) => `${byId.get(e.from)?.name ?? byId.get(e.from)?.label} to ${byId.get(e.to)?.name ?? byId.get(e.to)?.label}`).join('; ')}`} style={{ touchAction: 'pan-y' }}>
        <defs>
          {(['ink-3', 'primary'] as const).map((c) => (
            <marker key={c} id={`bd-${c}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={`var(--${c})`} />
            </marker>
          ))}
        </defs>
        {edges.map((e, i) => {
          const pts = route(e, byId)
          if (!pts.length) return null
          const s = look(e.id, e.loop)
          const m = middle(pts)
          const [lx, ly] = e.labelAt ?? (m.flat ? [m.x, m.y - (onRegion && e.id ? 17 : 7)] : [m.x + 8, m.y + 4])
          const end = pts[pts.length - 1]
          const before = pts[pts.length - 2]
          const label = e.label ?? ''
          const marked = !!e.id && !!marks[e.id]
          return (
            <g key={i} opacity={s.opacity}>
              <path d={pts.map((p, j) => `${j ? 'L' : 'M'}${p[0]},${p[1]}`).join('')} fill="none" stroke={s.line} strokeWidth={s.line === 'var(--primary)' ? 3 : 1.8} strokeLinejoin="round" markerEnd={`url(#bd-${s.line === 'var(--primary)' ? 'primary' : 'ink-3'})`} />
              {e.sign && (
                <text x={end[0] + (before[0] < end[0] ? -7 : 13)} y={end[1] + (before[1] > end[1] ? 14 : -5)} className="svg-text" fontSize={13} textAnchor="middle">
                  {e.sign}
                </text>
              )}
              {label &&
                (e.id ? (
                  tap(
                    e.id,
                    <>
                      {(marked || onRegion) && <rect x={lx - label.length * 3.4 - 7} y={ly - 13} width={label.length * 6.8 + 14} height={18} rx={9} fill={marked ? s.fill : 'var(--surface)'} stroke={marked ? s.stroke : 'var(--edge)'} strokeDasharray={marked ? undefined : '3 3'} />}
                      <text x={lx} y={ly} className="svg-text" fontSize={12} textAnchor={m.flat || e.labelAt || onRegion ? 'middle' : 'start'}>
                        {label}
                      </text>
                    </>,
                    { x: lx, y: ly - 4, w: Math.max(40, label.length * 7 + 16), h: 36 },
                  )
                ) : (
                  <text x={lx} y={ly} className="svg-text" fontSize={12} textAnchor={m.flat || e.labelAt ? 'middle' : 'start'}>
                    {label}
                  </text>
                ))}
            </g>
          )
        })}
        {nodes.map((n) => {
          const s = look(n.id, n.loop)
          const { w, h } = size(n)
          const lines = n.label.split('\n')
          return (
            <g key={n.id} opacity={s.opacity}>
              {tap(
                n.id,
                <>
                  {n.kind === 'sum' ? (
                    <circle cx={n.x} cy={n.y} r={13} fill={s.fill} stroke={s.stroke} strokeWidth={2} />
                  ) : n.kind === 'signal' ? (
                    (marks[n.id] || lit.has(n.id)) && <rect x={n.x - w / 2 - 2} y={n.y - 11} width={w + 4} height={22} rx={11} fill={s.fill} stroke={s.stroke} />
                  ) : (
                    <rect x={n.x - w / 2} y={n.y - h / 2} width={w} height={h} rx={10} fill={s.fill} stroke={s.stroke} strokeWidth={2} />
                  )}
                  {lines.map((l, i) => (
                    <text key={i} x={n.x} y={n.y + 4 + (i - (lines.length - 1) / 2) * 14} textAnchor="middle" className="svg-text" fontSize={n.kind === 'signal' || n.kind === 'sum' ? 13 : 12}>
                      {l}
                    </text>
                  ))}
                </>,
                { x: n.x, y: n.y, w: Math.max(w, 40), h: Math.max(h, 40) },
              )}
            </g>
          )
        })}
      </svg>
      {params.toggle && <div className="caption">{open ? params.toggle.open : params.toggle.closed}</div>}
      {trace.length > 0 && !onRegion && (
        <div className="trace">
          {at >= 0 && (
            <p className="small" aria-live="polite">
              <strong>
                {at + 1}/{trace.length}
              </strong>{' '}
              <Inline text={trace[at].note} />
            </p>
          )}
          <button className="btn small" onClick={() => setAt(at + 1 >= trace.length ? -1 : at + 1)}>
            {at < 0 ? 'Trace it' : at + 1 < trace.length ? 'Next' : 'Clear'}
          </button>
        </div>
      )}
    </div>
  )
}
