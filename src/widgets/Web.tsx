import { useState } from 'react'
import { webFull, webMay, webSolved, webStart, webTake, type WebSetup, type WebState } from '../engine/drawmap'
import { mapper } from './Board'
import { Goal } from './Goal'
import { num } from './Sliders'

export type WebParams = WebSetup & { /** The table beside it. */ table?: boolean; read?: ('added' | 'work' | 'full')[] }

/** Poses and landmarks with springs between them. Tap one to take it out: its neighbours get tied to each other. */
export function Web({ params }: { params: WebParams }) {
  const { nodes, read = ['added'] } = params, [past, setPast] = useState<WebState[]>(() => [webStart(params)]), q = past.at(-1)!, m = mapper(10)
  const here = nodes.map((_, i) => i).filter((i) => !q.gone.includes(i)), take = (i: number) => webMay(params, i) && here.length > 1 && setPast([...past, webTake(q, i)])
  const isFresh = ([a, b]: [number, number]) => q.fresh.some(([c, d]) => (a === c && b === d) || (a === d && b === c)), c = Math.min(22, 190 / here.length)
  const tied = (i: number, j: number) => i === j || q.links.some(([a, b]) => (a === i && b === j) || (a === j && b === i))
  const say = { added: ['springs added', String(q.added)], work: ['steps of arithmetic', String(q.work)], full: ['table filled', `${num(webFull(params, q), 0)}%`] } as const
  return (
    <div className="plot">
      <svg viewBox="0 0 340 250" role="group" aria-label={`${here.length} left, ${q.links.length} springs`}>
        <g transform="translate(0 -45)">
          {q.links.map(([a, b]) => <path key={`${a} ${b}`} d={`M${m.x(nodes[a].at[0])},${m.y(nodes[a].at[1])}L${m.x(nodes[b].at[0])},${m.y(nodes[b].at[1])}`} stroke={isFresh([a, b]) ? 'var(--plot-3)' : 'var(--ink-3)'} strokeWidth={isFresh([a, b]) ? 3.4 : 2} strokeDasharray={isFresh([a, b]) ? undefined : '1 0'} />)}
          {nodes.map((k, i) => {
            const [x, y] = [m.x(k.at[0]), m.y(k.at[1])], gone = q.gone.includes(i), can = !gone && webMay(params, i) && here.length > 1
            return (
              <g key={k.name} role={can ? 'button' : undefined} tabIndex={can ? 0 : undefined} aria-label={can ? `Take out ${k.name}` : undefined} style={{ cursor: can ? 'pointer' : undefined }} opacity={gone ? 0.25 : 1} onClick={() => can && take(i)} onKeyDown={(e) => { if (can && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); take(i) } }}>
                <circle cx={x} cy={y} r={22} fill="transparent" />
                {k.kind === 'pose' ? <circle cx={x} cy={y} r={13} fill={gone ? 'none' : 'var(--plot-1)'} stroke="var(--plot-1)" strokeWidth={1.6} strokeDasharray={gone ? '3 3' : undefined} /> : <rect x={x - 12} y={y - 12} width={24} height={24} rx={4} fill={gone ? 'none' : 'var(--ink)'} stroke="var(--ink)" strokeWidth={1.6} strokeDasharray={gone ? '3 3' : undefined} />}
                <text x={x} y={y + 4.5} textAnchor="middle" fontSize={12} fontWeight={800} style={{ fill: gone ? 'var(--ink-3)' : 'var(--surface)' }}>{k.name}</text>
              </g>
            )
          })}
        </g>
      </svg>
      {params.table && (
        <svg viewBox={`0 0 340 ${here.length * c + 26}`} role="img" aria-label={`The table is ${num(webFull(params, q), 0)} percent full`}>
          <g transform={`translate(${(340 - here.length * c) / 2} 20)`}>
            {here.map((i, a) => <g key={i}><text x={(a + 0.5) * c} y={-6} textAnchor="middle" className="svg-text" fontSize={10}>{nodes[i].name}</text><text x={-6} y={(a + 0.5) * c + 4} textAnchor="end" className="svg-text" fontSize={10}>{nodes[i].name}</text></g>)}
            {here.flatMap((i, a) => here.map((j, b) => <rect key={`${i} ${j}`} x={b * c + 0.8} y={a * c + 0.8} width={c - 1.6} height={c - 1.6} rx={2} fill={i === j ? 'var(--plot-1)' : isFresh([i, j]) ? 'var(--plot-3)' : tied(i, j) ? 'var(--ink-3)' : 'var(--line)'} fillOpacity={tied(i, j) ? 0.9 : 0.4} />))}
          </g>
        </svg>
      )}
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)', borderRadius: 9, width: 8, height: 8 }} />pose of the boat</span>
        <span><i style={{ background: 'var(--ink)', width: 8, height: 8 }} />landmark</span>
        <span><i style={{ background: 'var(--plot-3)' }} />new spring</span>
      </div>
      <div className="row center" style={{ gap: 8 }}>
        <button type="button" className="btn small ghost" disabled={past.length < 2} onClick={() => setPast(past.slice(0, -1))}>One step back</button>
        <button type="button" className="btn small ghost" disabled={past.length < 2} onClick={() => setPast(past.slice(0, 1))}>From the start</button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={webSolved(params, q)} />
        <div>
          <span>left <b>{here.length}</b></span>
          <span>springs <b>{q.links.length}</b></span>
          {read.map((k) => <span key={k}>{say[k][0]} <b>{say[k][1]}</b></span>)}
        </div>
      </div>
    </div>
  )
}
