import { useState } from 'react'
import { metroSolved, propose, type MetroSetup } from '../engine/wander'
import { Goal } from './Goal'
import { num } from './Sliders'

export type MetroParams = MetroSetup & { names?: string[] }
const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']
const [W, T, B] = [340, 26, 168]

/** One walker on a row of places. Uphill always, downhill only now and then: in the end every place gets its share. */
export function Metro({ params }: { params: MetroParams }) {
  const h = params.heights
  const names = params.names ?? h.map((_, i) => String(i + 1))
  const total = h.reduce((a, b) => a + b, 0)
  const fresh = { at: params.first ?? 0, n: 0, seen: h.map(() => 0), stays: 0 }
  const [s, setS] = useState(fresh)
  const [note, setNote] = useState('')
  const go = (n: number) => {
    let { at, stays } = s
    const seen = [...s.seen]
    let text = ''
    for (let k = 0; k < n; k++) {
      const t = propose(h, at, Math.random)
      const yes = Math.random() < t.chance
      if (n === 1) {
        const off = t.to < 0 || t.to >= h.length
        text = off ? `Beyond the edge: stays at ${names[at]}.` : t.chance === 1 ? `From ${names[at]} to ${names[t.to]}? ${h[t.to]} against ${h[at]}: always goes.` : `From ${names[at]} to ${names[t.to]}? ${h[t.to]} against ${h[at]}: chance ${num(t.chance, 2)}. This time it ${yes ? 'goes' : 'stays'}.`
      }
      if (yes) at = t.to
      else stays++
      seen[at]++
    }
    setNote(text)
    setS({ at, n: s.n + n, seen, stays })
  }
  const wide = (W - 16) / h.length
  const mid = (i: number) => 8 + wide * (i + 0.5)
  const share = s.seen.map((c) => (s.n ? c / s.n : 0))
  const top = Math.max(...h.map((v) => v / total)) * 1.25
  const Y = (v: number) => B - (Math.min(v, top) / top) * (B - T)
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} 200`} role="img" aria-label={names.map((n, i) => `${n}: height ${h[i]}, visited ${num(share[i], 2)}`).join(', ')}>
        {h.map((v, i) => (
          <g key={i}>
            <rect x={mid(i) - wide * 0.38} y={Y(v / total)} width={wide * 0.76} height={B - Y(v / total)} rx={4} fill="none" stroke={DOT} strokeWidth={2.2} />
            <rect x={mid(i) - wide * 0.24} y={Y(share[i])} width={wide * 0.48} height={B - Y(share[i])} rx={3} fill={ON} fillOpacity={0.62} />
            <text x={mid(i)} y={B + 14} textAnchor="middle" className="svg-text" fontSize={11}>
              {names[i]}
            </text>
            <text x={mid(i)} y={B + 27} textAnchor="middle" className="svg-text" fontSize={10}>
              {v}
            </text>
          </g>
        ))}
        <path d={`M6,${B}H${W - 6}`} stroke="var(--ink-3)" strokeWidth={1.3} />
        <g style={{ transform: `translateX(${mid(s.at)}px)`, transition: 'transform .18s' }}>
          <path d="M0,20l-7,-10h14Z" fill={ON} />
          <circle cx={0} cy={7} r={5} fill={ON} />
        </g>
      </svg>
      <p className="small center muted" style={{ margin: '2px 0 6px', minHeight: '2.8em' }}>
        {note || (s.n ? '' : 'The walker is waiting for its first proposal.')}
      </p>
      <div className="row center" style={{ gap: 8, flexWrap: 'wrap' }}>
        {[1, 100, 5000].map((n) => (
          <button key={n} type="button" className="btn small" onClick={() => go(n)}>
            {n === 1 ? '1 step' : `${n} steps`}
          </button>
        ))}
        <button type="button" className="btn small ghost" onClick={() => { setS(fresh); setNote('') }} disabled={!s.n}>
          Start again
        </button>
      </div>
      <div className="plot-legend">
        {[[DOT, params.what], [ON, 'share of the steps spent here']].map(([c, name]) => (
          <span key={name}>
            <i style={{ background: c }} />
            {name}
          </span>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={metroSolved(params, s.n)} />
        <div>
          <span>
            steps <b>{s.n}</b>
          </span>
          {s.n > 0 && (
            <span>
              stayed where it was <b>{num((100 * s.stays) / s.n, 0)}%</b>
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
