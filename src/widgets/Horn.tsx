import { useState } from 'react'
import { heard, type HornSetup } from '../engine/road'
import { blast } from '../ui/sound'
import { Goal } from './Goal'

export type HornParams = HornSetup & { goal?: { text: string } }

/** A horn with two buttons: give the signal that fits. */
export function Horn({ params }: { params: HornParams }) {
  const { rounds } = params, [i, setI] = useState(0), [got, setGot] = useState(''), q = rounds[i], state = heard(q.blasts, got), right = state === 'right', last = i === rounds.length - 1
  const blow = (b: 'S' | 'L') => { if (right) return; blast(b === 'L' ? 1.5 : 0.35); setGot((state === 'wrong' ? '' : got) + b) }
  let x = 8
  return (
    <div className="plot">
      <p className="small" style={{ margin: 0 }}><b>{i + 1} of {rounds.length}.</b> {q.text}</p>
      <svg viewBox="0 0 340 46" role="img" aria-label={got ? `You gave: ${[...got].map((b) => (b === 'L' ? 'long' : 'short')).join(', ')}` : 'Nothing yet'}>
        <path d="M8,38H332" stroke="var(--line)" strokeWidth={1.4} />
        {[...got].map((b, k) => { const w = b === 'L' ? 62 : 15, at = x; x += w + 13; return <rect key={k} x={at} y={12} width={w} height={22} rx={5} fill={state === 'wrong' ? 'var(--ink-3)' : 'var(--plot-1)'} /> })}
      </svg>
      <div className="chips" style={{ justifyContent: 'center' }}>
        <button type="button" className="btn small" data-sound="none" disabled={right} onClick={() => blow('S')}>Short</button>
        <button type="button" className="btn small" data-sound="none" disabled={right} onClick={() => blow('L')}>Long</button>
        {right && !last && <button type="button" className="btn small primary" onClick={() => { setI(i + 1); setGot('') }}>Next</button>}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal ?? { text: 'Give the right signal each time.' }} solved={right && last} />
        <div><span>{right ? q.why : state === 'wrong' ? 'Not that one. Start again: your next blast is the first.' : got ? 'Go on, or listen again to what you gave.' : 'A long blast here is shorter than at sea, where it lasts four to six seconds.'}</span></div>
      </div>
    </div>
  )
}
