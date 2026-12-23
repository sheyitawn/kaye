import { useState } from 'react'
import { climb, ladderSolved, MOVES, omega, rungCode, RUNGS, type LadderSetup, type Move, type Rung } from '../engine/fat'
import { Goal } from './Goal'

const SAY: Record<Move, string> = { longer: '2 carbons longer', at9: 'double bond at 9', at6: 'double bond at 6', at5: 'double bond at 5' }
const show = (r: Rung) => rungCode(r).replace('n-', 'n−')
/** Your own enzymes: they lengthen at the acid end and put in double bonds near it. The far end never changes. */
export function Ladder({ params: p }: { params: LadderSetup }) {
  const [path, setPath] = useState([p.from]), r = path.at(-1)!, w = omega(r), step = 13.8, x = (k: number) => 24 + (r.c - k) * step, y = (k: number) => ((r.c - k) % 2 ? 44 : 58), solved = ladderSolved(p, path)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 100" role="img" aria-label={`${r.c} carbons, double bonds at ${r.at.join(', ') || 'none'} counted from the acid end`}>
        <path d={Array.from({ length: r.c }, (_, i) => `${i ? 'L' : 'M'}${x(r.c - i)},${y(r.c - i)}`).join('')} fill="none" stroke="var(--plot-1)" strokeWidth={3.2} strokeLinejoin="round" />
        {r.at.map((a) => <path key={a} d={`M${x(a + 1)},${y(a + 1) + 6}L${x(a)},${y(a) + 6}`} stroke="var(--plot-2)" strokeWidth={3} strokeLinecap="round" />)}
        {r.at.map((a) => <text key={a} x={x(a)} y={82} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={700}>{a}</text>)}
        {w > 0 && <><path d={`M${x(r.c)},28V22H${x(r.c - w + 1)}V28`} fill="none" stroke="var(--ink-2)" strokeWidth={1.5} /><text x={(x(r.c) + x(r.c - w + 1)) / 2} y={15} textAnchor="middle" className="svg-text" fontSize={11.5} fontWeight={700}>{w} from the far end</text></>}
        <circle cx={x(1) + 13} cy={y(1)} r={10} fill="var(--red)" /><text x={x(1) + 13} y={y(1) + 3.6} textAnchor="middle" fontSize={9.5} fontWeight={800} fill="#fff">acid</text>
      </svg>
      <p className="center small" style={{ margin: '4px 0 0' }}>{path.map(show).join(' → ')}</p>
      <p className="center" style={{ margin: '2px 0 0' }}><strong>{RUNGS[rungCode(r)] ?? 'a step on the way'}</strong></p>
      <div className="chips" style={{ margin: '10px 0' }} role="group" aria-label="What an enzyme may do next">{MOVES.map((m) => { const next = climb(r, m); return <button key={m} type="button" className="chip" disabled={!next} onClick={() => setPath([...path, next!])}>{SAY[m]}</button> })}</div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        <div><span>family <b>{w ? `omega-${w}` : 'none'}</b></span><span>steps <b>{path.length - 1}{p.most ? ` of ${p.most}` : ''}</b></span></div>
      </div>
      <button type="button" className="btn small ghost" style={{ marginTop: 10 }} disabled={path.length < 2} onClick={() => setPath(path.slice(0, -1))}>One step back</button>
    </div>
  )
}
