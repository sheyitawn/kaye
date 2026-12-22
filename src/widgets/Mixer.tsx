import { useEffect, useRef, useState } from 'react'
import { hum, play } from '../ui/sound'
import { num } from './Sliders'

export interface MixerParams {
  /** The slowest wave, in Hz. Between about 100 and 400 it can be heard on a phone. */
  base: number
  /** Which multiples of it are in the mix. */
  parts: number[]
  amps: number[]
  /** The mix to find. */
  goal?: number[]
}

const W = 340
const H = 128

/** Build a wave from sines: turn each one up or down, see the sum and its spectrum, and hear it. */
export function Mixer({ params }: { params: MixerParams }) {
  const { base, parts, goal } = params
  const [amps, setAmps] = useState(params.amps)
  const [on, setOn] = useState(false)
  const stop = useRef<(() => void) | null>(null)
  const won = useRef(false)
  useEffect(() => () => stop.current?.(), [])
  useEffect(() => {
    if (!on) return
    stop.current = hum(parts.map((k, i) => ({ f: base * k, a: amps[i] })))
    const t = setTimeout(() => setOn(false), 1600)
    return () => (clearTimeout(t), stop.current?.())
    // A new press or a new mix starts the sound again.
  }, [on, amps])
  const wave = (a: number[], t: number) => a.reduce((s, v, i) => s + v * Math.sin(2 * Math.PI * parts[i] * t), 0)
  const line = (a: number[]) => Array.from({ length: 321 }, (_, i) => `${i ? 'L' : 'M'}${(10 + i).toFixed(0)},${(H / 2 - wave(a, i / 160) * 38).toFixed(1)}`).join('')
  const off = goal ? Math.sqrt(goal.reduce((s, g, i) => s + (g - amps[i]) ** 2, 0)) : 0
  const same = !!goal && off < 0.08
  useEffect(() => {
    if (same && !won.current) play('quest')
    won.current = same
  }, [same])
  const top = Math.max(...parts) + 1
  const sx = (k: number) => 24 + (k / top) * (W - 40)
  return (
    <div className="plot mixer">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`The sum of ${parts.map((k, i) => `${num(amps[i])} at ${k * base} Hz`).join(', ')}`}>
        <line x1={10} x2={W - 10} y1={H / 2} y2={H / 2} stroke="var(--line)" />
        {goal && <path d={line(goal)} fill="none" stroke="var(--ink-3)" strokeWidth={1.8} strokeDasharray="5 4" />}
        <path d={line(amps)} fill="none" stroke="var(--plot-1)" strokeWidth={2.4} strokeLinejoin="round" />
      </svg>
      <svg viewBox={`0 0 ${W} 96`} role="img" aria-label="Its spectrum: one stem for each wave in the mix">
        <text x={2} y={12} className="svg-text" fontSize={11}>
          size
        </text>
        <line x1={24} x2={W - 8} y1={76} y2={76} stroke="var(--edge)" />
        {parts.map((k, i) => (
          <g key={k}>
            <line x1={sx(k)} x2={sx(k)} y1={76} y2={76 - amps[i] * 56} stroke="var(--plot-2)" strokeWidth={4} strokeLinecap="round" />
            <circle cx={sx(k)} cy={76 - amps[i] * 56} r={5} fill="var(--plot-2)" />
            <text x={sx(k)} y={91} textAnchor="middle" className="svg-text" fontSize={10}>
              {k * base} Hz
            </text>
          </g>
        ))}
      </svg>
      {goal && (
        <div className="plot-read" aria-live="polite">
          <div>
            <span className="hull-verdict">{same ? 'That’s the mix!' : 'Match the dashed wave.'}</span>
          </div>
        </div>
      )}
      <button type="button" className="btn small block" data-sound="none" onClick={() => setOn(!on)} aria-pressed={on}>
        {on ? 'Playing…' : 'Hear it'}
      </button>
      {parts.map((k, i) => (
        <label key={k} className="plot-slider">
          <span className="row between small">
            <span>{k * base} Hz</span>
            <strong>{num(amps[i])}</strong>
          </span>
          <input type="range" min={0} max={1} step={0.05} value={amps[i]} onChange={(e) => setAmps(amps.map((a, j) => (j === i ? Number(e.target.value) : a)))} />
        </label>
      ))}
    </div>
  )
}
