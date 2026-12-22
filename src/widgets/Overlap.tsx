import { useState } from 'react'
import { amount, wave, type OverlapSetup, type Part } from '../engine/nearest'
import { num, Sliders } from './Sliders'
import { useWon } from './useWon'

const W = 340
const N = 160

/** How much of a pure wave is inside another one: multiply the two, and see whether plus and minus cancel. */
export function Overlap({ params }: { params: OverlapSetup }) {
  const { parts, most } = params
  const [set, setSet] = useState<Record<string, number>>({ k: 1 })
  const [cos, setCos] = useState(false)
  const [kept, setKept] = useState<Part[]>([])
  const k = set.k
  const a = amount(parts, k, cos)
  const there = Math.abs(a) > 0.02
  const have = kept.some((p) => p.k === k && !!p.cos === cos)
  const solved = kept.length === parts.length
  useWon(solved)
  const top = Math.max(1, ...Array.from({ length: N }, (_, i) => Math.abs(wave(parts, (2 * Math.PI * i) / N))))
  const probe = (x: number) => (cos ? Math.cos : Math.sin)(k * x)
  const X = (i: number) => 6 + (i / N) * (W - 12)
  const line = (f: (x: number) => number, mid: number, high: number) => Array.from({ length: N + 1 }, (_, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${(mid - f((2 * Math.PI * i) / N) * high).toFixed(1)}`).join('')
  const both = (x: number) => (wave(parts, x) * probe(x)) / top
  const area = (sign: 1 | -1) => `M${X(0)},170${line((x) => Math.max(0, sign * both(x)) * sign, 170, 34).replace('M', 'L')}L${X(N)},170Z`
  const label = (y: number, text: string) => (
    <text x={6} y={y} className="svg-text" fontSize={11} fontWeight={800}>
      {text}
    </text>
  )
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} 212`} role="img" aria-label={`The wave times ${cos ? 'cosine' : 'sine'} ${k}: ${there ? `amount ${num(a, 1)}` : 'plus and minus cancel'}`}>
        <line x1={6} x2={W - 6} y1={38} y2={38} stroke="var(--edge)" />
        <path d={line((x) => wave(parts, x) / top, 38, 26)} fill="none" stroke="var(--plot-1)" strokeWidth={2.6} />
        {kept.length > 0 && <path d={line((x) => wave(kept, x) / top, 38, 26)} fill="none" stroke="var(--ink)" strokeWidth={1.8} strokeDasharray="5 4" />}
        <line x1={6} x2={W - 6} y1={100} y2={100} stroke="var(--edge)" />
        <path d={line(probe, 100, 16)} fill="none" stroke="var(--plot-2)" strokeWidth={2.2} />
        <path d={area(1)} fill="var(--plot-3)" fillOpacity={0.55} />
        <path d={area(-1)} fill="var(--ink-3)" fillOpacity={0.55} />
        <line x1={6} x2={W - 6} y1={170} y2={170} stroke="var(--ink-3)" />
        {label(10, kept.length ? 'the wave, and what you’ve kept (dashed)' : 'the wave')}
        {label(80, `${cos ? 'cos' : 'sin'} ${k === 1 ? '' : k}x`)}
        {label(132, 'the two multiplied')}
      </svg>
      <Sliders sliders={[{ param: 'k', label: 'Waves in one round', min: 1, max: most, step: 1, value: 1 }]} values={set} onChange={setSet} />
      {params.both && (
        <div className="row" style={{ gap: 8 }}>
          {[false, true].map((c) => (
            <button key={String(c)} type="button" className={`btn small${cos === c ? ' primary' : ''}`} aria-pressed={cos === c} onClick={() => setCos(c)}>
              {c ? 'cos' : 'sin'}
            </button>
          ))}
        </div>
      )}
      <div className="plot-read" aria-live="polite">
        <div>
          <span className="hull-verdict">{solved ? `That’s it: ${[...kept].sort((p, q) => p.k - q.k).map((p) => `${num(p.a, 1)} ${p.cos ? 'cos' : 'sin'} ${p.k === 1 ? '' : p.k}x`).join(' + ').replace(/\+ −/g, '− ')}` : `${params.goal.text} Kept: ${kept.length} of ${parts.length}.`}</span>
        </div>
        <div>
          <span>{there ? <>twice the average: <b>{num(a, 1)}</b></> : 'Plus and minus cancel: nothing of it in there.'}</span>
        </div>
      </div>
      {there && !have && (
        <button type="button" className="btn small" onClick={() => setKept([...kept, { k, a: Math.round(a * 100) / 100, cos }])}>
          Keep this one
        </button>
      )}
    </div>
  )
}
