import { useState } from 'react'
import { lineOf, loudAt, votes, voteSolved, type VoteSetup } from '../engine/swarm'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type VoteParams = Omit<VoteSetup, 'sliders'> & { sliders?: Slider[]; unit?: string }
const [ON, TWO] = ['var(--plot-1)', 'var(--plot-2)']

/** Dots, most of them on one line. Either two dots lay the line and the rest votes, or all pull and the loud ones are turned down. */
export function Vote({ params }: { params: VoteParams }) {
  const { dots, x, y, tol, mode, names, unit = 'm' } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [pick, setPick] = useState<number[]>([])
  const [log, setLog] = useState<number[]>([])
  const two = pick.length === 2 ? ([pick[0], pick[1]] as [number, number]) : null
  const loud = mode === 'loud' ? loudAt(params, set) : null
  const line = loud ? loud.line : two ? lineOf(dots[two[0]], dots[two[1]]) : null
  const yes = line && !loud ? votes(params, line) : null
  const most = loud ? Math.max(...loud.w) : 1
  const tap = (i: number) => {
    if (loud || (pick.length === 1 && pick[0] === i)) return
    const next = pick.length === 1 && dots[pick[0]][0] !== dots[i][0] ? [pick[0], i] : [i]
    setPick(next)
    if (next.length === 2) setLog([...log, votes(params, lineOf(dots[next[0]], dots[next[1]])).filter(Boolean).length])
  }
  const run = (l: [number, number], up = 0) => x.map((v): Pt => [v, l[0] + l[1] * v + up])
  return (
    <div className="plot">
      <Graph x={x} y={y} h={240} xLabel={names[0]} yLabel={names[1]} label={line ? `Height ${num(line[0], 1)}, slope ${num(line[1], 2)}` : 'Tap two dots'}>
        {(g) => (
          <g>
            {line && !loud && <path d={`${g.path(run(line, tol))}${g.path(run(line, -tol).reverse()).replace('M', 'L')}Z`} fill={ON} fillOpacity={0.16} />}
            {loud && <path d={g.path(run(loud.past[0]))} stroke="var(--ink-3)" strokeWidth={1.8} strokeDasharray="5 5" fill="none" />}
            {line && <path d={g.path(run(line))} stroke={ON} strokeWidth={2.6} fill="none" />}
            {dots.map((d, i) => (
              <g key={i} role={loud ? undefined : 'button'} tabIndex={loud ? undefined : 0} aria-label={loud ? undefined : `Dot ${i + 1}`} style={{ cursor: loud ? undefined : 'pointer', outline: 'none' }} onClick={() => tap(i)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), tap(i))}>
                <circle cx={g.x(d[0])} cy={g.y(d[1])} r={13} fill="transparent" />
                <circle cx={g.x(d[0])} cy={g.y(d[1])} r={loud ? 2 + 5 * Math.sqrt(loud.w[i] / most) : pick.includes(i) ? 7.5 : 5} fill={loud ? TWO : pick.includes(i) ? 'var(--ink)' : yes?.[i] ? ON : 'var(--ink-3)'} stroke="var(--surface)" strokeWidth={1.5} />
              </g>
            ))}
          </g>
        )}
      </Graph>
      <div className="plot-legend">
        {loud ? <><span><i style={{ background: TWO, borderRadius: 9, width: 8, height: 8 }} />dots, larger if they weigh more</span><span><i style={{ background: ON }} />line now</span><span><i style={{ background: 'var(--ink-3)' }} />plain squares (dashed)</span></> : <><span><i style={{ background: 'var(--ink)', borderRadius: 9, width: 8, height: 8 }} />your two</span><span><i style={{ background: ON, borderRadius: 9, width: 8, height: 8 }} />votes for the line</span></>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={voteSolved(params, set, two, log.length)} />
        <div>
          {loud ? <span>line is off by up to <b>{num(loud.off, 2)} {unit}</b></span> : yes ? <span>votes <b>{yes.filter(Boolean).length} of {dots.length}</b></span> : <span>{pick.length ? 'And a second one.' : 'Tap two dots.'}</span>}
          {!loud && log.length > 0 && <span>tries <b>{log.length}</b>, best so far <b>{Math.max(...log)}</b></span>}
          {line && <span>slope <b>{num(line[1], 2)}</b></span>}
        </div>
      </div>
    </div>
  )
}
