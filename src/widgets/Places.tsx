import { useState } from 'react'
import { placesSolved, routeLong, wayLong, wayOf, type PlacesSetup } from '../engine/drawmap'
import { mapper } from './Board'
import { Goal } from './Goal'

export type PlacesParams = PlacesSetup

/** A map of places and ways. Tap the next place to go there. */
export function Places({ params }: { params: PlacesParams }) {
  const { places, ways, from, to } = params, [route, setRoute] = useState<number[]>([from]), m = mapper(10), here = route.at(-1)!
  const next = (i: number) => i !== here && wayOf(params, here, i) >= 0, used = (w: number) => route.slice(1).some((b, i) => wayOf(params, route[i], b) === w)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 280" role="group" aria-label={`Route so far: ${route.map((i) => places[i].name).join(', ')}`}>
        <g transform="translate(0 -30)">
          {ways.map(([a, b], w) => {
            const [x, y, u, v] = [m.x(places[a].at[0]), m.y(places[a].at[1]), m.x(places[b].at[0]), m.y(places[b].at[1])], shut = params.shut?.includes(w)
            return (
              <g key={w}>
                <path d={`M${x},${y}L${u},${v}`} stroke={used(w) ? 'var(--plot-1)' : 'var(--ink-3)'} strokeWidth={used(w) ? 5 : 2} strokeOpacity={shut ? 0.35 : 1} strokeDasharray={shut ? '4 5' : undefined} />
                <rect x={(x + u) / 2 - 17} y={(y + v) / 2 - 9} width={34} height={17} rx={5} fill="var(--surface)" />
                <text x={(x + u) / 2} y={(y + v) / 2 + 4} textAnchor="middle" className="svg-text" fontSize={11}>{shut ? 'shut' : wayLong(params, w)}</text>
              </g>
            )
          })}
          {places.map((q, i) => {
            const [x, y] = [m.x(q.at[0]), m.y(q.at[1])], can = next(i), on = route.includes(i)
            return (
              <g key={q.name} role={can ? 'button' : undefined} tabIndex={can ? 0 : undefined} aria-label={can ? `Go to ${q.name}` : undefined} style={{ cursor: can ? 'pointer' : undefined }} onClick={() => can && setRoute([...route, i])} onKeyDown={(e) => { if (can && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setRoute([...route, i]) } }}>
                <circle cx={x} cy={y} r={22} fill="transparent" />
                <circle cx={x} cy={y} r={14} fill={on ? 'var(--plot-1)' : 'var(--surface)'} stroke={can || on ? 'var(--plot-1)' : 'var(--ink-3)'} strokeWidth={i === here ? 4 : 2} />
                {i === to && <circle cx={x} cy={y} r={18.5} fill="none" stroke="var(--ink)" strokeWidth={1.6} strokeDasharray="3 3" />}
                <text x={x} y={y + 4.5} textAnchor="middle" fontSize={12} fontWeight={800} style={{ fill: on ? 'var(--surface)' : 'var(--ink)' }}>{q.name}</text>
              </g>
            )
          })}
        </g>
      </svg>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />your route</span>
        <span><i style={{ background: 'none', border: '1.6px dashed var(--ink)', borderRadius: 9, width: 9, height: 9 }} />where she has to go</span>
        <span>numbers: metres</span>
      </div>
      <div className="row center" style={{ gap: 8 }}>
        <button type="button" className="btn small ghost" disabled={route.length < 2} onClick={() => setRoute(route.slice(0, -1))}>One place back</button>
        <button type="button" className="btn small ghost" disabled={route.length < 2} onClick={() => setRoute([from])}>From the start</button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={placesSolved(params, route)} />
        <div>
          <span>route <b>{route.map((i) => places[i].name).join(' ')}</b></span>
          <span>long <b>{routeLong(params, route)} m</b></span>
        </div>
      </div>
    </div>
  )
}
