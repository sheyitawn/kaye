import { useState, type ReactNode } from 'react'
import { leavesOf, treeSolved, type Branch, type TreeSetup } from '../engine/chance'
import { tidy } from './Graph'
import { Goal } from './Goal'

const W = 340
const ROW = 34
const ON = 'var(--plot-1)'

/** Step by step, everything that can happen. Tap the ends that belong to the event. */
export function Tree({ params }: { params: TreeSetup }) {
  const [picked, setPicked] = useState(params.start ?? [])
  const leaves = leavesOf(params.branches)
  const depth = Math.max(...leaves.map((l) => l.names.length))
  const wide = Array.from({ length: depth }, (_, d) => Math.max(...leaves.filter((l) => l.names.length > d).map((l) => l.names[d].length)) * 6.4 + 14)
  const tail = params.counted ? 6 : 44
  const gap = (W - 12 - tail - wide.reduce((a, b) => a + b, 0)) / depth
  const top = params.heads ? 22 : 6
  const starts = wide.map((_, d) => 12 + (d + 1) * gap + wide.slice(0, d).reduce((a, b) => a + b, 0))
  const H = top + leaves.length * ROW
  const solved = treeSolved(params, picked)
  const tap = (path: string) => setPicked(picked.includes(path) ? picked.filter((x) => x !== path) : [...picked, path])
  let row = 0
  const draw = (branches: Branch[], d: number, before: string): { y: number; body: ReactNode }[] =>
    branches.map((b) => {
      const path = before ? `${before}/${b.name}` : b.name
      const kids = b.then ? draw(b.then, d + 1, path) : []
      const y = kids.length ? (kids[0].y + kids.at(-1)!.y) / 2 : top + (row++ + 0.5) * ROW
      const on = picked.some((p) => p === path || p.startsWith(`${path}/`))
      const x = starts[d]
      const color = on ? ON : 'var(--edge)'
      const p = b.show ?? (b.p === undefined ? '' : tidy(b.p, 3))
      return {
        y,
        body: (
          <g key={path}>
            {b.then?.map((k, i) => {
              const inner = `${path}/${k.name}`
              const lit = picked.some((q) => q === inner || q.startsWith(`${inner}/`))
              return <path key={i} d={`M${x + wide[d]},${y}L${starts[d + 1]},${kids[i].y}`} stroke={lit ? ON : 'var(--edge)'} strokeWidth={lit ? 3 : 1.8} />
            })}
            {b.then?.map((k, i) => (
              <text key={i} x={(x + wide[d]) * 0.42 + starts[d + 1] * 0.58} y={y * 0.42 + kids[i].y * 0.58 + 3.5} textAnchor="middle" className="svg-text halo" fontSize={10.5} fontWeight={700}>
                {k.show ?? (k.p === undefined ? '' : tidy(k.p, 3))}
              </text>
            ))}
            {kids.map((k) => k.body)}
            {d === 0 && <path d={`M12,${H / 2 + top / 2}L${x},${y}`} stroke={color} strokeWidth={on ? 3 : 1.8} />}
            {d === 0 && (
              <text x={12 * 0.42 + x * 0.58} y={(H / 2 + top / 2) * 0.42 + y * 0.58 + 3.5} textAnchor="middle" className="svg-text halo" fontSize={10.5} fontWeight={700}>
                {p}
              </text>
            )}
            <g role={b.then ? undefined : 'checkbox'} aria-checked={b.then ? undefined : on} aria-label={b.then ? undefined : path.replaceAll('/', ', then ')} tabIndex={b.then ? undefined : 0} style={{ cursor: b.then ? undefined : 'pointer' }} onClick={b.then ? undefined : () => tap(path)} onKeyDown={b.then ? undefined : (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tap(path) } }}>
              {!b.then && <rect x={x - 6} y={y - ROW / 2} width={W - x + 6} height={ROW} fill="transparent" />}
              <rect x={x} y={y - 11} width={wide[d]} height={22} rx={8} fill={on && !b.then ? ON : 'var(--surface-2)'} fillOpacity={on && !b.then ? 0.6 : 1} stroke={color} strokeWidth={1.8} />
              <text x={x + wide[d] / 2} y={y + 4} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={800} style={{ fill: 'var(--ink)' }}>
                {b.name}
              </text>
            </g>
          </g>
        ),
      }
    })
  const body = draw(params.branches, 0, '')
  const chosen = leaves.filter((l) => picked.includes(l.path))
  const sum = chosen.reduce((t, l) => t + l.p, 0)
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H + 4}`} role="group" aria-label="A tree of everything that can happen. Tap the ends.">
        {params.heads?.map((h, d) => (
          <text key={h} x={starts[d] + wide[d] / 2} y={13} textAnchor="middle" className="svg-text" fontSize={10.5}>
            {h}
          </text>
        ))}
        {body.map((b) => b.body)}
        <circle cx={12} cy={H / 2 + top / 2} r={5} fill="var(--ink-2)" />
        {!params.counted &&
          leaves.map((l, i) => (
            <text key={l.path} x={W - 2} y={top + (i + 0.5) * ROW + 4} textAnchor="end" className="svg-text" fontSize={11} fontWeight={700} style={{ fill: picked.includes(l.path) ? ON : undefined }}>
              {tidy(l.p, 3)}
            </text>
          ))}
      </svg>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>
            {params.counted ? (
              <>
                <b style={{ color: ON }}>{chosen.length}</b> of {leaves.length} ends
              </>
            ) : (
              <>
                your ends together: <b style={{ color: ON }}>{tidy(sum, 3)}</b>
              </>
            )}
          </span>
        </div>
      </div>
    </div>
  )
}
