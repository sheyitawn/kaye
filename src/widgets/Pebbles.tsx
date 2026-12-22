import { useState } from 'react'
import { pebbleChance, pebblesSolved, type PebbleSetup } from '../engine/chance'
import { Goal } from './Goal'
import { num } from './Sliders'
import { tidy } from './Graph'

const W = 340
const FILL = 'var(--plot-1)'

/** All the outcomes as pebbles. Tap some to make an event, or learn something and see which are left. */
export function Pebbles({ params }: { params: PebbleSetup }) {
  const { names, mass, given } = params
  const [picked, setPicked] = useState(params.start ?? [])
  const [learned, setLearned] = useState(false)
  const solved = pebblesSolved(params, picked, learned)
  const cols = params.cols ?? Math.min(6, names.length)
  // With masses the pebbles differ in size, so the names stand below them.
  const [wide, name] = [mass ? Math.min(W / cols, 86) : Math.min(W / cols, 68), mass ? 17 : 0]
  const cell = Math.min(wide, 68)
  const left = (W - cols * wide) / 2
  const rows = Math.ceil(names.length / cols)
  const big = Math.max(...(mass ?? [1]))
  const now = pebbleChance(params, picked, learned)
  const size = Math.min(mass ? 12 : 14, cell / 3.1, (wide - (mass ? 3 : 10)) / (0.55 * Math.max(...names.map((n) => n.length))))
  const tap = (i: number) => !params.fixed && setPicked(picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i])
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${rows * (cell + name) + 4}`} role="group" aria-label="Every possible outcome as a pebble">
        {names.map((n, i) => {
          const [x, y] = [left + ((i % cols) + 0.5) * wide, 2 + Math.floor(i / cols) * (cell + name) + cell / 2]
          const [on, there] = [picked.includes(i), now.left.includes(i)]
          const r = (cell / 2 - 2.5) * (mass ? 0.5 + 0.5 * Math.sqrt(mass[i] / big) : 1)
          return (
            <g key={i} role="checkbox" tabIndex={params.fixed ? undefined : 0} aria-checked={on} aria-label={n} style={{ cursor: params.fixed ? undefined : 'pointer', transition: 'opacity 0.4s' }} opacity={there ? 1 : 0.16} onClick={() => tap(i)} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tap(i) } }}>
              <rect x={x - wide / 2} y={y - cell / 2} width={wide} height={cell + name} fill="transparent" />
              <circle cx={x} cy={y} r={r} fill={on ? FILL : 'var(--surface-2)'} fillOpacity={on ? 0.6 : 1} stroke={on ? FILL : 'var(--edge)'} strokeWidth={2} />
              <text x={x} y={mass ? y + cell / 2 + 12 : y + size * 0.36} textAnchor="middle" className="svg-text" fontSize={size} fontWeight={800} style={{ fill: 'var(--ink)' }}>
                {n}
              </text>
              {mass && (
                <text x={x} y={y + 4.5} textAnchor="middle" className="svg-text" fontSize={12} fontWeight={800} style={{ fill: 'var(--ink)' }}>
                  {tidy(there ? mass[i] / now.all : 0)}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      {given && (
        <div className="row center">
          <button type="button" className="btn small" aria-pressed={learned} onClick={() => setLearned(!learned)}>
            {learned ? 'Forget it again' : `Learn: ${given.text}`}
          </button>
        </div>
      )}
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>
            {mass ? (
              <>
                your event has the mass <b style={{ color: FILL }}>{tidy(now.hit / now.all)}</b> of 1
              </>
            ) : (
              <>
                your event: <b style={{ color: FILL }}>{now.hits.length}</b> of <b>{now.left.length}</b> {learned ? 'that are left ' : ''}= <b style={{ color: FILL }}>{num(now.hit / now.all, 3)}</b>
              </>
            )}
          </span>
        </div>
      </div>
    </div>
  )
}
