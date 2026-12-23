import { Fragment, useState } from 'react'
import { edges, given, jointSolved, unlinked, type JointSetup } from '../engine/numbers'
import { Goal } from './Goal'
import { tidy } from './Graph'

const ON = 'var(--plot-1)'

/** The chances of two numbers together. The edges are each one alone; tap a column to learn X and see what is left of Y. */
export function Joint({ params }: { params: JointSetup }) {
  const { x, y, tables } = params
  const [table, setTable] = useState(0)
  const [column, setColumn] = useState<number>()
  const m = tables[table].mass
  const e = edges(m)
  const now = column === undefined ? e.y : given(m, column)
  const solved = jointSolved(params, table, column)
  const top = Math.max(...tables.flatMap((t) => t.mass.flat()))
  const cell = { display: 'grid', placeItems: 'center', minHeight: 40, borderRadius: 8, fontWeight: 700, fontSize: 14, border: 0, color: 'var(--ink)' } as const
  const shade = (v: number) => `color-mix(in srgb, ${ON} ${Math.round((62 * v) / top)}%, var(--surface-2))`
  return (
    <div className="plot">
      {tables.length > 1 && (
        <div className="segmented" style={{ marginBottom: 12 }}>
          {tables.map((t, i) => (
            <button key={t.name} type="button" aria-pressed={i === table} onClick={() => setTable(i)}>
              {t.name}
            </button>
          ))}
        </div>
      )}
      <p className="small muted" style={{ margin: '0 0 6px' }}>
        Across: {x.name}. Down: {y.name}.
      </p>
      <div role="group" aria-label={`${x.name} across, ${y.name} down`} style={{ display: 'grid', gridTemplateColumns: `auto repeat(${x.at.length}, 1fr) auto`, gap: 4 }}>
        <span />
        {x.at.map((v, j) => (
          <button key={j} type="button" aria-pressed={column === j} aria-label={`${x.name}: ${v}`} className={`btn small${column === j ? '' : ' ghost'}`} style={{ padding: '6px 0', minWidth: 0 }} onClick={() => setColumn(column === j ? undefined : j)}>
            {v}
          </button>
        ))}
        <span className="small muted" style={{ ...cell, minHeight: 0, color: 'var(--ink-3)' }}>
          all
        </span>
        {m.map((row, i) => (
          <Fragment key={i}>
            <span className="small" style={{ ...cell, padding: '0 6px' }}>
              {y.at[i]}
            </span>
            {row.map((v, j) => (
              <span key={j} style={{ ...cell, background: shade(v), opacity: column === undefined || column === j ? 1 : 0.3, transition: 'opacity 0.2s' }}>
                {tidy(v, 3)}
              </span>
            ))}
            <span className="small" style={{ ...cell, padding: '0 6px', color: 'var(--ink-3)' }}>
              {tidy(e.y[i], 3)}
            </span>
          </Fragment>
        ))}
        <span className="small muted" style={{ ...cell, minHeight: 28, color: 'var(--ink-3)' }}>
          all
        </span>
        {e.x.map((v, j) => (
          <span key={j} className="small" style={{ ...cell, minHeight: 28, color: 'var(--ink-3)' }}>
            {tidy(v, 3)}
          </span>
        ))}
        <span className="small" style={{ ...cell, minHeight: 28, color: 'var(--ink-3)' }}>
          1
        </span>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>{column === undefined ? `${y.name}, nothing known:` : `${y.name}, once ${x.name} is ${x.at[column]}:`}</span>
        </div>
        <div>
          {now.map((v, i) => (
            <span key={i}>
              {y.at[i]}: <b style={{ color: ON }}>{tidy(v, 3)}</b>
            </span>
          ))}
        </div>
        {column !== undefined && (
          <div>
            <span>{unlinked(m) ? 'The same as before: independent.' : now.some((v, i) => Math.abs(v - e.y[i]) > 1e-9) ? 'Different from before: they are linked.' : 'This column changes nothing. Try another.'}</span>
          </div>
        )}
      </div>
    </div>
  )
}
