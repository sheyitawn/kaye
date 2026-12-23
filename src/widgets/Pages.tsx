import { useMemo, useState } from 'react'
import type { Pt } from '../engine/plotModels'
import { changed, pagesSolved, ranks, sameLink, toggle, type PagesSetup } from '../engine/wander'
import { Goal } from './Goal'
import { link } from './links'
import { num, Sliders } from './Sliders'

const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']
const [W, H] = [340, 250]

/** Pages and their links. Tap one page and then another to set or remove the link between them. */
export function Pages({ params }: { params: PagesSetup }) {
  const { names, follow } = params
  const [links, setLinks] = useState(params.links)
  const [f, setF] = useState(follow.value)
  const [from, setFrom] = useState<number>()
  const r = useMemo(() => ranks(names.length, links, f), [names, links, f])
  const at = params.at.map((p): Pt => [42 + p[0] * (W - 84), 42 + (1 - p[1]) * (H - 84)])
  const size = (i: number) => 11 + 34 * Math.sqrt(r[i]) * 0.9
  const tap = (i: number) => {
    if (from === undefined) setFrom(i)
    else { if (from !== i) setLinks(toggle(links, [from, i])); setFrom(undefined) }
  }
  const order = names.map((_, i) => i).sort((a, b) => r[b] - r[a])
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`${names.length} pages and their links`}>
        {links.map(([i, j]) => {
          const d = link(at[i], at[j], size(i), size(j), links.some((l) => sameLink(l, [j, i])) ? 8 : 0)
          const mine = !params.links.some((l) => sameLink(l, [i, j]))
          return (
            <g key={`${i}-${j}`}>
              <path d={d.line} fill="none" stroke={mine ? DOT : 'var(--ink-3)'} strokeWidth={mine ? 2.8 : 1.6} />
              <path d={d.head} fill={mine ? DOT : 'var(--ink-3)'} />
            </g>
          )
        })}
        {names.map((n, i) => (
          <g key={n} role="button" tabIndex={0} aria-pressed={from === i} aria-label={from === undefined ? `Link from ${n}` : `Link from ${names[from]} to ${n}`} style={{ cursor: 'pointer' }} onClick={() => tap(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i) } }}>
            <circle cx={at[i][0]} cy={at[i][1]} r={Math.max(24, size(i))} fill="transparent" />
            <circle cx={at[i][0]} cy={at[i][1]} r={size(i)} fill="var(--surface)" stroke={from === i ? DOT : ON} strokeWidth={from === i ? 4 : 2} />
            <circle cx={at[i][0]} cy={at[i][1]} r={size(i)} fill={ON} fillOpacity={0.24} />
            <text x={at[i][0]} y={at[i][1] + 4.5} textAnchor="middle" className="svg-text" fontSize={14} fontWeight={800}>
              {n}
            </text>
          </g>
        ))}
      </svg>
      <p className="small center muted" style={{ margin: '2px 0 6px', minHeight: '1.4em' }}>
        {from === undefined ? 'Tap a page, then the page it should link to.' : `From ${names[from]} to …? Tap a page.`}
      </p>
      <Sliders sliders={[{ param: 'f', label: 'Follows a link (otherwise: any page)', ...follow }]} values={{ f }} onChange={(v) => setF(v.f)} />
      <div className="row center">
        <button type="button" className="btn small ghost" onClick={() => { setLinks(params.links); setFrom(undefined); setF(follow.value) }}>
          Start again
        </button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={pagesSolved(params, links, f)} />
        <div>
          {order.map((i) => (
            <span key={i}>
              {names[i]} <b style={{ color: ON }}>{num(r[i], 3)}</b>
            </span>
          ))}
        </div>
        <div>
          <span>
            links changed <b style={{ color: DOT }}>{changed(params, links)}</b>
          </span>
        </div>
      </div>
    </div>
  )
}
