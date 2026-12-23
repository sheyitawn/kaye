import { useState } from 'react'
import { spreadsTo, suspectsAhead, suspectsPick, suspectsRight, suspectsSolved, suspectsStart, type SuspectsSetup } from '../engine/kalman'
import { Goal } from './Goal'
import { num } from './Sliders'

export type SuspectsParams = SuspectsSetup & { /** Draw the gate. */ show?: boolean }
const W = 340
const PAD = 8

/** Spots on a radar, seen from above. Which one is the boat? You tap it, and the filter takes it in. */
export function Suspects({ params }: { params: SuspectsParams }) {
  const { view, looks, gate, show } = params
  const [s, setS] = useState(() => suspectsStart(params))
  const k = (W - 2 * PAD) / (view.x[1] - view.x[0])
  const H = (view.y[1] - view.y[0]) * k + 2 * PAD
  const X = (v: number) => PAD + (v - view.x[0]) * k
  const Y = (v: number) => H - PAD - (v - view.y[0]) * k
  const turn = s.picks.length
  const done = turn === looks.length
  const a = suspectsAhead(params, s)
  const pick = (i: number) => setS(suspectsPick(params, s, i))
  const path = s.line.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join('')
  const step = [10, 20, 50, 100].find((v) => v * k > 34) ?? 100
  const grid = (w: [number, number]) => Array.from({ length: Math.floor(w[1] / step) - Math.ceil(w[0] / step) + 1 }, (_, i) => (Math.ceil(w[0] / step) + i) * step)
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={done ? 'All looks are done' : `Look ${turn + 1} of ${looks.length}: ${looks[turn].length} spots`}>
        <g stroke="var(--line)" strokeWidth={1}>{grid(view.x).map((v) => <path key={`x${v}`} d={`M${X(v)},${PAD}V${H - PAD}`} />)}{grid(view.y).map((v) => <path key={`y${v}`} d={`M${PAD},${Y(v)}H${W - PAD}`} />)}</g>
        <path d={`M${PAD + 6},${H - PAD - 8}h${step * k}m0,-4v8m${-step * k},-8v8`} stroke="var(--ink-3)" strokeWidth={1.6} fill="none" />
        <text x={PAD + 6 + (step * k) / 2} y={H - PAD - 13} textAnchor="middle" className="svg-text halo" fontSize={10}>{step} m</text>
        {looks.slice(0, turn).map((spots, t) => spots.map(([x, y], i) => <circle key={`${t}-${i}`} cx={X(x)} cy={Y(y)} r={3} fill={i === s.picks[t] ? 'var(--plot-1)' : 'var(--ink-3)'} fillOpacity={i === s.picks[t] ? 0.9 : 0.35} />))}
        <path d={path} fill="none" stroke="var(--plot-1)" strokeWidth={2.4} strokeLinejoin="round" />
        {!done && (
          <>
            {show && <circle cx={X(a.at[0])} cy={Y(a.at[1])} r={gate * a.spread * k} fill="var(--plot-1)" fillOpacity={0.12} stroke="var(--plot-1)" strokeWidth={1.8} strokeDasharray="5 4" />}
            <path d={`M${X(a.at[0]) - 5},${Y(a.at[1])}h10m-5,-5v10`} stroke="var(--plot-1)" strokeWidth={2} />
            {looks[turn].map((spot, i) => (
              <g key={i} tabIndex={0} role="button" className="board-handle" aria-label={`Spot ${i + 1}, ${num(spreadsTo(params, s, spot), 1)} spreads away`} onClick={() => pick(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i) } }}>
                <circle cx={X(spot[0])} cy={Y(spot[1])} r={17} fill="transparent" />
                <circle cx={X(spot[0])} cy={Y(spot[1])} r={7} fill="var(--plot-2)" stroke="var(--surface)" strokeWidth={2} />
              </g>
            ))}
          </>
        )}
      </svg>
      <p className="small center muted" style={{ margin: '4px 0 6px' }}>{done ? `${suspectsRight(params, s)} of ${looks.length} looks were right.` : `Look ${turn + 1} of ${looks.length}. The cross is where the filter expects the boat. Tap the spot that is the boat.`}</p>
      <div className="row center" style={{ gap: 8 }}>
        <button type="button" className="btn small" disabled={done} onClick={() => pick(-1)}>None of them</button>
        <button type="button" className="btn small ghost" disabled={!turn} onClick={() => setS(suspectsStart(params))}>Start again</button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={suspectsSolved(params, s)} />
        {show && !done && <div>{looks[turn].length > 0 && <span>spreads away <b>{looks[turn].map((spot) => num(spreadsTo(params, s, spot), 1)).join(', ')}</b></span>}</div>}
      </div>
    </div>
  )
}
