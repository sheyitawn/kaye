import { useState } from 'react'
import { combPicks, combSolved, copiesOf, counts, type CombSetup } from '../engine/swarm'
import { Goal } from './Goal'
import { num } from './Sliders'

export type CombParams = CombSetup
const [L, W] = [10, 320]

/** Every guess gets a piece of the strip as long as its weight. The teeth of the comb say who is copied. */
export function Comb({ params }: { params: CombParams }) {
  const { weights, names, teeth, free } = params
  const [at, setAt] = useState(params.start)
  const [thrown, setThrown] = useState(0)
  const [tries, setTries] = useState(0)
  const loose = thrown > 0
  const picks = combPicks(params, at, loose ? thrown : undefined), c = copiesOf(params, picks)
  const total = weights.reduce((a, b) => a + b, 0), w = weights.map((v) => v / total)
  const from = w.map((_, i) => w.slice(0, i).reduce((a, b) => a + b, 0))
  // Free draws land anywhere in the piece they hit.
  const spots = loose ? picks.map((k, i) => from[k] + w[k] * (0.12 + 0.76 * ((i * 0.618 + thrown * 0.37) % 1))) : picks.map((_, k) => (k + at / 100) / teeth)
  const move = (v: number) => { setAt(v); setThrown(0); setTries((t) => t + 1) }
  return (
    <div className="plot">
      <svg viewBox="0 0 340 128" role="img" aria-label={`Copies: ${c.map((n, i) => `${names[i]} ${n}`).join(', ')}`}>
        {!loose && <path d={`M${L + spots[0] * W},18H${L + spots.at(-1)! * W}`} stroke="var(--ink)" strokeWidth={4} strokeLinecap="round" />}
        {spots.map((u, i) => <path key={i} d={`M${L + u * W},${loose ? 30 : 18}V48l-3.5,-7m3.5,7l3.5,-7`} stroke="var(--ink)" strokeWidth={2} fill="none" />)}
        {w.map((v, i) => (
          <g key={i}>
            <rect x={L + from[i] * W + 0.8} y={50} width={Math.max(1, v * W - 1.6)} height={36} rx={3} fill="var(--plot-1)" fillOpacity={c[i] ? 0.85 : 0.25} />
            {v * W > 13 && <text x={L + (from[i] + v / 2) * W} y={73} textAnchor="middle" className="svg-text" fontSize={13} fontWeight={800} style={{ fill: c[i] ? 'var(--surface)' : 'var(--ink-2)' }}>{names[i]}</text>}
            {v * W > 13 && <text x={L + (from[i] + v / 2) * W} y={102} textAnchor="middle" className="svg-text" fontSize={11}>{num(v, 2)}</text>}
            {v * W > 13 && <text x={L + (from[i] + v / 2) * W} y={120} textAnchor="middle" className="svg-text" fontSize={13} fontWeight={800}>×{c[i]}</text>}
          </g>
        ))}
      </svg>
      <label className="plot-slider">
        <span className="row between small"><span>Push the comb</span><strong>{loose ? '' : num(at / 100, 2)}</strong></span>
        <input type="range" min={0} max={99} step={1} value={at} onChange={(e) => move(Number(e.target.value))} />
      </label>
      {free && (
        <div className="row center" style={{ gap: 8 }}>
          <button type="button" className="btn small" onClick={() => { setThrown(thrown + 1); setTries((t) => t + 1) }}>Draw {teeth} times freely</button>
        </div>
      )}
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={combSolved(params, picks, tries)} />
        <div>
          <span>copies <b>{c.map((n, i) => `${names[i]} ${n}`).join(', ')}</b></span>
          <span>guesses that count <b>{num(counts(w), 2)}</b> of {w.length}</span>
        </div>
      </div>
    </div>
  )
}
