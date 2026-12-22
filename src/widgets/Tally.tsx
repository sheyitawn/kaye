import { useState } from 'react'
import { counted, tallySolved, terms, type TallySetup } from '../engine/chance'
import { Goal } from './Goal'
import { circlesFor } from './Venn'

/** Overlapping sets, and how often a sum counts each piece. Tap a term to add it, to take it away, or to leave it out. */
export function Tally({ params }: { params: TallySetup }) {
  const { names } = params
  const all = terms(names)
  const [signs, setSigns] = useState<Record<string, number>>({})
  const solved = tallySolved(params, signs)
  const { circle, spot, label, colors } = circlesFor(names)
  const sign = (t: string) => signs[t] ?? 0
  return (
    <div className="plot">
      <svg viewBox="0 0 340 230" role="img" aria-label={`How often each piece is counted: ${all.map((k) => `${k} ${counted(k, signs)} times`).join(', ')}`}>
        <path d="M6,6H334V224H6Z" fill="none" stroke="var(--edge)" strokeWidth={1.5} />
        {names.map((n, i) => (
          <path key={n} d={circle(i)} fill="var(--surface-2)" fillOpacity={0.35} stroke={colors[i]} strokeWidth={2.4} />
        ))}
        {names.map(label)}
        {all.map((k) => {
          const c = counted(k, signs)
          return (
            <g key={k}>
              <circle cx={spot(k)[0]} cy={spot(k)[1]} r={13} fill={c === 1 ? 'var(--good)' : 'var(--surface)'} stroke={c === 1 ? 'var(--good)' : 'var(--edge)'} strokeWidth={1.6} fillOpacity={c === 1 ? 0.35 : 1} />
              <text x={spot(k)[0]} y={spot(k)[1] + 4.5} textAnchor="middle" className="svg-text" fontSize={13} fontWeight={800} style={{ fill: 'var(--ink)' }}>
                {String(c).replace('-', '−')}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="chips" style={{ justifyContent: 'center' }}>
        {all.map((t) => (
          <button key={t} type="button" className="chip" aria-pressed={sign(t) !== 0} aria-label={`${t.split('').join(' and ')}: ${sign(t) > 0 ? 'added' : sign(t) < 0 ? 'taken away' : 'left out'}`} onClick={() => setSigns({ ...signs, [t]: sign(t) === 0 ? 1 : sign(t) === 1 ? -1 : 0 })}>
            {sign(t) > 0 ? '+ ' : sign(t) < 0 ? '− ' : ''}
            {t.split('').join(' ∩ ')}
          </button>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>Tap once to add, twice to take away. Each number says how often its piece is counted.</span>
        </div>
      </div>
    </div>
  )
}
