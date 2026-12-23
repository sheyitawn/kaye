import { useState } from 'react'
import { huntAt, huntSolved, type HuntSetup } from '../engine/food'
import { Goal } from './Goal'

/** A list of ingredients. Tap the words that give the food away. */
export function Hunt({ params: p }: { params: HuntSetup }) {
  const [taps, setTaps] = useState<number[]>([]), h = huntAt(p, taps), last = taps.at(-1), solved = huntSolved(p, taps)
  return (
    <div className="plot">
      <div className="hunt" role="group" aria-label={p.ask}>
        {p.words.map((w, i) => <button key={i} type="button" data-state={taps.includes(i) ? (w.hit ? 'hit' : 'miss') : undefined} aria-pressed={taps.includes(i)} onClick={() => setTaps((o) => [...o.filter((k) => k !== i), i])}>{w.t}</button>)}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={{ text: p.ask }} solved={solved} />
        <div><span>found <b>{h.found}</b> of {h.all}</span>{h.wrong > 0 && <span>beside it <b>{h.wrong}</b></span>}</div>
        {last !== undefined && <div><span><b>{p.words[last].t}</b>: {p.words[last].why ?? (p.words[last].hit ? 'yes, that’s one.' : 'no, any kitchen has that.')}</span></div>}
        {solved && p.done && <div><span>{p.done}</span></div>}
      </div>
    </div>
  )
}
