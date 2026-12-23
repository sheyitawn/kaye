import { useState } from 'react'
import { claimAt, claimSolved, claimStart, type ClaimSetup } from '../engine/studies'
import { Goal } from './Goal'

/** Build a sentence from pieces. Could a study show that it's wrong? */
export function Claim({ params: p }: { params: ClaimSetup }) {
  const [pick, setPick] = useState(() => claimStart(p)), [last, setLast] = useState<number>(), c = claimAt(p, pick), solved = claimSolved(p, pick), told = last === undefined ? undefined : p.slots[last].options[pick[last]]
  return (
    <div className="plot">
      <p className="claim-line" aria-live="polite">“{c.text}”</p>
      {p.slots.map((s, i) => (
        <div key={s.label} className="claim-slot" role="group" aria-label={s.label}>
          <span className="small">{s.label}</span>
          <div className="chips">{s.options.map((o, k) => <button key={k} type="button" className="chip" aria-pressed={pick[i] === k} onClick={() => { setPick((a) => a.map((v, j) => (j === i ? k : v))); setLast(i) }}>{o.t}</button>)}</div>
        </div>
      ))}
      <div className="plot-read" aria-live="polite">
        <Goal goal={{ text: p.ask }} solved={solved} />
        <div><span>pieces that hold <b>{c.ok}</b> of {c.all}</span></div>
        {told && <div><span>{told.why}</span></div>}
        {solved && p.done && <div><span>{p.done}</span></div>}
      </div>
    </div>
  )
}
